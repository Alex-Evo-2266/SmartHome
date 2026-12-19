import os
import re
import shutil
import subprocess
import tempfile
from typing import Any, Dict, List
from urllib.parse import urlparse

import yaml

from app.configuration.settings import CORE_MODULES_DIR, MODULES_DIR
from app.internal.module.schemas.modules import CustomRepoCheckResult, ModulesConf

TYPE_DOCKER = "docker"
TYPE_CORE = "core"
ALLOWED_TYPES = (TYPE_DOCKER, TYPE_CORE)

CONFIG_TEMPLATE_FILE = "module-config-template.yml"
INSTALLED_CONFIG_FILE = "module-config.yml"
NAME_MODULE_PATTERN = re.compile(r"^[A-Za-z0-9_][A-Za-z0-9_-]*$")
CLONE_TIMEOUT_SEC = 120


class RepoValidationError(ValueError):
	"""Ошибка проверки пользовательского репозитория модуля."""


def validate_repo_url(repo_url: str) -> str:
	"""
	Проверяет и нормализует URL git-репозитория.

	Разрешены только HTTP/HTTPS URL. URL передаётся в git отдельным аргументом
	(без shell), поэтому дополнительно отсекаются значения, начинающиеся с '-',
	чтобы исключить подмену URL опцией командной строки git.
	"""
	if not repo_url or not repo_url.strip():
		raise RepoValidationError("Не указан URL репозитория")
	url = repo_url.strip()
	if url.startswith("-"):
		raise RepoValidationError("Некорректный URL репозитория")
	parsed = urlparse(url)
	if parsed.scheme not in ("http", "https"):
		raise RepoValidationError("Поддерживаются только HTTP/HTTPS URL git-репозиториев")
	if not parsed.netloc:
		raise RepoValidationError("Некорректный URL репозитория: отсутствует хост")
	return url


def clone_repo_to_temp(repo_url: str) -> str:
	"""
	Поверхностно клонирует репозиторий во временную директорию для проверки.

	GIT_TERMINAL_PROMPT=0 запрещает интерактивные запросы авторизации,
	чтобы недоступный приватный репозиторий сразу завершался ошибкой.
	"""
	tmp_dir = tempfile.mkdtemp(prefix="sh_module_check_")
	env = os.environ.copy()
	env["GIT_TERMINAL_PROMPT"] = "0"
	try:
		subprocess.run(
			["git", "clone", "--depth", "1", "--", repo_url, tmp_dir],
			check=True, capture_output=True, timeout=CLONE_TIMEOUT_SEC, env=env
		)
	except subprocess.TimeoutExpired:
		shutil.rmtree(tmp_dir, ignore_errors=True)
		raise RepoValidationError("Превышено время ожидания при загрузке репозитория")
	except subprocess.CalledProcessError:
		shutil.rmtree(tmp_dir, ignore_errors=True)
		raise RepoValidationError("Репозиторий недоступен или не является git-репозиторием")
	return tmp_dir


def read_module_config_template(repo_dir: str) -> Dict[str, Any]:
	"""Читает module-config-template.yml из корня клонированного репозитория."""
	config_path = os.path.join(repo_dir, CONFIG_TEMPLATE_FILE)
	if not os.path.exists(config_path):
		raise RepoValidationError(f"В корне репозитория не найден обязательный файл {CONFIG_TEMPLATE_FILE}")
	try:
		with open(config_path, "r", encoding="utf-8") as f:
			config = yaml.safe_load(f)
	except yaml.YAMLError:
		raise RepoValidationError(f"Файл {CONFIG_TEMPLATE_FILE} содержит некорректный YAML")
	if not isinstance(config, dict):
		raise RepoValidationError(f"Файл {CONFIG_TEMPLATE_FILE} должен содержать объект конфигурации модуля")
	return config


def validate_module_config(config: Dict[str, Any]) -> ModulesConf:
	"""
	Проверяет конфигурацию модуля по тем же правилам, что используются
	для модулей официального списка (pydantic-схема ModulesConf),
	плюс проверки типа, имени и структуры контейнеров.
	"""
	try:
		module = ModulesConf.parse_obj(config)
	except Exception as e:
		raise RepoValidationError(f"Конфигурация модуля не соответствует поддерживаемому формату: {e}")

	if not NAME_MODULE_PATTERN.match(module.name_module):
		raise RepoValidationError(
			"Поле 'name_module' содержит недопустимые символы (разрешены буквы, цифры, '_' и '-')"
		)

	if module.type not in ALLOWED_TYPES:
		raise RepoValidationError(
			f"Неизвестный тип модуля '{module.type}'. Поддерживаются: {', '.join(ALLOWED_TYPES)}"
		)

	if module.type == TYPE_DOCKER:
		if not module.containers:
			raise RepoValidationError("Для Docker-модуля необходимо указать непустой список 'containers'")
		for container in module.containers:
			if not container.name:
				raise RepoValidationError("В списке 'containers' найден контейнер без имени")
			if not isinstance(container.config, dict):
				raise RepoValidationError(f"Конфигурация контейнера '{container.name}' должна быть объектом")

	return module


def get_installed_instances(name_module: str, module_type: str) -> List[str]:
	"""Возвращает имена уже установленных экземпляров модуля (по module-config.yml)."""
	base_dir = CORE_MODULES_DIR if module_type == TYPE_CORE else MODULES_DIR
	instances: List[str] = []
	if not os.path.isdir(base_dir):
		return instances
	for root, dirs, files in os.walk(base_dir):
		if INSTALLED_CONFIG_FILE not in files:
			continue
		try:
			with open(os.path.join(root, INSTALLED_CONFIG_FILE), "r", encoding="utf-8") as f:
				config = yaml.safe_load(f)
		except Exception:
			continue
		if isinstance(config, dict) and config.get("name_module") == name_module:
			instances.append(config.get("name") or os.path.basename(root))
	return instances


def check_custom_repo(repo_url: str) -> CustomRepoCheckResult:
	"""
	Полная проверка пользовательского репозитория:
	URL -> доступность -> module-config-template.yml -> схема -> тип -> установленные экземпляры.
	"""
	url = validate_repo_url(repo_url)
	tmp_dir = clone_repo_to_temp(url)
	try:
		config = read_module_config_template(tmp_dir)
	finally:
		shutil.rmtree(tmp_dir, ignore_errors=True)

	module = validate_module_config(config)
	instances = get_installed_instances(module.name_module, module.type)
	installed = len(instances) > 0
	can_install = (not installed) or module.multiply

	return CustomRepoCheckResult(
		url=url,
		valid=True,
		type=module.type,
		module=module,
		installed=installed,
		installed_instances=instances,
		can_install=can_install,
		error=None if can_install else "Модуль уже установлен и не поддерживает множественную установку"
	)


def install_custom_repo(repo_url: str) -> str:
	"""
	Устанавливает модуль из пользовательского репозитория через существующие
	механизмы установки (clone_module_repo для Docker- и Core-модулей).
	Перед установкой повторно выполняется полная проверка репозитория.
	"""
	check = check_custom_repo(repo_url)
	if not check.can_install:
		raise RepoValidationError(check.error or "Установка данного модуля невозможна")

	if check.type == TYPE_CORE:
		from app.internal.module.install_module_core import clone_module_repo as clone_core_module_repo
		return clone_core_module_repo(check.url, check.module.name_module, CORE_MODULES_DIR)

	from app.internal.module.install_module import clone_module_repo as clone_docker_module_repo
	return clone_docker_module_repo(check.url, check.module.name_module, MODULES_DIR)
