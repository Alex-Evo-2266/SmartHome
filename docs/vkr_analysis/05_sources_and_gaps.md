# 05. Источники информации и обнаруженные пробелы

> Документ фиксирует, что удалось достоверно установить по коду, а что осталось неясным или требует уточнения у разработчика.

## 1. Изученные части проекта

| Часть | Глубина анализа |
|---|---|
| `docker-compose-traefik.yml`, `AuthService/docker-compose-auth.yml`, `ModuleManeger/docker-compose-manager.yml`, `traefik.yml`, `.env` (по readme), `scripts/` | полный — инфраструктура, маршрутизация, переменные окружения |
| `SmartHome/app` (device_service) | полный по ключевым файлам: server, lifespan, api (все роутеры), db/models (все), repositories (основные), core/state (все хранилища), core/entities (device, automation), core/runtime, moduls, scheduler, bootstrap |
| `shared_lib/` | auth_dep_lib (полный), состав пакетов config_lib/loop_lib/queue_lib/rabitmq — по точкам использования |
| `AuthService/SmartHomeAuth` | модели, состав роутов, инициализация привилегий/ролей, настройки; логика oauth-флоу — по сигнатурам endpoint'ов |
| `AuthService/EmailService` | только по compose-конфигурации (роль, очередь, порт) |
| `PagesServices/` | модели, DashboardStorage, роуты pages/dashboard, логика get_page; old-версия дашбордов — по составу файлов |
| `ModuleManeger/server` | роуты, run_module, active_modules — по коду |
| `modules_core/` | mqtt_core_module (__init__, MqttService, конфиг), zigbee2mqtt/yeelight/Virtual_devices — по __init__ и module-config.yml |
| `modules/` (mqtt_page, smarthome_zigbee_containers) | по module-config.yml и структуре каталогов |
| `frontend/client_base` | package.json, routs.tsx, структура слоёв src, shared/api, webSocket.hook |
| `SmartHome/alembic/`, `AuthService/SmartHomeAuth/alembic/`, `PagesServices/alembic/` | имена таблиц и часть ограничений — по миграциям |
| `Configurate/` | состав хранимых данных (automation YAML, dashboards, _managers_) |

**Подтверждённое удаление legacy-кода:** каталог `ScriptServices/` в репозитории пуст (0 файлов в git); сервисы `script_service` и БД `SmartHomeScript` удалены из `docker-compose-traefik.yml`; API `/api-scripts` и связанные модели (`Script`, `ScriptNode`, `ScriptEdge`) отсутствуют; старые таблицы автоматизаций дропнуты миграцией `SmartHome/alembic/versions/e4b7a2c91d05_drop_legacy_automation.py`. Единственная действующая подсистема автоматизаций — Automation v4.

## 2. Основные источники информации (ключевые файлы)

- Архитектура и развертывание: `docker-compose-traefik.yml`, `AuthService/docker-compose-auth.yml`, `ModuleManeger/docker-compose-manager.yml`, `scripts/run.sh`, `readme.md`.
- Device-сервис: `SmartHome/app/configuration/server.py`, `SmartHome/app/lifespan/startup.py`, `SmartHome/app/pkg/routes/__init__.py`, `SmartHome/app/core/state/{store_container, device_store, room_store, module_state}.py`, `SmartHome/app/core/entities/device/baseDevice.py`, `SmartHome/app/api/**`, `SmartHome/app/db/models/**`, `SmartHome/app/db/repositories/automation_v4/automation_io.py`, `SmartHome/app/scheduler.py`.
- Авторизация: `shared_lib/auth_dep_lib/auth_dep_lib/depends/auth.py`, labels forwardauth в `AuthService/docker-compose-auth.yml`, `AuthService/SmartHomeAuth/app/configuration/initialization/privilege.py`, `AuthService/SmartHomeAuth/app/internal/auth/routes/**`.
- Хранилище: файлы моделей ormar (список в `03_data_storage.md`), миграции `*/alembic/versions/*`.
- Автоматизации: `SmartHome/app/schemas/automation/automation_v4.py`, `SmartHome/app/lifespan/automation_v4.py`, `SmartHome/app/core/entities/automation/*`, `docs/automation-v4/` (встроенная документация движка), `SmartHome/EXPRESSION_ENGINE.md`.
- Frontend: `frontend/client_base/src/app/routs.tsx`, `package.json`.

