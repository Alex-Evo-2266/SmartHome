# 01. Архитектура программной системы SmartHome

> Материал для раздела 1.6 «Архитектура SmartHome». Собран по исходному коду и конфигурации развертывания.

## 1. Общая архитектура

Система построена по **микросервисной архитектуре** с развертыванием в Docker-контейнерах. Все контейнеры объединены внешней сетью `sh-network` (создаётся `scripts/create_network.sh`, имя задаётся переменной `NETWORK_NAME` в `.env`). Единая точка входа — reverse proxy **Traefik v3.7.1**, который маршрутизирует запросы по префиксам путей и выполняет централизованную проверку доступа (forwardauth).

Запуск всего комплекса: `scripts/run.sh` — объединение трёх compose-файлов:

``` bash
docker compose --env-file .env \
  -f docker-compose-traefik.yml \
  -f AuthService/docker-compose-auth.yml \
  -f ModuleManeger/docker-compose-manager.yml up -d
```

Архитектурная модель — **клиент-серверная, модульная, событийно-ориентированная**:

- клиент (React SPA) взаимодействует с сервисами по HTTP API и WebSocket через Traefik;
- сервисы обмениваются событиями через брокер **RabbitMQ** (fanout-обменники и очереди);
- обмен с физическими устройствами выполняется через MQTT-брокер **Mosquitto**;
- каждый сервис имеет собственную БД (**MariaDB**), общей БД нет (database-per-service).

## 2. Основные компоненты и их назначение

| Компонент (контейнер) | Исходники | Порт | Назначение |
|---|---|---|---|
| `traefik` | `docker-compose-traefik.yml`, `traefik.yml` | 1337 (HTTP), 1338 (HTTPS), 8080 (dashboard) | Единая точка входа, маршрутизация по PathPrefix, TLS, forwardauth-мидлвары авторизации |
| `frontend` (`base_frontend`) | `frontend/client_base` (React + Vite + nginx) | 80 | Основное клиентское SPA-приложение, маршрут `/` |
| `client_auth` | `AuthService/auth-service-frontend` | 80 | Frontend страницы входа/SSO, маршрут `/auth-service` (strip prefix) |
| `device_service` | `SmartHome/` (FastAPI) | 8006 | Ядро: устройства, комнаты, типы, история, автоматизации, модули ядра, WebSocket `/ws/base` |
| `auth_service` | `AuthService/SmartHomeAuth` (FastAPI) | 8004 | Аутентификация, OAuth2 (PKCE), SSO, пользователи, роли, привилегии; endpoint'ы проверки для forwardauth |
| `email_service` | `AuthService/EmailService` (FastAPI) | 8005 | Отправка email по сообщениям из очереди RabbitMQ `email` |
| `page_service` | `PagesServices/` (FastAPI) | 8007 | Страницы модулей, навигация, меню, дашборды (web-конструктор) |
| `script_service` | `ScriptServices/` (FastAPI) | 8008 | Узловые скрипты (Script/ScriptNode/ScriptEdge), исполнение, слушает очередь `scriptData` |
| `modules_manager` | `ModuleManeger/server` (FastAPI) | 8005 | Управление модулями: установка/запуск/остановка docker-модулей через Docker API (`/var/run/docker.sock`), данные по модулям ядра и контейнерам |
| `sh_db` | образ `mariadb` | 3306 (внутр.) | БД `SmartHome` (device_service) |
| `sh_auth_db` | образ `mariadb` | 3306 | БД `SmartHomeAuth` (auth_service) |
| `sh_db_script` | образ `mariadb` | 3306 | БД `SmartHomeScript` (script_service) |
| `sh_page_db` | образ `mariadb` | 3306 | БД `SmartHomePage` (page_service) |
| `rabbitmq` | `rabbitmq:3-management` | 5672, 15600 (mgmt) | Брокер сообщений для межсервисного обмена |
| `mosquitto` | `mosquitto/Dockerfile` | 1883 (наружу 1884) | MQTT-брокер для обмена с устройствами |
| `phpmyadmin` | образ `phpmyadmin` | 8089 | Вспомогательный инструмент администрирования БД |
| docker-модули (`mqtt_page`, `smarthome_zigbee_containers`) | `modules/` | 3000 | Next.js-приложения — страницы модулей, запускаются менеджером модулей, встраиваются в UI как iframe (`/modules/<name>`), имеют собственные WebSocket `/ws/<name>` |
| модули ядра (`mqtt_core_module`, `zigbee2mqtt_core_module`, `yeelight_core_module`, `Virtual_devices`) | `modules_core/` | — | Python-модули, загружаемые в процесс `device_service` (монтируются в `app/moduls/moduls`); предоставляют классы устройств и сервисы (MQTT-клиент и др.) |

