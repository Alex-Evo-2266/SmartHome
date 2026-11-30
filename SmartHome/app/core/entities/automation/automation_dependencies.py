from __future__ import annotations

from collections.abc import Mapping

from app.schemas.automation.automation_v4 import (
    AutomationSchema,
    LiteralArg,
    ScriptActionStep,
    validate_script_parameter_value,
)


class AutomationDependencyError(ValueError):
    pass


def iter_script_calls(automation: AutomationSchema):
    for step_id, step in automation.steps.items():
        if isinstance(step, ScriptActionStep):
            yield step_id, step


def build_dependency_graph(
    automations: Mapping[str, AutomationSchema],
) -> dict[str, set[str]]:
    return {
        automation_id: {
            step.script for _, step in iter_script_calls(automation)
        }
        for automation_id, automation in automations.items()
    }


def validate_script_call(
    caller: AutomationSchema,
    step_id: str,
    step: ScriptActionStep,
    target: AutomationSchema,
) -> None:
    location = f"Шаг '{step_id}' сценария '{caller.id}'"
    unknown = sorted(set(step.params) - set(target.parameters))
    if unknown:
        raise AutomationDependencyError(
            f"{location}: сценарий '{target.id}' не объявляет аргументы: "
            f"{', '.join(unknown)}"
        )

    for name, parameter in target.parameters.items():
        argument = step.params.get(name)
        if (
            parameter.required
            and parameter.definition.default is None
            and (
                argument is None
                or isinstance(argument, LiteralArg) and argument.value is None
            )
        ):
            raise AutomationDependencyError(
                f"{location}: не задан обязательный аргумент '{name}' "
                f"сценария '{target.id}'"
            )

        if not isinstance(argument, LiteralArg) or argument.value is None:
            continue
        try:
            validate_script_parameter_value(
                argument.value,
                parameter.definition.type,
            )
        except ValueError as exc:
            raise AutomationDependencyError(
                f"{location}: аргумент '{name}' не соответствует типу "
                f"'{parameter.definition.type}'"
            ) from exc


def validate_automation_dependencies(
    automations: Mapping[str, AutomationSchema],
    *,
    start_id: str | None = None,
) -> None:
    visited: set[str] = set()
    active: list[str] = []

    def visit(automation_id: str) -> None:
        if automation_id in active:
            start = active.index(automation_id)
            chain = [*active[start:], automation_id]
            raise AutomationDependencyError(
                "Обнаружена циклическая зависимость сценариев: "
                + " → ".join(chain)
            )
        if automation_id in visited:
            return

        automation = automations.get(automation_id)
        if automation is None:
            raise AutomationDependencyError(
                f"Вызываемый сценарий '{automation_id}' не найден"
            )

        active.append(automation_id)
        for step_id, step in iter_script_calls(automation):
            target = automations.get(step.script)
            if target is None:
                raise AutomationDependencyError(
                    f"Шаг '{step_id}' сценария '{automation_id}' вызывает "
                    f"несуществующий сценарий '{step.script}'"
                )
            validate_script_call(automation, step_id, step, target)
            visit(step.script)
        active.pop()
        visited.add(automation_id)

    roots = [start_id] if start_id is not None else sorted(automations)
    for root in roots:
        visit(root)


def get_call_target_error(
    source_id: str,
    target_id: str,
    automations: Mapping[str, AutomationSchema],
) -> str | None:
    if source_id == target_id:
        return f"Сценарий '{source_id}' не может вызывать сам себя"

    graph = build_dependency_graph(automations)
    graph.setdefault(source_id, set()).add(target_id)
    validate_automation_dependencies(automations, start_id=target_id)

    active: list[str] = []

    def visit(automation_id: str) -> bool:
        if automation_id == source_id:
            return True
        if automation_id in active:
            return False
        active.append(automation_id)
        for dependency in sorted(graph.get(automation_id, set())):
            if visit(dependency):
                return True
        active.pop()
        return False

    if visit(target_id):
        return (
            f"Вызов сценария '{target_id}' из '{source_id}' создаёт "
            "циклическую зависимость"
        )
    return None
