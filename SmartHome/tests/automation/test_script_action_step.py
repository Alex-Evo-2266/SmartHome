import asyncio
import sys
from types import ModuleType, SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import HTTPException

if "auth_dep_lib" not in sys.modules:
    auth_dep_module = ModuleType("auth_dep_lib")
    setattr(auth_dep_module, "auth_privilege_dep", lambda _: lambda: "test")
    sys.modules["auth_dep_lib"] = auth_dep_module

from app.api.automation import automation_v4 as api
from app.core.entities.automation.automation_context import AutomationContext
from app.core.entities.automation.automation_dependencies import (
    AutomationDependencyError,
    validate_automation_dependencies,
)
from app.core.entities.automation.automation_v4 import (
    AutomationRunner,
    StepExecutionError,
)
from app.core.state.automation_store_v4 import AutomationManager_V4
from app.db.repositories.automation_v4.automation_io import AutomationStorage
from app.schemas.automation.automation_v4 import (
    ActionStep,
    AutomationSchema,
    BinaryExpr,
    DelayStep,
    DeviceTrigger,
    LiteralArg,
    PathArg,
    PathParameter,
    RefArg,
    ScriptActionStep,
    ScriptParameter,
    ValueParameter,
)


def literal(value, data_type=None):
    return LiteralArg(type="literal", value=value, data_type=data_type)


def variable(name):
    return PathArg(type="path", path=f"variable.{name}")


def action(command, params=None, next_step=None):
    return ActionStep(
        type="action",
        command=command,
        params=params or {},
        next=next_step,
    )


def automation(
    automation_id,
    steps=None,
    *,
    parameters=None,
    expressions=None,
    triggers=None,
):
    steps = steps or {"run": action("run")}
    return AutomationSchema(
        id=automation_id,
        name=automation_id,
        entry=next(iter(steps)),
        steps=steps,
        parameters=parameters or {},
        expressions=expressions or {},
        trigger=triggers or [],
    )


def number_parameter(default=None, required=True):
    return ScriptParameter(
        title="Number",
        required=required,
        definition=ValueParameter(type="number", default=default),
    )


class FakeActionHandler:
    def __init__(self, fail_on=None):
        self.calls = []
        self.fail_on = fail_on

    async def __call__(self, command, params):
        self.calls.append((command, params))
        if command == self.fail_on:
            raise RuntimeError("child failed")


class FakeStore:
    def __init__(self, *items):
        self.automations = {item.id: item for item in items}

    def get_automation_by_id(self, automation_id):
        return self.automations.get(automation_id)


class FakeScheduler:
    def __init__(self):
        self.jobs = []

    def add_job(self, *args, **kwargs):
        self.jobs.append((args, kwargs))


@pytest.fixture
def execution():
    handler = FakeActionHandler()
    store = FakeStore()
    scheduler = FakeScheduler()
    with patch(
        "app.core.entities.automation.automation_v4.get_container"
    ) as get_container, patch(
        "app.core.entities.automation.automation_v4.scheduler",
        scheduler,
    ):
        get_container.return_value.automation_store = store
        yield AutomationRunner(handler), handler, store, scheduler


@pytest.mark.asyncio
async def test_script_call_runs_disabled_target_without_enabling_it(execution):
    runner, handler, store, _ = execution
    child = automation(
        "child",
        {"child": action("child")},
        triggers=[DeviceTrigger(type="device", device="switch", field="state")],
    ).model_copy(update={"is_enabled": False})
    parent = automation("parent", {
        "call": ScriptActionStep(
            type="script",
            script="child",
            next="after",
        ),
        "after": action("after"),
    })
    store.automations.update(child=child, parent=parent)

    await runner.run(parent)

    assert [command for command, _ in handler.calls] == ["child", "after"]
    # Вложенный вызов не меняет состояние вызываемого сценария
    assert child.is_enabled is False