## 3. Способы взаимодействия между компонентами

### 3.1. HTTP API (REST)

Все сервисы — FastAPI-приложения с REST API. Маршрутизация через Traefik по префиксам (labels в compose-файлах):

| Префикс | Сервис | Роутеры |
|---|---|---|
| `/api-devices` | device_service | `device.py` (`/devices`), `device_type.py` (`/device-types`), `history.py` (`/stories`), `room.py` (`/rooms`), `automation.py` (`/automation`), `automation_v4.py` (`/automation-v4`), `locales` (`/locales`), конфиг-роутер (`config_lib`, тег `device-config`) |
| `/api-auth` | auth_service | `login`, `sso`, `oauth`, `client`, `session`, `user`, `role`, `privilege`, `settings`, `locales` (`AuthService/SmartHomeAuth/app/configuration/routes/__init__.py`) |
| `/api-pages` | page_service | `pages.py` (`/pages`), `dashboard.py` (`/dashboard`) |
| `/api-scripts` | script_service | `script.py` (`/scripts`) |
| `/api-modules-manager` | modules_manager | `modules.py` (`/modules`), `modules_core.py` (`/modules-core`), `core.py` (`/core`) |
| `/api-email` | email_service | внутренние роуты EmailService |

### 3.2. Проверка доступа (Traefik forwardauth)

Механизм определён в `AuthService/docker-compose-auth.yml` (labels `auth_service`):

- `auth_oauth` → `http://auth_service:8004/api-auth/oauth/check` — применяется к `/api-devices`, `/api-pages`, `/api-scripts`, `/api-email`, `/api-modules-manager`;
- `auth_sso` → `/api-auth/sso/check`;
- `auth` → `/api-auth/api/check` (обычная проверка);
- `moduleauth` → `/api-auth/oauth/module-service/check` — для iframe-модулей (передаёт Cookie, X-Original-Uri).

Auth-сервис возвращает заголовки `x-user-id`, `x-user-role`, `x-access-token`, `x-user-privilege` (`authResponseHeaders` в labels). Backend-сервисы проверяют привилегию через зависимость `auth_privilege_dep("device" | "room" | "automation" | ...)` из `shared_lib/auth_dep_lib/auth_dep_lib/depends/auth.py` — сравнение со списком в заголовке `x-user-privilege`.

Исключения (публичные маршруты без middleware): `/api-devices/locales` (страница входа), `/media/modules/` (изображения классов устройств), `/auth-service`, сам frontend.

### 3.3. WebSocket

| Endpoint | Сервис | Назначение |
|---|---|---|
| `/ws/base` | device_service | Рассылка состояний: типы сообщений `device-send` (полный срез периодически), `device-send-patch` (патч изменений), `send_room`, `send_room_patch`. Реализация: `SmartHome/app/api/websocket/websocket.py`, `SmartHome/app/pkg/websoket/manager.py` (`WebSocketMenager`), отправка — `SmartHome/app/core/runtime/device/send.py` |
| `/ws/<module>` | docker-модули | Собственные WebSocket модулей (labels `traefik.http.routers.<module>__ws` в `modules/*/module-config.yml`) |

Frontend-подписка: `frontend/client_base/src/shared/lib/hooks/webSocket.hook`, обработчики регистрируются в `frontend/client_base/src/app/routs.tsx` (типы `device-send`, `device-send-patch`).

### 3.4. RabbitMQ (AMQP)

Параметры в `.env`; подключение в `SmartHome/app/lifespan/start_senders.py`, слушатели в `SmartHome/app/lifespan/listener.py`, обёртки — `SmartHome/app/pkg/deps/rabitmq.py` (библиотека `shared_lib/common_libs/rabitmq`).

Издатели device_service (все — fanout-обменники, кроме script):

