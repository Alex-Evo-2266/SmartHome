from app.schemas.device.BaseTypeClass import DeviceType
from app.schemas.device.device_type import FieldDeviceTypeSchema
from app.schemas.device.types_names import TypesDeviceEnum
from app.schemas.device.enums import TypeDeviceField

device_type = DeviceType(name=TypesDeviceEnum.WINDOW_ILLUMINANCE, fields=[
        FieldDeviceTypeSchema(name_field_type="lum", type_field=TypeDeviceField.NUMBER, required=True, description="", readOnly=True),
        FieldDeviceTypeSchema(name_field_type="battery", type_field=TypeDeviceField.NUMBER, required=False, description="", readOnly=True),

])