@pytest.mark.asyncio
async def test_script_call_ignores_target_disabled_mid_run(execution):
    runner, handler, store, _ = execution
    child = automation("child", {
        "first": action("first", next_step="second"),
        "second": action("second"),
    })
    parent = automation("parent", {
        "call": ScriptActionStep(type="script", script="child"),
    })
    store.automations.update(child=child, parent=parent)

    original_handler = handler

    class DisableOnFirstCall:
        async def __call__(self, command, params):
            await original_handler(command, params)
            if command == "first":
                child.is_enabled = False

    runner = AutomationRunner(DisableOnFirstCall())
    await runner.run(parent)

    assert [command for command, _ in handler.calls] == ["first", "second"]


@pytest.mark.asyncio
async def test_disabled_automation_does_not_run_without_script_call(execution):
    runner, handler, _, _ = execution
    target = automation("target").model_copy(update={"is_enabled": False})

    await runner.run(target)

    assert handler.calls == []


@pytest.mark.asyncio
async def test_script_call_waits_for_child_and_ignores_triggers(execution):
    runner, handler, store, _ = execution
    child = automation(
        "child",
        {"child": action("child")},
        triggers=[DeviceTrigger(type="device", device="switch", field="state")],
    )
    parent = automation("parent", {
        "before": action("before", next_step="call"),
        "call": ScriptActionStep(
            type="script",
            script="child",
            next="after",
        ),
        "after": action("after"),
    })
    store.automations.update(child=child, parent=parent)

    await runner.run(parent)

    assert [command for command, _ in handler.calls] == [
        "before", "child", "after",
    ]


@pytest.mark.asyncio
async def test_script_call_resolves_literals_expressions_and_variables(execution):
    runner, handler, store, _ = execution
    child = automation(
        "child",
        {"child": action("child", {
            "temperature": variable("temperature"),
            "enabled": variable("enabled"),
            "path": variable("room"),
            "title": variable("title"),
        })},
        parameters={
            "temperature": number_parameter(),
            "enabled": ScriptParameter(
                title="Enabled",
                definition=ValueParameter(type="boolean"),
            ),
            "room": ScriptParameter(
                title="Room",
                definition=PathParameter(),
            ),
            "title": ScriptParameter(
                title="Title",
                required=False,
                definition=ValueParameter(type="string", default="default"),
            ),
        },
    )
    parent = automation(
        "parent",
        {
            "call": ScriptActionStep(
                type="script",
                script="child",
                params={
                    "temperature": RefArg(type="ref", ref="temperature"),
                    "enabled": variable("enabled"),
                    "room": variable("target"),
                },
            ),
        },
        parameters={
            "enabled": ScriptParameter(
                title="Enabled",
                definition=ValueParameter(type="boolean", default=True),
            ),
            "target": ScriptParameter(
                title="Target",
                definition=PathParameter(default="device.lamp.state"),
            ),
        },
        expressions={
            "temperature": BinaryExpr(
                type="binary",
                op="add",
                left=literal(20),
                right=literal(2),
            ),
        },
    )
    store.automations.update(child=child, parent=parent)

    await runner.run(parent)

    assert handler.calls == [("child", {
        "temperature": 22,
        "enabled": True,
        "path": "device.lamp.state",
        "title": "default",
    })]


@pytest.mark.asyncio
async def test_script_call_keeps_parent_context_isolated(execution):
    runner, handler, store, _ = execution
    parameter = number_parameter()
    child = automation(
        "child",
        {"child": action("child", {"value": variable("value")})},
        parameters={"value": parameter},
    )
    parent = automation(
        "parent",
        {
            "call": ScriptActionStep(
                type="script",
                script="child",
                params={"value": literal(2)},
                next="after",
            ),
            "after": action("after", {"value": variable("value")}),
        },
        parameters={
            "value": number_parameter(default=1, required=False),
        },
    )
    store.automations.update(child=child, parent=parent)

    await runner.run(parent)

    assert handler.calls == [
        ("child", {"value": 2}),
        ("after", {"value": 1}),
    ]


