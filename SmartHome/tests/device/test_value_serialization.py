from types import SimpleNamespace
from unittest.mock import patch

import pytest

from app.core.entities.automation.automation_v4 import AutomationRunner
from app.core.entities.automation.device_action_handler import device_action_handler
from app.core.entities.device.baseField import FieldBase
from app.core.entities.device.field.types.binaryField import BinaryField
from app.core.entities.device.field.types.enumField import EnumField
from app.core.entities.device.field.types.numberField import NumberField
from app.core.entities.device.field.value_normalizer import serialize_field_value
from app.core.entities.device.set_status import set_status_for_device
from app.core.state.device_store import DeviceStatusStore
from app.schemas.automation.automation_v4 import (
    ActionStep,
    AutomationSchema,
    BinaryExpr,
    LiteralArg,
    PathArg,
    RefArg,
)
from app.schemas.device.device import DeviceSerializeFieldSchema
from app.schemas.device.enums import TypeDeviceField


def make_field(field_type, *, name="f1", field_id=None, high=None, low=None,
               enum_values=None, cls=None):
    schema = DeviceSerializeFieldSchema(
        id=field_id or f"id-{name}",
        name=name,
        type=field_type,
        read_only=False,
        icon="",
        virtual_field=True,
        high=high,
        low=low,
        enum_values=enum_values,
    )
    return (cls or FieldBase)(schema, "testv", None)


def number_field(**kwargs):
    return make_field(TypeDeviceField.NUMBER, cls=NumberField, **kwargs)


def binary_field(**kwargs):
    return make_field(TypeDeviceField.BINARY, cls=BinaryField, **kwargs)


def text_field(**kwargs):
    return make_field(TypeDeviceField.TEXT, **kwargs)


def enum_field(**kwargs):
    kwargs.setdefault("enum_values", "auto,manual")
    return make_field(TypeDeviceField.ENUM, cls=EnumField, **kwargs)


# ============================================================
# serialize_field_value — unit
# ============================================================

@pytest.mark.parametrize(("value", "expected"), [
    (50, "50"),
    (50.5, "50.5"),
    (50.0, "50"),
    ("50", "50"),
    ("50.0", "50"),
    (" 1.5 ", "1.5"),
    (None, None),
])
def test_serialize_number_field(value, expected):
    assert serialize_field_value(number_field(), value) == expected


@pytest.mark.parametrize("value", [True, "abc", [1], {"a": 1}])
def test_serialize_number_field_rejects_incompatible(value):
    with pytest.raises(ValueError, match="ожидается number"):
        serialize_field_value(number_field(), value)


@pytest.mark.parametrize(("value", "expected"), [
    (True, "1"),
    (False, "0"),
    (1, "1"),
    (0, "0"),
    ("true", "1"),
    ("OFF", "0"),
    ("1", "1"),
    ("0", "0"),
    (None, None),
])
def test_serialize_binary_field(value, expected):
    assert serialize_field_value(binary_field(), value) == expected


def test_serialize_binary_field_accepts_high_low_labels():
    field = binary_field(high="open", low="close")
    assert serialize_field_value(field, "open") == "1"
    assert serialize_field_value(field, "close") == "0"


@pytest.mark.parametrize("value", [5, "abc", "2"])
def test_serialize_binary_field_rejects_incompatible(value):
    with pytest.raises(ValueError, match="ожидается boolean"):
        serialize_field_value(binary_field(), value)


@pytest.mark.parametrize(("value", "expected"), [
    ("hello", "hello"),
    (50, "50"),
    (1.5, "1.5"),
    (True, "true"),
    (False, "false"),
    (None, None),
])
def test_serialize_text_field(value, expected):
    assert serialize_field_value(text_field(), value) == expected


def test_serialize_enum_field():
    field = enum_field()
    assert serialize_field_value(field, "auto") == "auto"
    with pytest.raises(ValueError, match="ожидается string"):
        serialize_field_value(field, 1)


def test_serialize_counter_field_as_number():
    field = make_field(TypeDeviceField.COUNTER)
    assert serialize_field_value(field, 7) == "7"


def test_serialize_error_mentions_field_and_types():
    field = number_field(name="f2")
    with pytest.raises(ValueError) as exc_info:
        serialize_field_value(field, "abc")
    message = str(exc_info.value)
    assert "f2" in message
    assert "number" in message
    assert "str" in message


# ============================================================
# set_status_for_device — граница записи в устройство
# ============================================================