| Обменник/очередь | Переменная | Направление | Содержимое |
|---|---|---|---|
| `exchangeDeviceData` (`EXCHANGE_DEVICE_DATA`) | pub | device_service → подписчики (page_service, docker-модули) | полные данные устройств и патчи состояний (`sender_device`, `SmartHome/app/core/runtime/device/send_rabbitmq.py`) |
| `exchangeRoomData` (`EXCHANGE_ROOM_DATA`) | pub | device_service → подписчики | данные комнат (`sender_room`) |
| `exchangeServiceData` (`EXCHANGE_SERVICE_DATA`) | pub | device_service → подписчики | данные сервисов модулей (`sender_service`, подписка на `servicesDataPoll[SERVICE_DATA_POLL]`) |
| очередь `scriptData` (`DATA_SCRIPT`) | pub | device_service → script_service | события для запуска скриптов (`sender_script`) |
| очередь `deviceSetValue` (`DEVICE_VALUE_SEND`) | sub | внешние сервисы → device_service | команды установки значений полей устройств: `device_listener` → `__queue__.add("set_value", ...)` (`SmartHome/app/core/runtime/device/listener.py`) |
| очередь `deviceServerReturnData` (`DATA_LISTEN_QUEUE`) | sub | модули/сервисы → device_service | загрузка данных сервисов: `setDataService` (`SmartHome/app/core/runtime/module/listener.py`) |
| очередь `email` (`EMAIL_QUEUE`) | pub/sub | auth_service → email_service | задачи отправки email |

Также RabbitMQ используется docker-модулями: они получают `EXCHANGE_SERVICE_DATA` и хост/порт RabbitMQ через environment (`modules/*/module-config.yml`).

### 3.5. MQTT

- Брокер — контейнер `mosquitto` (порт 1883 внутри сети).
- Клиент — `MqttService` из `modules_core/mqtt_core_module/services/MqttService.py` (paho-mqtt), работает внутри `device_service`; параметры подключения (host, port, user, password) читаются из конфигурации сервиса (`__config__`, ключи `mqtt-*`, регистрация в `modules_core/mqtt_core_module/__init__.py`).
- Подписки/публикации MQTT-топиков привязаны к полям устройств (`MQTTDevice`, `modules_core/mqtt_core_module/devices/MQTTDevice.py`, колбэки `device_field_set.py`).
- Zigbee2MQTT-модуль (`modules_core/zigbee2mqtt_core_module/services/ZigbeeService.py`) также использует MQTT-транспорт (конфиг `zigbee2mqtt`), поднимая данные координатора в `servicesDataPoll`.

### 3.6. Файловое хранилище (общие тома)

- `Configurate/_devices_` → `device_service: config_files` — YAML-файлы автоматизаций (`config_files/automation/*.yaml`), прочие конфиги.
- `Configurate/page_service` → `page_service: config` — дашборды (`dashboards/global/*.yml`, `dashboards/users/<user>/*.yml`), `service_config.yml`.
- `Configurate/_managers_` → `modules_manager: config` — `data.json`, `modules_cache.json`, `modules_info_cache.json`, `service_config.yml`.
- `Configurate` целиком монтируется в `auth_service` и `page_service` как `config_services`.
- `modules/` и `modules_core/` монтируются в `modules_manager`; `modules_core` — также в `device_service` (`app/moduls/moduls`).
- `.env` монтируется в `modules_manager`; `/var/run/docker.sock` — для управления контейнерами.

## 4. Основные сценарии обмена данными

### 4.1. Запрос клиента с авторизацией

1. Frontend (SPA) вызывает, например, `GET /api-devices/devices` через Traefik.
2. Traefik (middleware `auth_oauth`) передаёт запрос в `auth_service` → `/api-auth/oauth/check`.
3. При успехе Traefik добавляет заголовки `x-user-id`, `x-user-privilege` и проксирует запрос в `device_service`.
4. `device_service` проверяет привилегию `device` (`auth_privilege_dep`) и выполняет обработчик.

Подтверждение: labels в `docker-compose-traefik.yml` и `AuthService/docker-compose-auth.yml`, `SmartHome/app/pkg/deps/auth.py`.

### 4.2. Поток состояния устройства «от устройства к клиенту»

1. Устройство публикует сообщение в MQTT → `MqttService.on_message` → колбэк `device_set_value` → `FieldBase.set()` → `device_store.apply_patch(...)`.
2. `DeviceStatusStore` (`SmartHome/app/core/state/device_store.py`) рассылает патч подписчикам:
   - WebSocket: `send_device_patch_data` → `WebSocketMenager.send_information("device-send-patch", ...)` → все подключённые клиенты;
   - RabbitMQ: `sender_device.send` → обменник `exchangeDeviceData`;
   - история: `DeviceHistoryWriter.on_patch` → буфер → пакетная вставка в таблицу `values` (`SmartHome/app/core/runtime/history/writer.py`);
   - автоматизации: `AutomationManager_V4.on_device_patch` (`SmartHome/app/lifespan/automation_v4.py`);
   - комнаты: `RoomStateStore.on_device_patch` (`SmartHome/app/core/state/store_container.py`).

