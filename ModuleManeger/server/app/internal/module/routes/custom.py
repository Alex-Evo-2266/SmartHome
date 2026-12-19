import asyncio
import logging

from app.configuration.settings import ROUTE_PREFIX
from app.internal.module.custom_repo import check_custom_repo, install_custom_repo
from app.internal.module.schemas.modules import CustomRepoCheckResult

from fastapi import APIRouter
from fastapi.responses import JSONResponse

logger = logging.getLogger(__name__)

router = APIRouter(
	prefix=f"{ROUTE_PREFIX}/custom",
	tags=["custom_modules"],
	responses={404: {"description": "Not found"}},
)

@router.get("/check", response_model=CustomRepoCheckResult)
async def check_custom_module_repo(url: str):
	try:
		return await asyncio.to_thread(check_custom_repo, url)
	except Exception as e:
		return JSONResponse(status_code=400, content=str(e))

@router.get("/install")
async def install_custom_module_repo(url: str):
	try:
		return await asyncio.to_thread(install_custom_repo, url)
	except Exception as e:
		return JSONResponse(status_code=400, content=str(e))