## 3. Достоверно установленные архитектурные решения

1. Микросервисная архитектура, единая точка входа Traefik, маршрутизация по префиксам, TLS через `certs/`.
2. Централизованная авторизация: Traefik forwardauth → `auth_service`, передача `x-user-id`/`x-user-privilege` заголовками, проверка привилегий зависимостью `auth_privilege_dep`.
3. Database-per-service: три MariaDB (`SmartHome`, `SmartHomeAuth`, `SmartHomePage`), связи между БД только логические (например, `userdashboard.user_id` без FK).
4. Состояние устройств — in-memory pub/sub (`DeviceStatusStore`), история — пакетная запись в `values` (`DeviceHistoryWriter`); корректное завершение сервисов обеспечивает сохранение накопленных данных истории.
5. Автоматизации v4 — YAML-хранилище + собственный движок выражений/шагов + APScheduler (задача каждую минуту) + событийные триггеры через подписки на патчи состояния.
6. Межсервисный обмен — RabbitMQ (fanout-обменники + очереди); обмен с устройствами — MQTT (Mosquitto, paho-mqtt).
7. Модульность двух уровней: внутрипроцессные Python-модули ядра (загружаются внутрь `device_service`: `ModulesArray`, `DeviceMeta`-регистрация классов) и docker-модули (запуск через `modules_manager` по docker.sock, iframe + `moduleauth`); в целевой модели docker-модули доступны только администратору.
8. Дашборды — YAML (global/users с перекрытием) + реестр `userdashboard` (выбор дашбордов, отображаемых на домашней панели пользователя); страницы модулей — JSON-файлы, собираемые `page_service`.
9. Frontend — SPA на React с FSD-подобной слоистой структурой, WebSocket-подписки на `device-send`/`device-send-patch`.

## 4. Неясные моменты (не удалось установить по коду)

1. **EmailService**: сервис поднимается и слушает очередь `email`, но внутренние обработчики не изучены; какие события генерируют письма (регистрация? сброс пароля?) в коде других сервисов не локализованы.
2. **Источники страниц модулей**: `PagesServices/app/internal/pages/logic/get_page.py` ищет JSON-страницы в каталогах модулей внутри `BASE_DIR`, но какие именно модули поставляют страницы в текущей конфигурации — не подтверждено (в `PagesServices/app/moduls/` обнаружен только `__init__.py` с `routers()`/`ModulesArray`).
3. **`auth-service-frontend`**: структура не анализировалась (отдельное React-приложение страницы входа).
4. **`SmartHome/app/ingternal/`**: каталог содержит остаточный код (`device/events`, `device/polling.py`, `saveDataInPoll.py`, `listener/`, `modules/arrays`, `room/array/RoomArray.py`); подкаталог `scripts/` из него удалён. Живых импортов в текущем коде не найдено — упоминания только в закомментированных строках (`pkg/__init__.py`, `logger/get_logger.py`, `baseField.py`, `value_normalizer.py`); в `startup.py` импорты только из `app/core` и `app/lifespan`.
5. **Детали `AutomationManager_V4`** (`core/state/automation_store_v4.py`): интерфейс подтверждён по вызовам, но внутренняя логика сопоставления временных триггеров не изучалась построчно.
6. **Привилегия `base`**: используется в page_service для чтения дашбордов; правила её выдачи пользователям (через роли) полностью не отслежены — предположительно присваивается базовой ролью.
7. **Сообщения `send_room`/`send_room_patch` по WebSocket**: backend их рассылает (`core/runtime/room/send.py`), но в `routs.tsx` frontend подписан только на `device-send`/`device-send-patch`; потребление room-сообщений на клиенте не подтверждено.

## 5. Отсутствующий или частично реализованный функционал

