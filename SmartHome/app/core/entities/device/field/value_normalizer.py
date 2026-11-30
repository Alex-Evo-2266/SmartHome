from app.pkg.logger import MyLogger
from app.core.ports.interface.field_class import IField
from app.schemas.device.enums import TypeDeviceField
from typing import Any, Union

logger = MyLogger().get_logger(__name__)


def normalize_binary_value(field:IField, value: str) -> Union[str, int, bool]:
    """Приведение бинарного значения к high/low если они заданы."""
    value_lower = value.lower()
    if field.get_high() is not None and value_lower in ("1", "true"):
        return field.get_high()
    if field.get_low() is not None and value_lower in ("0", "false"):
        return field.get_low()
    return value


def normalize_numeric_value(field: IField, value: str) -> Union[str, int, float]:
    """Ограничение числа в пределах high/low если они заданы."""
    try:
        numeric = float(value) if "." in value else int(value)
    except ValueError:
        logger.warning(f"Value '{value}' is not numeric, using as-is.")
        return value

    if field.get_high() is not None and numeric > float(field.get_high()):
        return float(field.get_high())
    if field.get_low() is not None and numeric < float(field.get_low()):
        return float(field.get_low())
    return numeric


# ============================================================
# Сериализация типизированных значений в строковое представление
# ============================================================
#
# Слой состояния устройств исторически строковый:
# DeviceSerializeFieldSchema.value, DeviceState.state и
# DevicePatch.changes имеют тип Optional[str], а реализации
# IDevice.set_value / FieldBase.set ожидают строки. Движок
# автоматизаций (expression engine) производит типизированные
# значения (int / float / bool), поэтому на границе записи в
# устройство значение приводится к строке с учётом типа поля.
#
# Обратное преобразование на чтении выполняет pathArg
# (_normalize_binary / _normalize_number).

_TRUE_TOKENS = frozenset({"1", "true", "on", "yes"})
_FALSE_TOKENS = frozenset({"0", "false", "off", "no"})


def _format_number(value: int | float) -> str:
    """Каноническая строка числа: 50.0 → '50', 50.5 → '50.5'."""
    if isinstance(value, float):
        if not value == value or value in (float("inf"), float("-inf")):
            raise ValueError(f"не конечное число: {value!r}")
        if value.is_integer():
            return str(int(value))
    return str(value)


def _incompatible(field: IField, expected: str, value: Any) -> ValueError:
    return ValueError(
        f"поле '{field.get_name()}' (тип '{field.get_type()}'): "
        f"несовместимый тип значения — ожидается {expected}, "
        f"получено {type(value).__name__} ({value!r})"
    )


def _serialize_binary(field: IField, value: Any) -> str:
    """bool/int/str → каноническое '1'/'0' для BINARY-поля."""
    if isinstance(value, bool):
        return "1" if value else "0"

    if isinstance(value, (int, float)):
        if value == 1:
            return "1"
        if value == 0:
            return "0"
        raise _incompatible(field, "boolean (true/false/1/0)", value)

    if isinstance(value, str):
        v = value.strip()
        if v.lower() in _TRUE_TOKENS:
            return "1"
        if v.lower() in _FALSE_TOKENS:
            return "0"
        # Метки high/low тоже означают включено/выключено
        if field.get_high() is not None and v == str(field.get_high()):
            return "1"
        if field.get_low() is not None and v == str(field.get_low()):
            return "0"
        raise _incompatible(field, "boolean (true/false/1/0)", value)

    raise _incompatible(field, "boolean (true/false/1/0)", value)


def _serialize_number(field: IField, value: Any) -> str:
    """int/float/числовая строка → каноническая строка числа."""
    if isinstance(value, bool):
        raise _incompatible(field, "number", value)

    if isinstance(value, (int, float)):
        try:
            return _format_number(value)
        except ValueError:
            raise _incompatible(field, "number", value) from None

    if isinstance(value, str):
        s = value.strip()
        try:
            return str(int(s))
        except ValueError:
            pass
        try:
            return _format_number(float(s))
        except ValueError:
            raise _incompatible(field, "number", value) from None

    raise _incompatible(field, "number", value)


def serialize_field_value(field: IField, value: Any) -> str | None:
    """
    Приводит типизированное значение к строковому представлению,
    ожидаемому полем устройства, с учётом TypeDeviceField.

      BINARY         ← bool / 0|1 / 'true'|'false'|'1'|'0'|high|low → '1'|'0'
      NUMBER/COUNTER ← int / float / числовая строка → строка числа
      ENUM           ← str (принадлежность проверяет EnumField.set)
      TEXT/BASE/...  ← str; int/float/bool → их строковая форма

    None возвращается как None (сброс значения поля).
    Несовместимые комбинации дают ValueError с именем поля,
    ожидаемым и фактическим типами.
    """
    if value is None:
        return None

    field_type = field.get_type()

    if field_type == TypeDeviceField.BINARY:
        return _serialize_binary(field, value)

    if field_type in (TypeDeviceField.NUMBER, TypeDeviceField.COUNTER):
        return _serialize_number(field, value)

    if field_type == TypeDeviceField.ENUM:
        if isinstance(value, str):
            return value
        raise _incompatible(field, "string (enum)", value)

    # TEXT / BASE и остальные строковые поля
    if isinstance(value, str):
        return value
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)):
        try:
            return _format_number(value)
        except ValueError:
            raise _incompatible(field, "string", value) from None

    raise _incompatible(field, "string", value)

# from app.ingternal.device.schemas.enums import TypeDeviceField
# from typing import Optional

# def normalize_value(value: str | None, field_type: TypeDeviceField, 
#                     min_val: Optional[str] = None, 
#                     max_val: Optional[str] = None) -> str:
#     if value == None:
#         return None
#     # ----- BINARY -----
#     if field_type == TypeDeviceField.BINARY:
#         if min_val is not None and max_val is not None:
#             if value == max_val:
#                 return "true"
#             elif value == min_val:
#                 return "false"
#             else:
#                 # Если пришло что-то странное — возвращаем как есть
#                 return value
#         else:
#             # Если min/max нет, считаем 1 или true за "1"
#             return "true" if value.lower() in ("1", "true") else "false"

#     # ----- NUMBER -----
#     elif field_type == TypeDeviceField.NUMBER:
#         try:
#             num = float(value)
#         except ValueError:
#             return value  # если не число — вернуть как есть
#         if min_val is not None:
#             try:
#                 num = max(num, float(min_val))
#             except ValueError:
#                 pass
#         if max_val is not None:
#             try:
#                 num = min(num, float(max_val))
#             except ValueError:
#                 pass
#         # возвращаем в том же виде (без лишних ".0", если целое)
#         return str(int(num)) if num.is_integer() else str(num)

#     # ----- Остальные типы -----
#     else:
#         return value