@pytest.mark.asyncio
async def test_nested_delay_completes_before_parent_continues(execution):
    runner, handler, store, scheduler = execution
    child = automation("child", {
        "delay": DelayStep(
            type="delay",
            duration=literal(0),
            next="child",
        ),
        "child": action("child"),
    })
    parent = automation("parent", {
        "call": ScriptActionStep(
            type="script",
            script="child",
            next="after",
        ),
        "after": action("after"),
    })
    store.automations.update(child=child, parent=parent)

    await runner.run(parent)

    assert [command for command, _ in handler.calls] == ["child", "after"]
    assert scheduler.jobs == []


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("params", "message"),
    [
        ({}, "не задан обязательный аргумент"),
        ({"value": literal("wrong")}, "не соответствует типу"),
        ({"value": literal(1), "extra": literal(2)}, "не объявляет аргументы"),
    ],
)
async def test_script_call_rejects_invalid_arguments(execution, params, message):
    runner, _, store, _ = execution
    child = automation(
        "child",
        parameters={"value": number_parameter()},
    )
    parent = automation("parent", {
        "call": ScriptActionStep(
            type="script",
            script="child",
            params=params,
        ),
    })
    store.automations.update(child=child, parent=parent)

    with pytest.raises(StepExecutionError, match=message):
        await runner.run(parent)


@pytest.mark.asyncio
async def test_script_call_checks_runtime_expression_type(execution):
    runner, _, store, _ = execution
    child = automation("child", parameters={"value": number_parameter()})
    parent = automation("parent", {
        "call": ScriptActionStep(
            type="script",
            script="child",
            params={"value": variable("wrong")},
        ),
    })
    store.automations.update(child=child, parent=parent)

    with pytest.raises(StepExecutionError, match="не соответствует типу"):
        await runner.run(parent, variables={"wrong": "text"})


@pytest.mark.asyncio
async def test_script_call_reports_missing_target(execution):
    runner, _, store, _ = execution
    parent = automation("parent", {
        "call": ScriptActionStep(type="script", script="missing"),
    })
    store.automations["parent"] = parent

    with pytest.raises(StepExecutionError, match="несуществующий сценарий"):
        await runner.run(parent)


@pytest.mark.asyncio
async def test_child_error_uses_parent_error_handling(execution):
    runner, handler, store, _ = execution
    handler.fail_on = "fail"
    child = automation("child", {"fail": action("fail")})
    parent = automation("parent", {
        "call": ScriptActionStep(
            type="script",
            script="child",
            next="after",
        ),
        "after": action("after"),
    })
    store.automations.update(child=child, parent=parent)

    with pytest.raises(StepExecutionError, match="Ошибка вложенного сценария"):
        await runner.run(parent)
    assert all(command != "after" for command, _ in handler.calls)


def test_script_step_yaml_round_trip(tmp_path):
    storage = AutomationStorage(tmp_path)
    original = automation("parent", {
        "call": ScriptActionStep(
            type="script",
            script="child",
            params={"value": literal(1)},
        ),
    })

    storage.save(original)
    loaded = storage.load("parent")

    assert loaded == original
    assert isinstance(loaded.steps["call"], ScriptActionStep)


def test_cycle_validation_accepts_chain_and_rejects_cycles():
    d = automation("D")
    c = automation("C", {"call": ScriptActionStep(type="script", script="D")})
    b = automation("B", {"call": ScriptActionStep(type="script", script="C")})
    a = automation("A", {"call": ScriptActionStep(type="script", script="B")})
    items = {item.id: item for item in (a, b, c, d)}

    validate_automation_dependencies(items)

    items["C"] = automation("C", {
        "call": ScriptActionStep(type="script", script="A"),
    })
    with pytest.raises(AutomationDependencyError, match="A → B → C → A"):
        validate_automation_dependencies(items)

    items["C"] = c
    items["A"] = automation("A", {
        "call": ScriptActionStep(type="script", script="A"),
    })
    with pytest.raises(AutomationDependencyError, match="A → A"):
        validate_automation_dependencies(items)


