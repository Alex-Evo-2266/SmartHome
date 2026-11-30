
from typing import Any

from app.core.ports.interface.device_class import IDevice
from app.pkg.logger import MyLogger
from app.core.entities.device.field.value_normalizer import serialize_field_value

logger = MyLogger().get_logger(__name__)

async def set_status_for_device(device: IDevice, field_id: str, value: Any) -> None:
    """
    Устанавливает статус устройства с учетом типа поля и ограничений.

    Движок автоматизаций передаёт типизированные значения
    (int / float / bool), а слой устройств и стор состояния работают
    со строковым представлением, поэтому значение сериализуется
    по фактическому типу поля (TypeDeviceField). При несовместимости
    типов возбуждается ValueError с путём, ожидаемым и фактическим
    типами.
    """
    field = device.get_field(field_id)

    if field is not None:
        try:
            value = serialize_field_value(field, value)
        except ValueError as exc:
            raise ValueError(
                f"device.{device.data.system_name}.{field.get_name()}: {exc}"
            ) from exc

    await device.set_value(field_id, value)
