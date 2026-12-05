# 00. Общая информация о проекте SmartHome

> Документ-сводка: контекст для остальных файлов серии `docs/vkr_analysis/`.
> Все сведения собраны по исходному коду репозитория `/home/alex/Project/SmartHome` на момент анализа.

## Назначение системы

SmartHome — программный комплекс «умного дома»: монорепозиторий, объединяющий серверную часть на **FastAPI (Python)**, клиентскую часть на **React + Vite (TypeScript)**, набор вспомогательных микросервисов и расширяемую модульную систему для подключения физических устройств.

Прямое подтверждение: `readme.md` — «Умный дом мой проект на React и FastAPI».

## Решаемые задачи

- централизованное управление устройствами умного дома (добавление, настройка, контроль состояния);
- объединение устройств в комнаты и групповое управление;
- выполнение сценариев автоматизации по триггерам (устройство, комната, время);
- расширение системы через модули двух типов: Python-модули ядра (`modules_core/`) и docker-модули (`modules/`);
- визуальная настройка страниц и дашбордов (web-конструктор);
- централизованная аутентификация и разграничение доступа (OAuth2 + привилегии) для всех сервисов;
- обмен данными с устройствами по MQTT и между сервисами по RabbitMQ.

## Основные функциональные возможности (подтверждено кодом)

| Возможность | Подтверждение |
|---|---|
| CRUD устройств и управление их полями | `SmartHome/app/api/device/device.py` (router `/api-devices/devices`) |
| Типы устройств (маппинг полей) | `SmartHome/app/api/device/device_type.py`, `SmartHome/app/db/models/device/device_type.py` |
| История значений полей устройств | `SmartHome/app/api/device/history.py`, `SmartHome/app/core/runtime/history/writer.py` |
| Комнаты и управление устройствами в комнате | `SmartHome/app/api/room/room.py`, `SmartHome/app/db/models/room/room.py` |
| Автоматизации v4 (YAML-сценарии: триггеры, шаги, выражения) | `SmartHome/app/api/automation/automation_v4.py`, `SmartHome/app/schemas/automation/automation_v4.py` |
| Автоматизации (устаревшая БД-модель, API ещё зарегистрировано) | `SmartHome/app/api/automation/automation.py`, `SmartHome/app/db/models/automation/automation.py` |
| Скрипты (узловой редактор, отдельный сервис и БД) | `ScriptServices/app/internal/script/models/script.py`, `ScriptServices/app/internal/script/routes/script.py` |
| Дашборды (web-конструктор, YAML-хранилище) | `PagesServices/app/internal/dashboard/`, `PagesServices/app/internal/dashboard/storage/dashboard_storage.py` |
| Страницы модулей и навигация | `PagesServices/app/internal/pages/` |
| Аутентификация, OAuth2 (PKCE), SSO, роли и привилегии | `AuthService/SmartHomeAuth/app/internal/auth/routes/`, `AuthService/SmartHomeAuth/app/internal/role/models/role.py` |
| Управление docker-модулями и модулями ядра | `ModuleManeger/server/app/internal/module/routes/` |
| Рассылка email через очередь RabbitMQ | `AuthService/EmailService` (очередь `email`) |
| Обмен с устройствами по MQTT (paho-mqtt) | `modules_core/mqtt_core_module/services/MqttService.py` |
| Интеграция Zigbee2MQTT | `modules_core/zigbee2mqtt_core_module/` |
| Интеграция Yeelight | `modules_core/yeelight_core_module/` |

## Используемые технологии

### Backend

| Технология | Где используется | Подтверждение |
|---|---|---|
| Python + FastAPI | все Python-сервисы | `SmartHome/app/configuration/server.py` и аналоги |
| ormar + databases + SQLAlchemy | ORM поверх MariaDB | `SmartHome/app/db/ormar/dbormar.py` |
| MariaDB (образ `mariadb`) | 4 БД: `SmartHome`, `SmartHomeAuth`, `SmartHomeScript`, `SmartHomePage` | `docker-compose-traefik.yml` |
| Alembic | миграции | `SmartHome/alembic/`, `AuthService/SmartHomeAuth/alembic/`, `PagesServices/alembic/`, `ScriptServices/alembic/` |
| APScheduler (SQLAlchemyJobStore) | планировщик задач (автоматизации, таймеры) | `SmartHome/app/scheduler.py` (jobstore в таблице `apscheduler_jobs`) |
| RabbitMQ (`rabbitmq:3-management`) | межсервисный обмен событиями и командами | `docker-compose-traefik.yml`, `SmartHome/app/lifespan/start_senders.py`, `SmartHome/app/lifespan/listener.py` |
| Mosquitto (MQTT-брокер) | обмен с устройствами | `mosquitto/Dockerfile`, `modules_core/mqtt_core_module/services/MqttService.py` (paho-mqtt) |
| PyYAML | хранение автоматизаций и дашбордов | `SmartHome/app/db/repositories/automation_v4/automation_io.py` |
| Traefik v3.7.1 | reverse proxy, TLS, forwardauth | `docker-compose-traefik.yml`, `traefik.yml`, `traefik_dynamic.yml` |