### 4.3. Команда «установить значение поля устройства»

1. HTTP `GET /api-devices/devices/{system_name}/values/{field_id}/set/{value}` или `PATCH /api-devices/devices/{system_name}/values` → `set_status` (`SmartHome/app/core/services/device/set_status.py`) → экземпляр устройства из `connect_store` (`DevicesArray`) → `BaseDevice.set_value` → транспорт модуля (например, MQTT publish).
2. Альтернативный внешний путь: сообщение в очередь `deviceSetValue` → `device_listener` → очередь задач `__queue__` → установка значения.

### 4.4. Автоматизация по триггеру устройства

1. Патч состояния попадает в `AutomationManager_V4.on_device_patch`.
2. Если триггер сработал, вызывается зарегистрированный колбэк `run_adapter` (`SmartHome/app/core/entities/automation/automation_v4.py`), исполняющий шаги сценария (action → команды устройствам через `device_action_handler`, delay/condition/await/script).
3. Таймерные триггеры обрабатывает APScheduler: задача `automation-v4-run-due` каждую минуту вызывает `run_due_automations` (`SmartHome/app/lifespan/automation_v4.py`).

### 4.5. Управление docker-модулем

1. Клиент вызывает `GET /api-modules-manager/modules/run?...`.
2. `modules_manager` генерирует/читает `docker-compose.yml` модуля (`generate_docker_compose_from_module`) и выполняет `docker compose build/up` через Docker socket (`ModuleManeger/server/app/internal/module/run_module.py`).
3. Контейнер модуля подключается к сети `sh-network`, получает метки Traefik из `module-config.yml` (маршруты `/modules/<name>`, `/ws/<name>`) и переменные окружения для RabbitMQ.

## 5. Где выполняется обработка данных и где хранится состояние

| Данные | Место обработки | Место хранения |
|---|---|---|
| Описания устройств, поля, типы | `device_service` (репозитории `SmartHome/app/db/repositories/device/`) | MariaDB `SmartHome` (таблицы `devices`, `devicefields`, `typedevices`, `fieldtypedevices`) |
| Текущее состояние устройств | `device_service` | оперативная память: `DeviceStatusStore`, `DevicesArray` (в БД не сохраняется) |
| История значений полей | `DeviceHistoryWriter` в `device_service` | таблица `values` БД `SmartHome` (батч-вставка `bulk_create`) |
| Комнаты | `device_service` | таблица `rooms`; агрегированное состояние — in-memory `RoomStateStore` |
| Автоматизации v4 | `device_service` (`AutomationManager_V4`, `run_adapter`) | YAML-файлы `config_files/automation/*.yaml` (том `Configurate/_devices_`) |
| Пользователи, роли, сессии, OAuth | `auth_service` | MariaDB `SmartHomeAuth` |
| Скрипты | `script_service` | MariaDB `SmartHomeScript` (таблицы `scripts`, `scriptnodes`, `scriptedges`) |
| Дашборды | `page_service` | YAML (`Configurate/page_service/dashboards/`) + таблица `userdashboard` БД `SmartHomePage` |
| Конфигурация сервисов (настройки) | каждый сервис (`config_lib`, `__config__`) | `service_config.yml` в соответствующих томах `Configurate/...` |
| Задачи планировщика | `device_service` (APScheduler) | таблица `apscheduler_jobs` БД `SmartHome` (SQLAlchemyJobStore) |
| Данные модулей/сервисов | модули внутри `device_service` | in-memory `servicesDataPoll` + частично конфиг-файлы |

## 6. Особенности развертывания, влияющие на архитектуру

- Единая внешняя сеть `sh-network` (`external: true`) — все три compose-файла ссылаются на неё.
- TLS: сертификаты в `certs/`, HTTPS на порту 1338; HTTP (1337) также активен.
- Healthcheck-зависимости: `device_service` и `page_service` стартуют после `rabbitmq` и своих БД (`depends_on: service_healthy`).
- `modules_manager` имеет доступ к `/var/run/docker.sock` — фактически управляет всем docker-окружением (высокий уровень привилегий).
- Статика модулей (`/media/modules/`) и locales открыты без авторизации (нужны для страницы входа).
- Сервисы собираются с `command.sh` (запуск uvicorn); код монтируется томами, что указывает на dev-oriented развертывание (код в контейнере не запечён в образ).
- Дашборд Traefik доступен без авторизации (`--api.insecure=true`, порт 8080) — отмечено как «только для локалки».

