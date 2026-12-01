import posixpath

from app.core.state.get_store import get_container
from app.schemas.device.config import DeviceClassConfigSchema, ConfigSchema
from app.bootstrap.const import MODULES_URL

def _get_module_media_subdir(device_class) -> str | None:
    """
    Определяет подпапку модуля в media/modules по классу устройства.

    init_images копирует изображения модуля в media/modules/<module_dir>,
    где <module_dir> — последний сегмент python-пакета модуля. Классы
    устройств импортируются как <module_pkg>.devices.<File>, поэтому
    имя папки модуля всегда можно восстановить из __module__ класса.
    """
    module_path = getattr(device_class, "__module__", "") or ""
    parts = module_path.split(".")
    if len(parts) >= 3 and parts[-2] == "devices":
        return parts[-3]
    return None

def _resolve_class_img(device_class, class_img: str) -> str:
    """
    Формирует URL изображения класса устройства.

    Файл изображения лежит в media-папке конкретного модуля, поэтому
    подпапка определяется по самому модулю, а из class_img берётся
    только имя файла — так модулям не нужно знать, под каким именем
    папки они установлены.
    """
    filename = posixpath.basename(class_img.replace("\\", "/"))
    subdir = _get_module_media_subdir(device_class)
    if subdir:
        return posixpath.join(MODULES_URL, subdir, filename)
    return posixpath.join(MODULES_URL, class_img)

def get_config_devices():
    classes = get_container().class_store.all()
    options: list[DeviceClassConfigSchema] = []
    for class_name in classes:
        config = classes[class_name].device_config
        option = DeviceClassConfigSchema(**(config.model_dump()), class_name=class_name)
        if option.class_img:
            option.class_img = _resolve_class_img(classes[class_name], option.class_img)
        options.append(option)
    return options
