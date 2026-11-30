# app/core/entities/automation/runner.py
"""
Выполнение сценария: проходит граф шагов от entry до конца.

Шаги:
  DelayStep     — пауза
  ActionStep    — команда устройству через ActionHandler
  ScriptActionStep — синхронный вызов другого сценария
  ConditionStep — развилка (on_true / on_false)
  AwaitStep     — ожидание условия с таймаутом

Между шагами кэш AutomationContext сбрасывается — каждый шаг видит
актуальное состояние стора.
"""
from __future__ import annotations

import asyncio
import time
from datetime import timedelta, datetime, timezone
from typing import Any, Protocol

from app.schemas.automation.automation_v4 import (
    AutomationSchema, Step,
    DelayStep, ActionStep, ConditionStep, AwaitStep, ScriptActionStep,
    PathArg,
)
from app.core.entities.automation.automation_context import (
    AutomationContext, ExpressionError
)
from app.core.entities.automation.blocks.expression import (
    evaluate_expr, to_bool
)
from app.core.entities.automation.blocks.expression_arg import resolve_arg
from app.core.entities.automation.blocks.pathArg import resolve_path
from app.pkg.logger import get_automatization
from app.scheduler import scheduler
from app.core.state.get_store import get_container
from app.core.entities.automation.device_action_handler import device_action_handler
from app.core.entities.automation.automation_dependencies import (
    AutomationDependencyError,
    iter_script_calls,
    validate_automation_dependencies,
)

logger = get_automatization.get_logger(__name__)


MAX_STEPS_PER_RUN = 1000
AWAIT_POLL_INTERVAL = 0.5


class StepExecutionError(Exception):
    """Ошибка выполнения шага сценария."""


class ActionHandler(Protocol):
    """Хендлер команд действий. Инжектится снаружи."""
    async def __call__(
        self,
        command: str,
        params: dict[str, Any],
    ) -> None: ...