## 7. Схема архитектуры (Mermaid)

``` mermaid
flowchart LR
    subgraph Client["Клиентская часть"]
        FE["frontend (React SPA)\nfrontend/client_base"]
        AFE["client_auth (страница входа)\nAuthService/auth-service-frontend"]
    end

    subgraph Edge["Точка входа"]
        TR["Traefik v3\nreverse proxy + TLS + forwardauth\n:1337/:1338"]
    end

    subgraph Services["Backend-сервисы (FastAPI)"]
        DEV["device_service :8006\nSmartHome/\nустройства, комнаты, автоматизации, модули ядра, WebSocket /ws/base"]
        AUTH["auth_service :8004\nAuthService/SmartHomeAuth\nOAuth2/SSO, роли, привилегии"]
        EMAIL["email_service :8005\nAuthService/EmailService"]
        PAGE["page_service :8007\nPagesServices/\nстраницы, дашборды"]
        SCRIPT["script_service :8008\nScriptServices/\nскрипты"]
        MGR["modules_manager :8005\nModuleManeger/server\nуправление модулями"]
    end

    subgraph Data["Хранилища данных"]
        DB1[("MariaDB SmartHome")]
        DB2[("MariaDB SmartHomeAuth")]
        DB3[("MariaDB SmartHomeScript")]
        DB4[("MariaDB SmartHomePage")]
        FS["Файловое хранилище Configurate/\n(YAML: автоматизации, дашборды, конфиги)"]
    end

    subgraph Brokers["Брокеры сообщений"]
        RMQ["RabbitMQ\nexchangeDeviceData / exchangeRoomData / exchangeServiceData\nочереди: deviceSetValue, deviceServerReturnData, scriptData, email"]
        MQTT["Mosquitto\nMQTT-брокер :1883"]
    end

    subgraph External["Внешние / модульные компоненты"]
        DEVICES["Физические устройства\n(MQTT, Zigbee2MQTT, Yeelight)"]
        DMODS["docker-модули (Next.js)\nmodules/mqtt_page, modules/smarthome_zigbee_containers\nпути /modules/*, /ws/*"]
        DOCKER["Docker Engine\n(docker.sock)"]
    end

    FE -- "HTTP REST, WebSocket" --> TR
    AFE -- "HTTP" --> TR
    TR -- "forwardauth\n/api-auth/oauth/check" --> AUTH
    TR -- "/api-devices, /ws/base" --> DEV
    TR -- "/api-auth" --> AUTH
    TR -- "/api-pages" --> PAGE
    TR -- "/api-scripts" --> SCRIPT
    TR -- "/api-modules-manager" --> MGR
    TR -- "/api-email" --> EMAIL

    DEV -- "SQL (ormar)" --> DB1
    AUTH -- "SQL" --> DB2
    SCRIPT -- "SQL" --> DB3
    PAGE -- "SQL" --> DB4
    DEV -- "чтение/запись YAML" --> FS
    PAGE -- "чтение/запись YAML" --> FS
    MGR -- "чтение конфигов" --> FS

    DEV -- "fanout: события устройств/комнат/сервисов" --> RMQ
    RMQ -- "очередь scriptData" --> SCRIPT
    RMQ -- "очередь deviceSetValue, deviceServerReturnData" --> DEV
    AUTH -- "очередь email" --> RMQ
    RMQ --> EMAIL
    RMQ -- "exchangeServiceData (подписка)" --> DMODS

    DEV -- "MQTT pub/sub\n(paho-mqtt, mqtt_core_module)" --> MQTT
    MQTT -- "telemetry, команды" --> DEVICES

    MGR -- "docker compose build/up" --> DOCKER
    DOCKER -- "запуск контейнеров" --> DMODS
    TR -- "/modules/*, /ws/*" --> DMODS
```

Примечания к схеме:

- Схема показывает только крупные компоненты; внутренняя структура сервисов вынесена в `04_software_structure.md`.
- Стрелки `DEV --> RMQ` и `RMQ --> DEV` объединены логически: сервис одновременно издатель и подписчик (разные очереди/обменники).
- `zigbee2mqtt_core_module` использует MQTT-транспорт; внешний zigbee2mqtt-контейнер входит в состав docker-модуля `smarthome_zigbee_containers` (см. `Configurate/smarthome_zigbee_containers_zigbee2mqtt/`).