### Frontend

| Технология | Подтверждение |
|---|---|
| React 19 + Vite + TypeScript | `frontend/client_base/package.json`, `frontend/client_base/vite.config.ts` |
| React Router | `frontend/client_base/src/app/routs.tsx` |
| Redux / react-redux | `frontend/client_base/package.json`, `frontend/client_base/src/app/store` |
| i18next / react-i18next | локализация интерфейса |
| chart.js + react-chartjs-2 | графики истории устройств |
| @xyflow/react | узловой редактор скриптов |
| alex-evo-sh-ui-kit, alex-evo-sh-auth, alex-evo-web-constructor, alex-evo-tree | собственные npm-библиотеки автора (см. `/home/alex/Project/alex-evo-sh-ui-kit`, `/home/alex/Project/alex-evo-sh-auth`) |

### Общие библиотеки (shared_lib)

`shared_lib/` содержит собственные Python-пакеты, собираемые в wheel и подключаемые сервисами скриптами `copy_shared_lib.sh`:

- `auth_dep_lib` — FastAPI-зависимость проверки привилегий по заголовкам от Traefik (`shared_lib/auth_dep_lib/auth_dep_lib/depends/auth.py`, функция `auth_privilege_dep`);
- `config_lib` — генератор роутера конфигурации сервиса (используется в `SmartHome/app/pkg/config/router.py`);
- `loop_lib`, `queue_lib` — цикл фоновых задач и очередь задач (`app/pkg/runtime/loop.py`, `app/pkg/runtime/queue.py` — обёртки);
- `rabitmq` — консьюмер/сендер RabbitMQ (`SmartHome/app/pkg/deps/rabitmq.py`).

## Общая структура проекта

| Директория | Назначение |
|---|---|
| `SmartHome/` | основной backend-сервис устройств («device service», контейнер `device_service`, порт 8006) |
| `AuthService/SmartHomeAuth` | сервис аутентификации (контейнер `auth_service`, порт 8004) |
| `AuthService/EmailService` | сервис отправки email (контейнер `email_service`, порт 8005) |
| `AuthService/auth-service-frontend` | frontend страницы входа (контейнер `client_auth`, путь `/auth-service`) |
| `PagesServices/` | сервис страниц/дашбордов (контейнер `page_service`, порт 8007) |
| `ScriptServices/` | сервис скриптов (контейнер `script_service`, порт 8008) |
| `ModuleManeger/server` | менеджер модулей (контейнер `modules_manager`, порт 8005) |
| `frontend/client_base` | основной frontend (контейнер `frontend`, nginx) |
| `modules_core/` | Python-модули ядра (mqtt, zigbee2mqtt, yeelight, Virtual_devices) — монтируются в `device_service` по пути `app/moduls/moduls` |
| `modules/` | docker-модули (Next.js-приложения: `mqtt_page`, `smarthome_zigbee_containers`) |
| `Configurate/` | конфигурационные данные: `_devices_` (автоматизации YAML), `_managers_` (данные менеджера), `page_service` (дашборды), конфиги модулей |
| `shared_lib/` | общие Python-библиотеки (см. выше) |
| `mosquitto/` | конфиг и Dockerfile MQTT-брокера |
| `scripts/` | shell-скрипты установки/сборки/запуска (`setup_all.sh`, `build.sh`, `run.sh`, `start_module.sh`, `stop_module.sh` и др.) |
| `docs/` | документация (в т.ч. `docs/automation-v4/` — описание движка автоматизаций) |
| `docker-compose-traefik.yml` | основной compose-файл (сервисы ядра, БД, брокеры, frontend) |
| `AuthService/docker-compose-auth.yml` | compose для auth-контурa |
| `ModuleManeger/docker-compose-manager.yml` | compose для менеджера модулей |
| `traefik.yml`, `traefik_dynamic.yml`, `certs/` | конфигурация Traefik и TLS-сертификаты |
| `template/` | шаблон нового модуля (`new_module.sh`, `src/`) |

Запуск: `scripts/run.sh` объединяет три compose-файла (`docker compose -f docker-compose-traefik.yml -f AuthService/docker-compose-auth.yml -f ModuleManeger/docker-compose-manager.yml up -d`).

## Основные сущности предметной области

