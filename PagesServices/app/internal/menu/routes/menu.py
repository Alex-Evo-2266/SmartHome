import datetime
import logging

from fastapi import (
    APIRouter,
    Depends,
)

from app.configuration.settings import ROUTE_PREFIX
from app.internal.menu.models.menu import UserMenu
from app.internal.menu.schemas.menu import (
    MenuConfig,
    MenuConfigOut,
)
from app.pkg import auth_privilege_dep


logger = logging.getLogger(__name__)


router = APIRouter(
    prefix=f"{ROUTE_PREFIX}/menu",
    tags=["menu"],
    responses={
        404: {
            "description": "Not found",
        },
    },
)


@router.get(
    "",
    response_model=MenuConfigOut,
)
async def get_menu_config(
    user_id: str = Depends(
        auth_privilege_dep("base")
    ),
):
    """
    Возвращает конфигурацию меню текущего пользователя.

    Если пользователь ещё не настраивал меню,
    возвращается конфигурация по умолчанию:

        {"items": [], "updated_at": null}

    Пустой список items означает,
    что клиент использует стандартное меню.
    """

    user_menu = await UserMenu.objects.get_or_none(
        user_id=user_id,
    )

    if user_menu is None:
        return MenuConfigOut(
            items=[],
            updated_at=None,
        )

    config = MenuConfig.model_validate_json(
        user_menu.data,
    )

    return MenuConfigOut(
        items=config.items,
        updated_at=user_menu.updated_at,
    )


@router.put(
    "",
    response_model=MenuConfigOut,
)
async def save_menu_config(
    config: MenuConfig,
    user_id: str = Depends(
        auth_privilege_dep("page")
    ),
):
    """
    Сохраняет конфигурацию меню текущего пользователя.

    Конфигурация полностью заменяет предыдущую.
    Один пользователь — одна конфигурация.
    """

    now = datetime.datetime.now()

    user_menu = await UserMenu.objects.get_or_none(
        user_id=user_id,
    )

    if user_menu is None:
        user_menu = await UserMenu.objects.create(
            user_id=user_id,
            data=config.model_dump_json(),
            created_at=now,
            updated_at=now,
        )
    else:
        await user_menu.update(
            data=config.model_dump_json(),
            updated_at=now,
        )

    return MenuConfigOut(
        items=config.items,
        updated_at=user_menu.updated_at,
    )


@router.delete(
    "",
)
async def reset_menu_config(
    user_id: str = Depends(
        auth_privilege_dep("page")
    ),
):
    """
    Сбрасывает конфигурацию меню текущего пользователя.

    После удаления пользователь снова получает
    конфигурацию по умолчанию.
    """

    user_menu = await UserMenu.objects.get_or_none(
        user_id=user_id,
    )

    if user_menu is not None:
        await user_menu.delete()

    return {
        "detail": "Menu config reset",
    }
