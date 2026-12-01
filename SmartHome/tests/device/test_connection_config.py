import pytest

from app.db.mappers.device.device_serialize import parse_connection_config
from app.schemas.device.add_device import AddDeviceSchema
from app.schemas.device.config import ConfigSchema, ConnectionConfigField
from app.schemas.device.device import DeviceSerializeSchema
from app.schemas.device.edit_device import EditDeviceSchema


def make_schema() -> ConfigSchema:
    return ConfigSchema(connection_fields=[
        ConnectionConfigField(name="device_id", required=True, label="Device ID"),
        ConnectionConfigField(name="local_key", type="password"),
        ConnectionConfigField(name="protocol_version", type="select",
                              options=["3.3", "3.4"], default="3.3"),
        ConnectionConfigField(name="port", type="number"),
        ConnectionConfigField(name="secure", type="boolean", default=False),
    ])


class TestValidateConnectionConfig:
    def test_valid_config_with_defaults(self):
        result = make_schema().validate_connection_config({"device_id": "abc", "port": 8080})
        assert result == {
            "device_id": "abc",
            "protocol_version": "3.3",
            "port": 8080,
            "secure": False,
        }

    def test_missing_required_field(self):
        with pytest.raises(ValueError, match="device_id"):
            make_schema().validate_connection_config({})

    def test_none_config(self):
        with pytest.raises(ValueError, match="device_id"):
            make_schema().validate_connection_config(None)

    def test_invalid_number_type(self):
        with pytest.raises(ValueError, match="port"):
            make_schema().validate_connection_config({"device_id": "abc", "port": "xyz"})

    def test_number_string_coercion(self):
        result = make_schema().validate_connection_config({"device_id": "abc", "port": "8080"})
        assert result["port"] == 8080

    def test_boolean_rejects_number(self):
        with pytest.raises(ValueError, match="secure"):
            make_schema().validate_connection_config({"device_id": "abc", "secure": 5})

    def test_boolean_string_coercion(self):
        result = make_schema().validate_connection_config({"device_id": "abc", "secure": "true"})
        assert result["secure"] is True

    def test_select_invalid_option(self):
        with pytest.raises(ValueError, match="protocol_version"):
            make_schema().validate_connection_config({"device_id": "abc", "protocol_version": "9.9"})

    def test_unknown_fields_dropped(self):
        result = make_schema().validate_connection_config({"device_id": "abc", "unknown": 1})
        assert "unknown" not in result

    def test_empty_schema(self):
        assert ConfigSchema().validate_connection_config(None) == {}
        assert ConfigSchema().validate_connection_config({"any": "thing"}) == {}

    def test_non_dict_config(self):
        with pytest.raises(ValueError):
            make_schema().validate_connection_config("not-a-dict")

    def test_nested_values_preserved(self):
        schema = ConfigSchema(connection_fields=[
            ConnectionConfigField(name="payload", type="text"),
        ])
        result = schema.validate_connection_config({"payload": "a1b2"})
        assert result == {"payload": "a1b2"}


class TestParseConnectionConfig:
    def test_valid_json(self):
        raw = '{"a": 1, "b": [1, 2], "c": {"x": true}, "d": null, "e": 1.5}'
        assert parse_connection_config(raw) == {"a": 1, "b": [1, 2], "c": {"x": True}, "d": None, "e": 1.5}

    def test_empty_and_none(self):
        assert parse_connection_config(None) == {}
        assert parse_connection_config("") == {}

    def test_broken_json(self):
        assert parse_connection_config("{broken") == {}

    def test_non_object_json(self):
        assert parse_connection_config("[1, 2]") == {}
        assert parse_connection_config('"str"') == {}


class TestDeviceSchemas:
    def test_add_device_schema_accepts_object(self):
        data = AddDeviceSchema(
            name="n", system_name="s", class_device="c",
            connection_config={"device_id": "abc", "port": 1, "secure": True},
            fields=[],
        )
        assert data.connection_config == {"device_id": "abc", "port": 1, "secure": True}

    def test_add_device_schema_default_empty(self):
        data = AddDeviceSchema(name="n", system_name="s", class_device="c", fields=[])
        assert data.connection_config == {}

    def test_edit_device_schema_accepts_object(self):
        data = EditDeviceSchema(
            name="n", system_name="s", class_device="c",
            connection_config={"token": "t"},
            fields=[],
        )
        assert data.connection_config == {"token": "t"}

    def test_serialize_schema_default_empty(self):
        data = DeviceSerializeSchema(
            name="n", system_name="s", class_device="c",
            type_command="json", type_get_data="push",
        )
        assert data.connection_config == {}
