import datetime

import ormar

from app.pkg.ormar.dbormar import base_ormar_config


class UserMenu(ormar.Model):
    ormar_config = base_ormar_config.copy(tablename="usermenu")

    id: int = ormar.Integer(
        primary_key=True,
    )

    user_id: str = ormar.String(
        max_length=255,
        unique=True,
        index=True,
    )

    data: str = ormar.Text()

    created_at: datetime.datetime = ormar.DateTime(
        default=datetime.datetime.now,
    )

    updated_at: datetime.datetime = ormar.DateTime(
        default=datetime.datetime.now,
    )
