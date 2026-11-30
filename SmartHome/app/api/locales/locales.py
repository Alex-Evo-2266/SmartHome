import json
import logging
import os
import re
import threading
from typing import Dict, List, Optional, Tuple

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from app.bootstrap.const import LOCALES_DIR

router = APIRouter(
    prefix="/api-devices/locales",
    tags=["locales"],
    responses={404: {"description": "Not found"}},
)

logger = logging.getLogger(__name__)

# Код языка: "ru", "en", "en-US" и т.п. Только буквы и дефис —
# это исключает path traversal и обращение к произвольным файлам.
LANG_CODE_PATTERN = re.compile(r"^[a-zA-Z]{2,8}(-[a-zA-Z]{2,8})?$")

# Кэш: lang -> (mtime, данные). При изменении файла кэш инвалидируется.
_cache: Dict[str, Tuple[float, dict]] = {}
_cache_lock = threading.Lock()


def _locale_path(lang: str) -> Optional[str]:
    if not LANG_CODE_PATTERN.match(lang):
        return None
    path = os.path.normpath(os.path.join(LOCALES_DIR, f"{lang}.json"))
    if os.path.dirname(path) != os.path.normpath(LOCALES_DIR):
        return None
    return path


def get_available_languages() -> List[str]:
    """Список языков строится по фактически существующим файлам переводов."""
    try:
        return sorted(
            filename[:-5]
            for filename in os.listdir(LOCALES_DIR)
            if filename.endswith(".json")
            and LANG_CODE_PATTERN.match(filename[:-5])
            and os.path.isfile(os.path.join(LOCALES_DIR, filename))
        )
    except FileNotFoundError:
        logger.warning(f"Locales directory not found: {LOCALES_DIR}")
        return []


def load_locale(lang: str) -> Optional[dict]:
    path = _locale_path(lang)
    if path is None or not os.path.isfile(path):
        return None
    mtime = os.path.getmtime(path)
    with _cache_lock:
        cached = _cache.get(lang)
        if cached is not None and cached[0] == mtime:
            return cached[1]
    try:
        with open(path, "r", encoding="utf-8") as file:
            data = json.load(file)
    except (OSError, json.JSONDecodeError) as e:
        logger.warning(f"Failed to load locale '{lang}': {e}")
        return None
    with _cache_lock:
        _cache[lang] = (mtime, data)
    return data


@router.get("")
async def get_languages():
    return JSONResponse(status_code=200, content={"languages": get_available_languages()})


@router.get("/{lang}")
async def get_locale(lang: str):
    data = load_locale(lang)
    if data is None:
        return JSONResponse(status_code=404, content={"error": f"locale '{lang}' not found"})
    return JSONResponse(status_code=200, content=data)