| Сущность | Представление в коде | Хранение |
|---|---|---|
| Устройство (описание) | `Device` (ormar), `DeviceSerializeSchema` | таблица `devices`, БД `SmartHome` |
| Поле устройства | `DeviceField`, `FieldBase` | таблица `devicefields` |
| Значение поля / история | `Value` | таблица `values` |
| Текущее состояние устройства | `DeviceState` в `DeviceStatusStore` | оперативная память (не БД) |
| Класс устройства | `BaseDevice` + `DeviceClasses` | оперативная память (регистрация через метакласс `DeviceMeta`) |
| Тип устройства | `TypeDevice`, `FieldTypeDevice` | таблицы `typedevices`, `fieldtypedevices` |
| Комната | `Room` | таблица `rooms` |
| Автоматизация v4 | `AutomationSchema` (pydantic) | YAML-файлы `Configurate/_devices_/automation/*.yaml` |
| Автоматизация (legacy) | `Automation`, `TargetItem`, `ConditionItem`, `ActionItem`, `ActionElseItem` | таблицы БД `SmartHome` |
| Скрипт (узловой) | `Script`, `ScriptNode`, `ScriptEdge` | БД `SmartHomeScript` |
| Дашборд | pydantic-модели `PagesServices/app/internal/dashboard/schemas/` | YAML в `Configurate/page_service/dashboards` + таблица `userdashboard` |
| Пользователь / роль / привилегия | `User`, `Role`, `Privilege` | БД `SmartHomeAuth` |
| Сессия / OAuth-клиент | `Session`, `Client`, `AuthorizenCode`, `RefreshData` | БД `SmartHomeAuth` |
| Модуль | `BaseModule` (ядро), `module-config.yml` (docker) | файловая система + конфиги `Configurate/_managers_` |

## Ключевые особенности реализации

1. **Микросервисная архитектура** с единой точкой входа — Traefik. Маршрутизация по префиксам путей (`/api-devices`, `/api-auth`, `/api-pages`, `/api-scripts`, `/api-modules-manager`, `/api-email`).
2. **Централизованная проверка доступа**: Traefik forwardauth обращается к `auth_service` (`/api-auth/oauth/check`), тот возвращает заголовки `x-user-id`, `x-user-role`, `x-user-privilege`, которые backend проверяет через `auth_privilege_dep(...)` (`shared_lib/auth_dep_lib`). Список привилегий сервисов задаётся переменной `AUTH_PIVILEGES` (по умолчанию `device,room,automation,modules_manager,page`).
3. **Состояние устройств хранится в памяти** (`DeviceStatusStore`), а в БД сохраняются описания и история значений. Изменения состояния рассылаются по WebSocket и через RabbitMQ (fanout-обменники `exchangeDeviceData`, `exchangeRoomData`, `exchangeServiceData`).
4. **Автоматизации v4 хранятся в YAML**, а не в БД; исполнение — собственный движок выражений и шагов (`SmartHome/app/core/entities/automation/`), триггеры по времени обрабатываются через APScheduler (`scheduler.add_job(..., trigger="interval", minutes=1)`, `SmartHome/app/lifespan/automation_v4.py`).
5. **Модульность двух уровней**: Python-модули ядра загружаются внутрь процесса `device_service` (динамический импорт, `ModulesArray`, `SmartHome/app/core/state/module_state.py`), а docker-модули запускаются менеджером модулей как отдельные контейнеры через Docker API (`ModuleManeger/server/app/internal/module/run_module.py`, доступ к `/var/run/docker.sock`).
6. **Часть API не требует привилегий**: публичные маршруты `/api-devices/locales` и `/media/modules/` (страница входа и статика модулей) — см. labels Traefik в `docker-compose-traefik.yml`.
7. **Устаревшие (legacy) ветки функционала**: старая БД-модель автоматизаций и API `/api-devices/automation`, закомментированная модель `DeviceHistory`, `PagesServices/app/internal/dashboard/old/`, скрипты `SmartHome/app/ingternal/scripts/`. Активная реализация автоматизаций — v4.

## Важные файлы и директории (быстрый ориентир)

| Файл | Значение |
|---|---|
| `SmartHome/app/configuration/server.py` | сборка FastAPI-приложения device-сервиса |
| `SmartHome/app/lifespan/startup.py` | последовательность инициализации сервиса |
| `SmartHome/app/pkg/routes/__init__.py` | регистрация всех API-роутеров |
| `SmartHome/app/core/state/store_container.py` | контейнер in-memory хранилищ состояния |
| `SmartHome/app/core/entities/device/baseDevice.py` | базовый класс устройства |
| `SmartHome/app/core/state/module_state.py` | загрузчик модулей ядра |
| `SmartHome/app/db/repositories/automation_v4/automation_io.py` | YAML-хранилище автоматизаций |
| `SmartHome/app/scheduler.py` | настройка APScheduler |
| `AuthService/SmartHomeAuth/app/configuration/routes/__init__.py` | состав API auth-сервиса |
| `ModuleManeger/server/app/internal/module/routes/modules.py` | API управления docker-модулями |
| `frontend/client_base/src/app/routs.tsx` | маршруты frontend-приложения |
| `docker-compose-traefik.yml` | инфраструктура и Traefik-метки маршрутизации |
| `.env` | все параметры окружения (БД, RabbitMQ, MQTT, очереди) |
