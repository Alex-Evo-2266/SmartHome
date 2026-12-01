from enum import Enum
from typing import List, Optional, Dict, Any
from pydantic import BaseModel
from app.schemas.device.types_names import TypesDeviceEnum

class ChangeField(BaseModel):
    creation:bool = True
    deleted:bool = True
    edit:bool = True
    name:bool = True
    address:bool = True
    control:bool = True
    high:bool = True
    low:bool = True
    icon:bool = True
    type:bool = True
    unit:bool = True
    enum_values:bool = True
    value:bool = False
    virtual_field:bool = True
    read_only:bool = True
    tag:bool = True
    category: bool = False
    type_get_value: bool = False

class ConnectionConfigFieldType(str, Enum):
    TEXT = "text"
    PASSWORD = "password"
    NUMBER = "number"
    BOOLEAN = "boolean"
    SELECT = "select"

class ConnectionConfigField(BaseModel):
    '''
    Описание одного параметра подключения устройства.
    Конкретный класс устройства сам определяет набор таких полей
    в своём device_config и сам использует полученные значения.
    '''
    name: str
    type: ConnectionConfigFieldType = ConnectionConfigFieldType.TEXT
    label: Optional[str] = None
    description: Optional[str] = None
    required: bool = False
    default: Optional[Any] = None
    options: Optional[List[str]] = None

    def validate_value(self, value: Any) -> Any:
        '''Проверяет и нормализует значение согласно типу поля.'''
        if self.type in (ConnectionConfigFieldType.TEXT, ConnectionConfigFieldType.PASSWORD):
            if not isinstance(value, str):
                raise ValueError(f"Connection config field '{self.name}' must be a string")
            return value
        if self.type == ConnectionConfigFieldType.NUMBER:
            if isinstance(value, bool):
                raise ValueError(f"Connection config field '{self.name}' must be a number")
            if isinstance(value, (int, float)):
                return value
            if isinstance(value, str):
                try:
                    number = float(value)
                except ValueError:
                    raise ValueError(f"Connection config field '{self.name}' must be a number")
                return int(number) if number.is_integer() else number
            raise ValueError(f"Connection config field '{self.name}' must be a number")
        if self.type == ConnectionConfigFieldType.BOOLEAN:
            if isinstance(value, bool):
                return value
            if isinstance(value, str) and value.lower() in ("true", "false", "1", "0"):
                return value.lower() in ("true", "1")
            raise ValueError(f"Connection config field '{self.name}' must be a boolean")
        if self.type == ConnectionConfigFieldType.SELECT:
            if not isinstance(value, str):
                raise ValueError(f"Connection config field '{self.name}' must be a string")
            if self.options is not None and value not in self.options:
                raise ValueError(
                    f"Connection config field '{self.name}' must be one of {self.options}"
                )
            return value
        return value

class ConfigSchema(BaseModel):
    address: bool = True
    connection_fields: List[ConnectionConfigField] = []
    type_get_data: bool = True
    fields_creation: bool = True
    fields_creation_data: ChangeField = ChangeField()
    fields_change: ChangeField = ChangeField()
    creation_url: Optional[str] = None
    change_url: Optional[str] = None
    class_img: Optional[str] = None
    init_field: bool = False
    virtual: bool = False
    type:bool = True
    available_types: Optional[List[TypesDeviceEnum]] = None

    def validate_connection_config(self, data: Optional[Dict[str, Any]]) -> Dict[str, Any]:
        '''
        Проверяет конфигурацию подключения согласно connection_fields.
        Возвращает нормализованный объект, содержащий только объявленные поля,
        с применёнными значениями по умолчанию.
        '''
        data = data or {}
        if not isinstance(data, dict):
            raise ValueError("Connection config must be an object")
        result: Dict[str, Any] = {}
        for field in self.connection_fields:
            value = data.get(field.name)
            if value is not None:
                result[field.name] = field.validate_value(value)
            elif field.default is not None:
                result[field.name] = field.default
            elif field.required:
                raise ValueError(f"Connection config field '{field.name}' is required")
        return result

class DeviceClassConfigSchema(ConfigSchema):
    class_name: str

class DeviceClassConfigResponseSchema(BaseModel):
    data: List[DeviceClassConfigSchema]