@pytest.fixture
def api_state(tmp_path, monkeypatch):
    manager = AutomationManager_V4()
    storage = AutomationStorage(tmp_path)
    monkeypatch.setattr(
        api,
        "get_container",
        lambda: SimpleNamespace(automation_store=manager),
    )
    monkeypatch.setattr(api, "automation_storage", storage)
    return manager, storage


@pytest.mark.asyncio
async def test_api_rejects_cycle_and_invalidates_changed_arguments(api_state):
    manager, _ = api_state
    child = automation("child", parameters={"value": number_parameter()})
    parent = automation("parent", {
        "call": ScriptActionStep(
            type="script",
            script="child",
            params={"value": literal(1)},
        ),
    })
    await api.create_automation(child)
    await api.create_automation(parent)

    cyclic_child = child.model_copy(update={
        "entry": "call",
        "steps": {
            "call": ScriptActionStep(type="script", script="parent"),
        },
    })
    with pytest.raises(HTTPException) as exc:
        await api.update_automation("child", cyclic_child)
    assert exc.value.status_code == 422
    assert "child → parent → child" in str(exc.value.detail)

    incompatible_child = child.model_copy(update={"parameters": {}})
    with pytest.raises(HTTPException) as exc:
        await api.update_automation("child", incompatible_child)
    assert exc.value.status_code == 422
    assert "не объявляет аргументы" in str(exc.value.detail)


@pytest.mark.asyncio
async def test_api_serializes_concurrent_dependency_changes(api_state):
    manager, _ = api_state
    a = automation("A")
    b = automation("B")
    await api.create_automation(a)
    await api.create_automation(b)
    a_calls_b = a.model_copy(update={
        "entry": "call",
        "steps": {"call": ScriptActionStep(type="script", script="B")},
    })
    b_calls_a = b.model_copy(update={
        "entry": "call",
        "steps": {"call": ScriptActionStep(type="script", script="A")},
    })

    results = await asyncio.gather(
        api.update_automation("A", a_calls_b),
        api.update_automation("B", b_calls_a),
        return_exceptions=True,
    )

    successes = [item for item in results if isinstance(item, AutomationSchema)]
    errors = [item for item in results if isinstance(item, HTTPException)]
    assert len(successes) == 1
    assert len(errors) == 1 and errors[0].status_code == 422
    validate_automation_dependencies(manager.automations)


@pytest.mark.asyncio
async def test_api_call_targets_report_cycles(api_state):
    a = automation("A")
    b = automation("B", {
        "call": ScriptActionStep(type="script", script="A"),
    })
    await api.create_automation(a)
    await api.create_automation(b)

    targets = await api.get_automation_call_targets("A")

    by_id = {item.automation.id: item for item in targets}
    assert by_id["A"].allowed is False
    assert by_id["B"].allowed is False
    assert "циклическую зависимость" in (by_id["B"].reason or "")


@pytest.mark.asyncio
async def test_api_rejects_deleting_called_automation(api_state):
    await api.create_automation(automation("child"))
    await api.create_automation(automation("parent", {
        "call": ScriptActionStep(type="script", script="child"),
    }))

    with pytest.raises(HTTPException) as exc:
        await api.delete_automation("child")
    assert exc.value.status_code == 409


@pytest.mark.asyncio
async def test_runtime_rejects_preexisting_cycle(execution):
    runner, _, store, _ = execution
    a = automation("A", {"call": ScriptActionStep(type="script", script="B")})
    b = automation("B", {"call": ScriptActionStep(type="script", script="A")})
    store.automations.update(A=a, B=b)

    with pytest.raises(StepExecutionError, match="A → B → A"):
        await runner.run(a)