| Функционал | Статус | Детали |
|---|---|---|
| Legacy-автоматизации (БД-модель, таблицы `automations`/`conditionitems`/`actionitems`/`actionelseitems`/`targetitems`) | удалено | подтверждено миграцией `SmartHome/alembic/versions/e4b7a2c91d05_drop_legacy_automation.py`; актуальная подсистема — Automation v4 (YAML) |
| Сервис скриптов (`ScriptServices/`, БД `SmartHomeScript`, API `/api-scripts`) | удалено | каталог пуст, сервис исключён из compose; шаг `script` в Automation v4 — часть актуального движка, не legacy |
| Старая версия дашбордов (`PagesServices/app/internal/dashboard/old/`) | остаточный код | каталог сохранён, но его роуты не зарегистрированы (`configuration/routes/__init__.py`); актуальная — новая (`storage/dashboard_storage.py`) |
| Закомментированная модель `DeviceHistory` | отсутствует | история ведётся только по полям (`values`) |
| Проверка привилегий automation-v4 | внедряется | в `SmartHome/app/api/automation/automation_v4.py` зависимость `auth_privilege_dep("automation")` активна для `GET /{id}`, у остальных endpoint'ов закомментирована; целевая модель — проверка привилегии `automation` на всех операциях |
| Проверка привилегий в modules_manager | частично | внутри роутеров `ModuleManeger/server/app/internal/module/routes/*` `auth_privilege_dep` не используется — защита только middleware Traefik `auth_oauth`; целевая модель — доступ только администратора |
| WebSocket `/ws/base` | без forwardauth | labels `device_ws`/`device_wss` в compose не содержат middleware авторизации — соединение не защищено проверкой токена на уровне Traefik |
| Тесты | частично | pytest-тесты есть только у device-сервиса (`SmartHome/tests/`: `automation/` — runner, expression, script-шаг и др., `device/`, корневые test_automation_api_v4/manager/schema) и `shared_lib/auth_dep_lib/tests/`; остальные сервисы без тестов |

## 6. Обнаруженные несоответствия и риски (для отчёта — не для исправления)

1. `readme.md` ссылается на каталог `./script/`, фактически скрипты в `./scripts/` (`setup_all.sh`, `build.sh`, `run.sh`).
2. `DEBUG = True` в `SmartHome/app/bootstrap/settings_prod.py` — при этом монтируется `/media` и не добавляется CORSMiddleware (ветка DEBUG в `server.py`).
3. Дашборд Traefik открыт без авторизации (`--api.insecure=true`, порт 8080) — в конфиге отмечено как «только для локалки».
4. Дефолтные креды администратора `admin/admin` (`ADMIN_BASE_LOGIN/ADMIN_BASE_PASSWORD`, `AuthService/SmartHomeAuth/app/configuration/settings.py`).
5. `modules_manager` работает с `/var/run/docker.sock` — максимальные привилегии в docker-окружении.
6. Значения истории (`values.datatime`) хранятся строкой ISO, а не типом DATETIME — фильтрация по диапазону выполняется строковым сравнением прямо в запросе (`datatime__gte`, `SmartHome/app/db/repositories/device/value.py`); корректность зависит от единообразия формата строк, окно по умолчанию — 7 дней.
7. Орфографические особенности кода (`RABITMQ_*`, `ModuleManeger`, `meneger`, `ingternal`, `websoket`, `AuthorizenCode`, `poligon`) — сохранены в документации как в исходниках.

## 7. Что уточнить у разработчика

1. Какие события инициируют отправку email и используется ли EmailService в текущей версии.
2. Планируется ли удаление остаточного кода: `SmartHome/app/ingternal/`, `PagesServices/app/internal/dashboard/old/`, закомментированная модель `DeviceHistory`.
3. Правила назначения привилегии `base` и состав ролей по умолчанию после инициализации.
4. Какие модули фактически поставляют JSON-страницы для `page_service` и как устроен каталог `PagesServices/app/moduls/`.
5. Ожидается ли потребление `send_room`-сообщений frontend'ом или механизм заменён REST/другими подписками.
