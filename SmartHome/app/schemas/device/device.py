from enum import Enum
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from app.schemas.device.enums import ReceivedDataFormat, TypeDeviceField, StatusDevice, DeviceGetData, DeviceFieldCategory, FieldGetDataType
from app.schemas.device.device_type import DeviceTypeSerializeSchema
import time

class DeviceInitFieldSchema(BaseModel):
	name: str
	address: Optional[str] = None
	type: TypeDeviceField
	low: Optional[str] = None
	high: Optional[str] = None
	enum_values: Optional[str] = None
	read_only: bool
	icon: str
	unit: Optional[str] = None
	entity: Optional[str] = None
	entity_list_id: Optional[List[str]] = None
	virtual_field: bool
	device: Optional['DeviceSerializeSchema'] = None
	value: Optional[str] = None
	tag: Optional[str] = None
	category: Optional[DeviceFieldCategory] = None
	type_get_value: Optional[FieldGetDataType] = FieldGetDataType.PUBLISH

	class Config:  
		use_enum_values = True

class DeviceSerializeFieldSchema(DeviceInitFieldSchema):
	id: str

	class Config:  
		use_enum_values = True

class DeviceSerializeFieldWithActionsSchema(DeviceSerializeFieldSchema):
	actions: List[str] = []

	class Config:  
		use_enum_values = True

class StatusForm(BaseModel):
	status: bool

class DeviceSerializeSchema(BaseModel):
	name: str
	system_name: str
	class_device: str
	type: Optional[str] = None
	address: Optional[str] = None
	connection_config: Dict[str, Any] = Field(default_factory=dict)
	type_command: ReceivedDataFormat
	type_get_data: DeviceGetData
	status: StatusDevice = StatusDevice.UNKNOWN
	fields: Optional[List[DeviceSerializeFieldSchema]] = None
	type_mask: Optional[DeviceTypeSerializeSchema] = None
	all_types: List[DeviceTypeSerializeSchema] = []
	room: Optional[str] = None
	position_in_room: Optional[str] = None
	poll_interval: Optional[int] = 1
	poll_timeout: Optional[int] = 1

	class Config:  
		use_enum_values = True

class DeviceSchema(DeviceSerializeSchema):
	value: Optional[Dict[str,str | None]] = dict()

class DeviceResponseSchema(BaseModel):
	data: List[DeviceSchema]

class ValueSerializeSchema(BaseModel):
	id: str
	datatime: str
	value: str
	field: Optional[DeviceSerializeFieldSchema] = None
	status: Optional[StatusDevice] = StatusDevice.ONLINE

	class Config:  
		use_enum_values = True

class ValueSerializeStorysSchema(BaseModel):
	id: str
	datatime: str
	value: str
	status: StatusDevice = StatusDevice.ONLINE

	class Config:  
		use_enum_values = True

class ValueSerializeResponseSchema(BaseModel):
	data: List[ValueSerializeStorysSchema]
	field_id: str
	type: TypeDeviceField
	high: Optional[str] = None
	low: Optional[str] = None
	name: str

	class Config:  
		use_enum_values = True

class ValueSerializeResponseListSchema(BaseModel):
	data: List[ValueSerializeResponseSchema]
	system_name: str

class DeviceStateEvent(BaseModel):
	system_name: str
	changes: dict[str, str]
	meta: dict[str, Any] = {}
	ts: float = Field(default_factory=time.time)