class FakeDevice:
    """Минимальный аналог BaseDevice.set_value: кладёт значение в стор."""

    def __init__(self, system_name, fields, store):
        self.data = SimpleNamespace(system_name=system_name)
        self._store = store
        self._fields = {f.get_id(): f for f in fields}
        self.received = []

    def get_field(self, field_id):
        return self._fields.get(field_id)

    def get_field_by_name(self, field_name):
        return next(
            (f for f in self._fields.values() if f.get_name() == field_name),
            None,
        )

    async def set_value(self, field_id, value, *, script=False, save_status=True):
        self.received.append((field_id, value))
        field = self.get_field(field_id)
        if field is None:
            return
        field.set(value)
        await self._store.apply_patch_async(
            self.data.system_name, {field.get_name(): value}
        )


@pytest.fixture
def device_env():
    store = DeviceStatusStore()
    fields = [
        number_field(name="f2"),
        binary_field(name="state"),
        text_field(name="label"),
        enum_field(name="mode"),
    ]
    device = FakeDevice("testv", fields, store)
    container = SimpleNamespace(
        connect_store={"testv": SimpleNamespace(device=device)},
        device_store=store,
    )
    with patch(
        "app.core.services.device.set_status.get_container",
        return_value=container,
    ):
        yield device, store


@pytest.mark.asyncio
async def test_set_status_for_device_serializes_typed_value():
    field = number_field(name="f2")
    device = FakeDevice("testv", [field], DeviceStatusStore())

    await set_status_for_device(device, field.get_id(), 50)

    assert device.received == [(field.get_id(), "50")]


@pytest.mark.asyncio
async def test_set_status_for_device_error_contains_path():
    field = number_field(name="f2")
    device = FakeDevice("testv", [field], DeviceStatusStore())

    with pytest.raises(ValueError) as exc_info:
        await set_status_for_device(device, field.get_id(), "abc")

    message = str(exc_info.value)
    assert "device.testv.f2" in message
    assert "ожидается number" in message


# ============================================================
# ActionStep → set_value → DevicePatch — сквозные сценарии
# ============================================================

@pytest.mark.asyncio
@pytest.mark.parametrize(("path", "value", "expected"), [
    ("device.testv.f2", 50, "50"),
    ("device.testv.f2", 1.5, "1.5"),
    ("device.testv.state", True, "1"),
    ("device.testv.state", False, "0"),
    ("device.testv.label", "hello", "hello"),
    ("device.testv.mode", "auto", "auto"),
])
async def test_set_value_serializes_value_by_field_type(device_env, path, value, expected):
    device, store = device_env
    field_name = path.rsplit(".", 1)[1]

    await device_action_handler("set_value", {"path": path, "value": value})

    state = store.get_state("testv").state
    assert state[field_name] == expected
    assert isinstance(state[field_name], str)


@pytest.mark.asyncio
async def test_set_value_incompatible_value_returns_clear_error(device_env):
    with pytest.raises(ValueError) as exc_info:
        await device_action_handler(
            "set_value", {"path": "device.testv.f2", "value": "abc"}
        )
    message = str(exc_info.value)
    assert "device.testv.f2" in message
    assert "ожидается number" in message
    assert "str" in message


@pytest.mark.asyncio
async def test_set_value_bool_to_number_field_is_rejected(device_env):
    with pytest.raises(ValueError, match="ожидается number"):
        await device_action_handler(
            "set_value", {"path": "device.testv.f2", "value": True}
        )


def action_automation(value_arg):
    return AutomationSchema(
        id="a1",
        name="a1",
        entry="s1",
        steps={
            "s1": ActionStep(
                type="action",
                command="set_value",
                params={
                    "path": PathArg(type="path", path="device.testv.f2"),
                    "value": value_arg,
                },
            ),
        },
        expressions={
            "calc": BinaryExpr(
                type="binary",
                op="add",
                left=LiteralArg(type="literal", value=40),
                right=LiteralArg(type="literal", value=10),
            ),
        },
    )


@pytest.mark.asyncio
async def test_action_step_with_literal_number(device_env):
    device, store = device_env
    runner = AutomationRunner(device_action_handler)
    automation = action_automation(
        LiteralArg(type="literal", value=50, data_type="number")
    )

    await runner.run(automation)

    assert store.get_state("testv").state["f2"] == "50"


@pytest.mark.asyncio
async def test_action_step_with_expression_value(device_env):
    device, store = device_env
    runner = AutomationRunner(device_action_handler)
    automation = action_automation(RefArg(type="ref", ref="calc"))

    await runner.run(automation)

    assert store.get_state("testv").state["f2"] == "50"


@pytest.mark.asyncio
async def test_action_step_with_variable_value(device_env):
    device, store = device_env
    runner = AutomationRunner(device_action_handler)
    automation = action_automation(PathArg(type="path", path="variable.level"))

    await runner.run(automation, variables={"level": 75})

    assert store.get_state("testv").state["f2"] == "75"