class AutomationRunner:
    """Выполняет сценарий от entry до конца."""

    def __init__(self, action_handler: ActionHandler) -> None:
        self._action_handler = action_handler

    async def run(
        self,
        automation: AutomationSchema,
        ctx: AutomationContext | None = None,
        startStep: str | None = None,
        variables: dict[str, Any] | None = None,
        wait_for_completion: bool = False,
        call_stack: tuple[str, ...] | None = None,
        ignore_enable: bool = False,
    ) -> None:
        """
        Запускает сценарий.

        :param automation: сценарий
        :param ctx: контекст. Если None — создаётся свежий.
        :param ignore_enable: режим прямого вызова (ScriptActionStep) —
                              состояние is_enabled сценария игнорируется,
                              само значение не изменяется. При обычном
                              запуске (триггеры, ручной запуск) должно
                              оставаться False.
        :raises StepExecutionError: при ошибке в любом шаге
                                    (включая превышение MAX_STEPS_PER_RUN).
        """
        if ctx is None:
            ctx = AutomationContext(automation, variables)

        call_stack = call_stack or (automation.id,)
        if any(True for _ in iter_script_calls(automation)):
            store = get_container().automation_store
            automations = dict(store.automations)
            automations[automation.id] = automation
            try:
                validate_automation_dependencies(
                    automations,
                    start_id=automation.id,
                )
            except AutomationDependencyError as exc:
                raise StepExecutionError(str(exc)) from exc

        current_id: str | None = automation.entry
        if not startStep is None:
            current_id = startStep
        steps_count = 0

        while current_id is not None:
            if not ignore_enable and not automation.is_enabled:
                logger.info("Automation '%s' disabled; stopping run", automation.id)
                return

            if steps_count >= MAX_STEPS_PER_RUN:
                raise StepExecutionError(
                    f"Сценарий '{automation.id}': превышено максимальное "
                    f"число шагов ({MAX_STEPS_PER_RUN}). Проверьте граф на циклы."
                )
            steps_count += 1

            step = ctx.get_step(current_id)
            if step is None:
                raise StepExecutionError(f"Шаг не найден: {current_id!r}")

            # Свежие данные перед каждым шагом
            ctx.invalidate()

            logger.debug("Run step %s (%s)", current_id, step.type)

            try:
                next_id = await self._execute_step(
                    step,
                    current_id,
                    ctx,
                    wait_for_completion=wait_for_completion,
                    call_stack=call_stack,
                )
            except ExpressionError as e:
                raise StepExecutionError(
                    f"Ошибка выражения в шаге {current_id!r}: {e}"
                ) from e
            except StepExecutionError:
                raise
            except Exception as e:
                raise StepExecutionError(
                    f"Ошибка шага {current_id!r}: {e}"
                ) from e

            current_id = next_id

        logger.info(
            "Automation '%s' completed (%d steps)",
            automation.id, steps_count,
        )

    # ------------------------------------------------------------------
    # Диспетчер
    # ------------------------------------------------------------------

    async def _execute_step(
        self,
        step: Step,
        step_id: str,
        ctx: AutomationContext,
        wait_for_completion: bool,
        call_stack: tuple[str, ...],
    ) -> str | None:
        if isinstance(step, DelayStep):
            return await self._run_delay(
                step=step,
                step_id=step_id,
                ctx=ctx,
                wait_for_completion=wait_for_completion,
            )
        if isinstance(step, ActionStep):
            return await self._run_action(step, ctx)
        if isinstance(step, ScriptActionStep):
            return await self._run_script(step, ctx, call_stack)
        if isinstance(step, ConditionStep):
            return await self._run_condition(step, ctx)
        if isinstance(step, AwaitStep):
            return await self._run_await(
                step=step,
                step_id=step_id,
                ctx=ctx,
                wait_for_completion=wait_for_completion,
            )
        raise StepExecutionError(f"Неизвестный тип шага: {type(step).__name__}")

    # ------------------------------------------------------------------
    # DelayStep
    # ------------------------------------------------------------------

    async def _run_delay(
        self,
        step_id: str,                  # ← НОВЫЙ параметр
        step: DelayStep,
        ctx: AutomationContext,
        wait_for_completion: bool,
    ) -> str | None:
        seconds = self._resolve_seconds(step.duration, ctx)
        automation_id = ctx.get_automation_id()

        if wait_for_completion:
            await asyncio.sleep(seconds)
            return step.next

        # При next=None продолжать некуда — просто завершаемся
        if step.next is None:
            logger.debug("Delay %.3f sec (no continuation)", seconds)
            return None

        scheduler.add_job(
            continue_after_delay,
            "date",
            run_date=datetime.now(timezone.utc) + timedelta(seconds=seconds),
            args=[automation_id, step.next],
            id=f"auto:{automation_id}:delay:{step_id}",
            replace_existing=True,
            misfire_grace_time=300,
        )
        return None

    # ------------------------------------------------------------------
    # ActionStep
    # ------------------------------------------------------------------


    async def _run_action(
        self,
        step: ActionStep,
        ctx: AutomationContext,
    ) -> str | None:
        try:
            logger.debug("Action step %s", step)
            params = {
                name: (
                    resolve_path(arg, ctx, preserve_path=True)
                    if name == "path" and isinstance(arg, PathArg)
                    else resolve_arg(arg, ctx)
                )
                for name, arg in step.params.items()
            }
            logger.debug("Action %s %s", step.command, params)
            await self._action_handler(step.command, params)
            return step.next
        except Exception as e:
            logger.error("Action error %s", e)
            raise

    # ------------------------------------------------------------------
    # ScriptActionStep
    # ------------------------------------------------------------------

    async def _run_script(
        self,
        step: ScriptActionStep,
        ctx: AutomationContext,
        call_stack: tuple[str, ...],
    ) -> str | None:
        store = get_container().automation_store
        target = store.get_automation_by_id(step.script)
        if target is None:
            raise StepExecutionError(
                f"Вызываемый сценарий '{step.script}' не найден"
            )
        # Прямой вызов из сценария не зависит от is_enabled целевого
        # сценария: enable управляет только запуском по триггерам и
        # ручным/стандартным запуском. Состояние цели не изменяется.
        if target.id in call_stack:
            chain = " → ".join([*call_stack, target.id])
            raise StepExecutionError(
                f"Обнаружена циклическая зависимость сценариев: {chain}"
            )

        params: dict[str, Any] = {}
        for name, arg in step.params.items():
            parameter = target.parameters.get(name)
            if parameter is not None and parameter.definition.type == "path" \
                    and isinstance(arg, PathArg):
                params[name] = resolve_path(arg, ctx, preserve_path=True)
            else:
                params[name] = resolve_arg(arg, ctx)

        child_ctx = AutomationContext(target, params)
        try:
            await self.run(
                target,
                ctx=child_ctx,
                wait_for_completion=True,
                call_stack=(*call_stack, target.id),
                ignore_enable=True,
            )
        except StepExecutionError as exc:
            raise StepExecutionError(
                f"Ошибка вложенного сценария '{target.id}': {exc}"
            ) from exc
        return step.next

    # ------------------------------------------------------------------
    # ConditionStep
    # ------------------------------------------------------------------

    async def _run_condition(
        self,
        step: ConditionStep,
        ctx: AutomationContext,
    ) -> str | None:
        value = resolve_arg(step.condition, ctx)

        result = to_bool(value)
        logger.debug("Condition %r → %s", value, result)
        return step.on_true if result else step.on_false

    # ------------------------------------------------------------------
    # AwaitStep
    # ------------------------------------------------------------------

    # async def _run_await(
    #     self,
    #     step: AwaitStep,
    #     step_id: str,
    #     ctx: AutomationContext,
    # ) -> str | None:
    #     timeout_sec: float | None = None
    #     if step.timeout is not None:
    #         timeout_sec = self._resolve_seconds(step.timeout, ctx)
        # step.trigger

        # get_container().automation_store.add_await_automation()
        # while True:
        #     ctx.invalidate()  # свежие данные на каждой итерации
        #     value = resolve_arg(step.condition, ctx)

        #     if to_bool(value):
        #         logger.debug("Await satisfied")
        #         return step.next

        #     if deadline is not None and time.monotonic() >= deadline:
        #         logger.debug("Await timeout")
        #         return step.on_timeout

        #     await asyncio.sleep(AWAIT_POLL_INTERVAL)

    async def _run_await(
        self,
        step_id: str,
        step: AwaitStep,
        ctx: AutomationContext,
        wait_for_completion: bool,
    ) -> str | None:
        if wait_for_completion:
            return await self._run_inline_await(step_id, step, ctx)

        automation_id = ctx.get_automation_id()
        manager = get_container().automation_store

        # 1. Регистрируем подписку в индексах (ones=True)
        if(step.next):
            registered = manager.add_await_automation(
                automation=ctx.get_automation(),
                trigger=step.trigger,
                start_step=step.next,
                await_step_id=step_id,
            )
            if not registered:
                return None

            # 2. Регистрируем таймаут через APScheduler (если задан)
            if step.timeout is not None:
                timeout_sec = self._resolve_seconds(step.timeout, ctx)
                scheduler.add_job(
                    continue_after_await_timeout,
                    "date",
                    run_date=datetime.now(timezone.utc) + timedelta(seconds=timeout_sec),
                    args=[automation_id, step_id, step.on_timeout],
                    id=f"auto:{automation_id}:await:{step_id}:timeout",
                    replace_existing=True,
                    misfire_grace_time=60,
                )

        # 3. Раннер останавливается. Продолжение:
        #    - по событию (manager.on_device_patch → callback)
        #    - по таймауту (continue_after_await_timeout)
        return None

    async def _run_inline_await(
        self,
        step_id: str,
        step: AwaitStep,
        ctx: AutomationContext,
    ) -> str | None:
        if step.next is None:
            return None

        timeout = (
            self._resolve_seconds(step.timeout, ctx)
            if step.timeout is not None
            else None
        )
        trigger = step.trigger

        if trigger.type == "time":
            waiter = self._wait_for_time_trigger(trigger)
        else:
            container = get_container()
            event = asyncio.Event()
            subscription_id = (
                f"automation-nested-await:{ctx.get_automation_id()}:"
                f"{step_id}:{id(event)}"
            )

            async def on_patch(patch: Any) -> None:
                if trigger.type == "device":
                    matches = (
                        patch.system_name == trigger.device
                        and trigger.field in patch.changes
                    )
                else:
                    matches = (
                        patch.room == trigger.room
                        and patch.type_name == trigger.device_type
                        and trigger.field in patch.changes
                    )
                if not matches:
                    return
                if trigger.condition is not None:
                    ctx.invalidate()
                    if not to_bool(resolve_arg(trigger.condition, ctx)):
                        return
                event.set()

            store = (
                container.device_store
                if trigger.type == "device"
                else container.room_store
            )
            store.subscribe_patch_global(subscription_id, on_patch)

            async def wait_for_patch() -> None:
                try:
                    await event.wait()
                finally:
                    store.unsubscribe_patch_global(subscription_id)

            waiter = wait_for_patch()

        try:
            await asyncio.wait_for(waiter, timeout=timeout)
            return step.next
        except TimeoutError:
            return step.on_timeout

    async def _wait_for_time_trigger(self, trigger: Any) -> None:
        started = datetime.now(timezone.utc)
        while True:
            now = datetime.now(timezone.utc)
            reached = False
            if trigger.kind == "once":
                reached = now >= datetime.fromisoformat(trigger.run_at)
            elif trigger.kind == "weekly":
                reached = (
                    now.weekday() in trigger.weekdays
                    and now.strftime("%H:%M") == trigger.at[:5]
                )
            elif trigger.kind == "monthly":
                reached = (
                    now.day in trigger.month_days
                    and now.strftime("%H:%M") == trigger.at[:5]
                )
            elif trigger.kind == "interval":
                unit_seconds = {
                    "seconds": 1,
                    "minutes": 60,
                    "hours": 3600,
                    "days": 86400,
                }[trigger.unit]
                reached = (now - started).total_seconds() >= (
                    trigger.interval * unit_seconds
                )

            if reached:
                return
            await asyncio.sleep(AWAIT_POLL_INTERVAL)

    # ------------------------------------------------------------------
    # Утилиты
    # ------------------------------------------------------------------

    def _resolve_seconds(self, arg: Any, ctx: AutomationContext) -> float:
        """Резолвит duration / timeout в секунды."""
        value = resolve_arg(arg, ctx)

        if isinstance(value, timedelta):
            return value.total_seconds()

        if isinstance(value, bool):
            raise StepExecutionError(
                f"Ожидается число секунд или timedelta, получили bool: {value!r}"
            )

        if isinstance(value, (int, float)):
            return float(value)

        # Терпимый разбор строки: "0.01", "1.5" — как секунды
        if isinstance(value, str):
            s = value.strip()
            try:
                return float(s)
            except ValueError:
                pass

        raise StepExecutionError(
            f"Ожидается число секунд или timedelta, получили {value!r}"
        )


async def continue_after_delay(automation_id: str, next_step: str | None) -> None:
    if next_step is None:
        return

    automation = get_container().automation_store.get_automation_by_id(automation_id)
    if automation is None or not automation.is_enabled:
        logger.warning(
            "Cannot continue delay for automation '%s': automation is not registered or disabled",
            automation_id,
        )
        return

    await run_adapter(automation, startStep=next_step)


async def continue_after_await_timeout(
    automation_id: str,
    step_id: str,
    on_timeout: str | None,
) -> None:
    manager = get_container().automation_store
    manager.remove_await_subscription(automation_id, step_id)

    if on_timeout is None:
        return

    automation = manager.get_automation_by_id(automation_id)
    if automation is None or not automation.is_enabled:
        logger.warning(
            "Cannot continue await timeout for automation '%s': automation is not registered or disabled",
            automation_id,
        )
        return

    await run_adapter(automation, startStep=on_timeout)


automation_v4 = AutomationRunner(device_action_handler)


async def run_adapter(automation: AutomationSchema, startStep: str | None) -> None:
    await automation_v4.run(automation, startStep=startStep)