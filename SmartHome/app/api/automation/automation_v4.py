import asyncio
from contextlib import asynccontextmanager

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.entities.automation.automation_v4 import run_adapter
from app.core.entities.automation.automation_dependencies import (
    AutomationDependencyError,
    get_call_target_error,
    iter_script_calls,
    validate_automation_dependencies,
)
from app.core.entities.automation.blocks.expression_capabilities import (
    get_expression_capabilities,
)
from app.core.state.get_store import get_container
from app.core.entities.automation.device_action_handler import get_action_commands, DeviceCommand
from app.db.repositories.automation_v4.automation_io import (
    AutomationIOError,
    automation_storage,
)
from app.pkg.deps.auth import auth_privilege_dep
from app.schemas.automation.automation_v4 import (
    AutomationCallTargetSchema,
    AutomationSchema,
    EnableSchema,
)

_dependency_write_lock = asyncio.Lock()


@asynccontextmanager
async def _dependency_write():
    async with _dependency_write_lock:
        with automation_storage.dependency_lock():
            yield


router = APIRouter(
    prefix="/api-devices/automation-v4",
    tags=["automation-v4"],
)


def _ensure_safe_id(automation_id: str) -> None:
    try:
        is_safe = automation_storage.path_for(automation_id).stem == automation_id
    except AutomationIOError:
        is_safe = False
    if not is_safe:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="id должен быть допустимым именем YAML-файла",
        )


def _get_automation(automation_id: str) -> AutomationSchema:
    automation = get_container().automation_store.get_automation_by_id(automation_id)
    if automation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Автоматизация '{automation_id}' не найдена",
        )
    return automation


def _load_stored_automations() -> dict[str, AutomationSchema]:
    try:
        return {
            automation.id: automation
            for automation in automation_storage.load_all()
        }
    except AutomationIOError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc


def _validate_dependencies(automation: AutomationSchema) -> None:
    automations = _load_stored_automations()
    automations[automation.id] = automation
    try:
        validate_automation_dependencies(automations)
    except AutomationDependencyError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc


@router.get("", response_model=list[AutomationSchema])
async def get_automations(
    # user_id: str = Depends(auth_privilege_dep("automation")),
) -> list[AutomationSchema]:
    automations = get_container().automation_store.automations
    return [automations[key] for key in sorted(automations)]


@router.get("/action_commands")
async def action_commands_automation(
    # user_id: str = Depends(auth_privilege_dep("automation")),
) -> list[DeviceCommand]:
    try:
        return get_action_commands()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Ошибка получения команд автоматизации",
        ) from exc


@router.get("/expression-capabilities", response_model=dict[str, object])
async def expression_capabilities() -> dict[str, object]:
    """Return the expression engine's supported syntax and functions."""
    return get_expression_capabilities()



@router.get(
    "/{automation_id}/call-targets",
    response_model=list[AutomationCallTargetSchema],
)
async def get_automation_call_targets(
    automation_id: str,
) -> list[AutomationCallTargetSchema]:
    manager = get_container().automation_store
    _get_automation(automation_id)
    result: list[AutomationCallTargetSchema] = []
    for target_id in sorted(manager.automations):
        target = manager.automations[target_id]
        try:
            reason = get_call_target_error(
                automation_id,
                target_id,
                manager.automations,
            )
        except AutomationDependencyError as exc:
            reason = str(exc)
        result.append(AutomationCallTargetSchema(
            automation=target,
            allowed=reason is None,
            reason=reason,
        ))
    return result


@router.get("/{automation_id}", response_model=AutomationSchema)
async def get_automation(
    automation_id: str,
    user_id: str = Depends(auth_privilege_dep("automation")),
) -> AutomationSchema:
    return _get_automation(automation_id)


@router.post("", response_model=AutomationSchema, status_code=status.HTTP_201_CREATED)
async def create_automation(
    automation: AutomationSchema,
    # user_id: str = Depends(auth_privilege_dep("automation")),
) -> AutomationSchema:
    _ensure_safe_id(automation.id)
    async with _dependency_write():
        manager = get_container().automation_store
        if manager.get_automation_by_id(automation.id) is not None or automation_storage.exists(
            automation.id
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Автоматизация '{automation.id}' уже существует",
            )

        _validate_dependencies(automation)
        try:
            automation_storage.save(automation)
        except (AutomationIOError, OSError) as exc:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=str(exc),
            ) from exc
        manager.add_automation(automation)
        return automation


@router.put("/{automation_id}", response_model=AutomationSchema)
async def update_automation(
    automation_id: str,
    automation: AutomationSchema,
    # user_id: str = Depends(auth_privilege_dep("automation")),
) -> AutomationSchema:
    _ensure_safe_id(automation_id)
    if automation.id != automation_id:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="id в URL должен совпадать с id автоматизации",
        )

    async with _dependency_write():
        manager = get_container().automation_store
        if (
            manager.get_automation_by_id(automation_id) is None
            and not automation_storage.exists(automation_id)
        ):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Автоматизация '{automation_id}' не найдена",
            )

        _validate_dependencies(automation)
        try:
            automation_storage.save(automation)
        except (AutomationIOError, OSError) as exc:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=str(exc),
            ) from exc

        manager.remove_automation(automation_id)
        manager.add_automation(automation)
        return automation


@router.delete("/{automation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_automation(
    automation_id: str,
    # user_id: str = Depends(auth_privilege_dep("automation")),
) -> None:
    _ensure_safe_id(automation_id)
    async with _dependency_write():
        manager = get_container().automation_store
        exists_in_manager = manager.get_automation_by_id(automation_id) is not None
        callers = sorted(
            automation.id
            for automation in _load_stored_automations().values()
            if any(
                step.script == automation_id
                for _, step in iter_script_calls(automation)
            )
        )
        if callers:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"Нельзя удалить сценарий '{automation_id}': "
                    f"он вызывается из {', '.join(callers)}"
                ),
            )

        try:
            exists_in_file = automation_storage.delete(automation_id)
        except (AutomationIOError, OSError) as exc:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=str(exc),
            ) from exc

        if not exists_in_manager and not exists_in_file:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Автоматизация '{automation_id}' не найдена",
            )
        manager.remove_automation(automation_id)


@router.patch("/{automation_id}/enable", response_model=AutomationSchema)
async def enable_automation(
    automation_id: str,
    data: EnableSchema,
) -> AutomationSchema:
    _ensure_safe_id(automation_id)
    async with _dependency_write():
        manager = get_container().automation_store
        automation = _get_automation(automation_id)
        updated = automation.model_copy(update={"is_enabled": data.is_enabled})

        try:
            automation_storage.save(updated)
        except (AutomationIOError, OSError) as exc:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=str(exc),
            ) from exc

        manager.set_automation_enabled(automation_id, data.is_enabled)
        return updated


@router.post("/{automation_id}/run")
async def run_automation(
    automation_id: str,
    # user_id: str = Depends(auth_privilege_dep("automation")),
) -> dict[str, str]:
    automation = _get_automation(automation_id)
    if not automation.is_enabled:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Автоматизация '{automation_id}' отключена",
        )
    try:
        await run_adapter(automation, startStep=None)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Ошибка выполнения автоматизации '{automation_id}': {exc}",
        ) from exc
    return {"message": "Автоматизация запущена", "id": automation_id}
