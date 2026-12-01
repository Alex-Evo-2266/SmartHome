from typing import Any, Dict, Optional

from app.core.state.get_store import get_container
from app.pkg.logger import get_base_logger

logger = get_base_logger.get_logger(__name__)

def validate_connection_config(class_device: str, data: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Проверяет конфигурацию подключения устройства согласно device_config
    соответствующего класса устройства.

    Если класс устройства не зарегистрирован (например, модуль не загружен),
    конфигурация возвращается без изменений, чтобы не блокировать
    создание/редактирование устройства.

    Raises:
        ValueError: если конфигурация не соответствует схеме класса устройства.
    """
    classes = get_container().class_store.all()
    device_class = classes.get(class_device)
    if device_class is None:
        logger.warning(
            f"Device class '{class_device}' not registered, "
            "connection_config saved without validation."
        )
        return dict(data or {})
    return device_class.device_config.validate_connection_config(data)
