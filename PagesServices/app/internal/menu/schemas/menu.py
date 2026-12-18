import datetime
from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, field_validator, model_validator


class MenuItemType(str, Enum):
    SYSTEM = "system"
    CUSTOM = "custom"


class MenuGroup(str, Enum):
    MAIN = "main"
    OTHER = "other"


class MenuItemConfig(BaseModel):
    """
    Один пункт пользовательской конфигурации меню.

    Для системных пунктов (type=system) используются только
    id, visible и group — остальное определяется клиентом.

    Для пользовательских пунктов (type=custom) обязательны
    label и url.
    """

    id: str
    type: MenuItemType = MenuItemType.SYSTEM
    visible: bool = True
    group: MenuGroup = MenuGroup.MAIN
    label: Optional[str] = None
    url: Optional[str] = None
    icon: Optional[str] = None

    @field_validator("url")
    @classmethod
    def validate_url(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        value = value.strip()
        if value.startswith("/"):
            if value.startswith("//"):
                raise ValueError("protocol-relative urls are not allowed")
            return value
        if value.startswith("https://") or value.startswith("http://"):
            return value
        raise ValueError(
            "url must be an internal path or an http(s) url"
        )

    @model_validator(mode="after")
    def validate_custom_item(self):
        if self.type == MenuItemType.CUSTOM:
            if not self.label or not self.label.strip():
                raise ValueError("custom menu item requires label")
            if not self.url:
                raise ValueError("custom menu item requires url")
        return self


class MenuConfig(BaseModel):
    """
    Конфигурация меню пользователя.

    Пустой список items означает конфигурацию по умолчанию:
    клиент отображает стандартное меню без изменений.
    """

    items: List[MenuItemConfig] = []


class MenuConfigOut(MenuConfig):
    updated_at: Optional[datetime.datetime] = None
