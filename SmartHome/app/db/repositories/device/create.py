from app.schemas.device.add_device import AddDeviceSchema
from app.db.repositories.device.utils.utils import duble_field, get_id
from app.db.models.device.device import Device, DeviceField
from app.db.cache.device.invalidate_cache import invalidate_cache
from app.db.cache.room.all_rooms import invalidate_cache_room__type_device_data
from app.pkg.runtime.queue import __queue__
from app.core.entities.device.device_queue.types import InitDeviceItem
from app.core.services.device.helpers.connection_config import validate_connection_config

import copy
import json

from app.pkg.logger import get_device_crud

logger = get_device_crud.get_logger(__name__)

async def add_device(data: AddDeviceSchema):
	await duble_field(data.fields, data.system_name)
	connection_config = validate_connection_config(data.class_device, data.connection_config)
	data2 = copy.copy(data)
	del data2.fields
	device_data = data2.dict()
	device_data["connection_config"] = json.dumps(connection_config, ensure_ascii=False)
	logger.info("p1")
	new_device = await Device.objects.create(**device_data)
	logger.info(f"created device {new_device.system_name}")
	for field in data.fields:
		logger.info(field)
		logger.info("p3")
		id = get_id()
		await DeviceField.objects.create(**(field.dict()), device=new_device, id=id)

	__queue__.add("init_device", system_name=data.system_name, try_count=0)
	invalidate_cache()
	invalidate_cache_room__type_device_data()