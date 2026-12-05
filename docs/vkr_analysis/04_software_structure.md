# 04. Структура программного комплекса SmartHome

> Материал для раздела 1.10 «Структура SmartHome». Описана внутренняя организация ключевых сервисов; перечислены только структурообразующие компоненты, а не все файлы.

## 1. Общая структура проекта

Проект — монорепозиторий из шести Python-сервисов (FastAPI), двух frontend-приложений (React) и модульной подсистемы:

``` text
SmartHome/
├── SmartHome/                 # device_service — ядро (устройства, комнаты, автоматизации, модули ядра)
├── AuthService/
│   ├── SmartHomeAuth/         # auth_service — OAuth2/SSO, пользователи, роли
│   ├── EmailService/          # email_service — отправка писем по очереди RabbitMQ
│   └── auth-service-frontend/ # client_auth — страница входа
├── PagesServices/             # page_service — страницы модулей, дашборды
├── ScriptServices/            # script_service — узловые скрипты
├── ModuleManeger/server/      # modules_manager — управление docker-модулями
├── frontend/client_base/      # основное SPA
├── modules_core/              # Python-модули ядра (внутрипроцессные)
├── modules/                   # docker-модули (Next.js, отдельные контейнеры)
├── shared_lib/                # общие Python-библиотеки (auth_dep_lib, config_lib, loop_lib, queue_lib, rabitmq)
├── Configurate/               # конфигурационные данные (YAML/JSON), монтируется в контейнеры
├── mosquitto/, certs/, scripts/, template/, docs/
└── docker-compose-traefik.yml + AuthService/docker-compose-auth.yml + ModuleManeger/docker-compose-manager.yml
```

Все Python-сервисы построены по одному шаблону (`create_app`/класс `Server`, роутеры через `Routes`, ORM `ormar`, общие библиотеки из `shared_lib`), что упрощает перенос практик между сервисами.

## 2. Структура device_service (`SmartHome/app`)

Центральный и наиболее сложный сервис. Слои:

### 2.1. Точка входа и сборка приложения

| Компонент | Файл | Ответственность |
|---|---|---|
| `Server` | `SmartHome/app/configuration/server.py` | сборка FastAPI: OpenAPI (включает `/ws/base`), CORS/StaticFiles по флагу `DEBUG`, подключение БД в `app.state`, регистрация событий, роутов, WebSocket |
| `startup` | `SmartHome/app/lifespan/startup.py` | инициализация: директории, `servicesDataPoll`, очередь задач, подключение БД, запуск APScheduler, регистрация конфигов, фоновый цикл `loop`, подписки истории, WS-сендеры, RabbitMQ-сендеры, слушатели, автоматизации, инициализация устройств |
| `shutdown` | `SmartHome/app/lifespan/shutdown.py` | остановка сендеров/планировщика, финальный flush истории |
| `scheduler` | `SmartHome/app/scheduler.py` | AsyncIOScheduler с SQLAlchemyJobStore (таблица `apscheduler_jobs`) |

### 2.2. Слой API (`app/api`, `app/pkg/routes`)

Роутеры регистрируются в `SmartHome/app/pkg/routes/__init__.py`:

| Роутер | Префикс | Назначение |
|---|---|---|
| `device.router` | `/api-devices/devices` | CRUD устройств, установка значений, статус подключения, опции классов |
| `device_type.router` | `/api-devices/device-types` | CRUD типов устройств, `set_main` |
| `history.router` | `/api-devices/stories` | история значений поля/устройства |
| `room.router` | `/api-devices/rooms` | CRUD комнат, привязка устройств, групповое `set/value` |
| `automation.router` | `/api-devices/automation` | (legacy) автоматизации БД-модели |
| `automation_v4.router` | `/api-devices/automation-v4` | актуальные автоматизации (YAML), run/enable/call-targets/action_commands/expression-capabilities |
| `locales.router` | `/api-devices/locales` | файлы локализации (публично) |
| `router_config` | `/api-devices` (тег `device-config`) | конфигурация сервиса, генерируется `config_lib` |
| WebSocket | `/ws/base` | `websocket_endpoint` → `WebSocketMenager` |

Все приватные endpoint'ы защищены зависимостью `auth_privilege_dep(...)` (`app/pkg/deps/auth.py` → `shared_lib/auth_dep_lib`): чтение заголовков `x-user-id` / `x-user-privilege`, подставляемых Traefik после forwardauth.

### 2.3. Слой состояния (`app/core/state`) — in-memory ядро

Контейнер хранилищ — `StoreContainer` (`app/core/state/store_container.py`, доступ через `get_container()`):

| Класс | Файл | Ответственность |
|---|---|---|
| `DeviceStatusStore` | `core/state/device_store.py` | описания устройств + текущее состояние (`DeviceState`: dict полей, версия, `updated_at`); pub/sub модель: `apply_patch` → события `DevicePatch`/`DeviceSnapshot` подписчикам (device-scoped и global) |
| `RoomStateStore` | `core/state/room_store.py` | агрегация состояний устройств по комнатам и типам: карта `device_field_map`, агрегация по типу поля (binary → логическое OR, number → среднее); события `RoomDevicePatch`/`RoomSnapshot` |
| `DevicesArray` (`connect_store`) | `core/state/connect_store.py` | реестр живых экземпляров устройств (`DevicesArrayItem`: id + объект `IDevice`) — точка доступа к транспортам |
| `DeviceClasses` (`class_store`) | `core/state/class_store.py` | реестр классов устройств (имя → класс), фабрика `get_device(class_name, data)` |
| `AutomationManager_V4` (`automation_store`) | `core/state/automation_store_v4.py` | менеджер автоматизаций: хранение схем, обработчики `on_device_patch`/`on_room_patch`, `run_due_automations`, включение/отключение |
| `ModulesArray` | `core/state/module_state.py` | загрузчик модулей ядра (см. раздел 5) |
| `ObservableDict` / `servicesDataPoll` | `core/state/ObservableDict.py` | наблюдаемые словари для данных сервисов модулей (`SERVICE_POLL`, `SERVICE_DATA_POLL`) |
| события | `core/state/event.py` | pydantic-модели `DevicePatch`, `DeviceSnapshot`, `RoomDevicePatch` и др. |

Ключевые связи состояния (`store_container.py`): `device_store` → подписки `room_state` (агрегация комнат); в `startup.py`/`start_senders.py` добавляются подписчики: WebSocket-рассылка, RabbitMQ-сендеры, `DeviceHistoryWriter`, `AutomationManager_V4`.

### 2.4. Слой доменных сущностей (`app/core/entities`)

#### Устройства

| Класс | Файл | Ответственность |
|---|---|---|
| `BaseDevice` | `core/entities/device/baseDevice.py` | базовый класс устройства: обёртка над `DeviceSerializeSchema`, список полей, `set_value`, `save`, `async_load` (pull-опрос), `is_conected` |
| `DeviceMeta` | `core/entities/device/metaDevice.py` | метакласс: автоматическая регистрация класса устройства в `DeviceClasses` при объявлении |
| `FieldBase` | `core/entities/device/baseField.py` | базовый класс поля (get/set, нормализация) |
| `createField` + типы полей | `core/entities/device/field/createField.py`, `field/types/{binaryField,numberField,enumField}.py` | фабрика и реализации типов `binary`, `number`, `enum` |
| `value_normalizer` | `core/entities/device/field/value_normalizer.py` | приведение строковых значений к типам |
| типы устройств | `core/entities/device/types/types/*.py` (`light`, `switch`, `climate`, `curtains`, `door`, `motion`, `window`, `illuminance`, `window_illuminance`, `light_deco`, `button`) | предопределённые типы: какие поля и их типы; регистрация через `types/register_type.py` |
| интерфейсы | `core/ports/interface/device_class.py` (`IDevice`), `field_class.py` (`IField`) | контракты сущностей |

#### Автоматизации (v4)

| Компонент | Файл | Ответственность |
|---|---|---|
| `run_adapter`, исполнитель шагов | `core/entities/automation/automation_v4.py` | выполнение сценария: шаги `delay`/`action`/`condition`/`await`/`script`, контекст параметров |
| движок выражений | `core/entities/automation/blocks/{expression,expression_arg,evaluate_ref,literalArg,pathArg,expression_capabilities}.py` | AST выражений: binary/unary/call/group, аргументы literal/ref/path, разрешение путей вида `device.<name>.<field>`, `system.time` |
| `device_action_handler`, `COMMANDS` | `core/entities/automation/device_action_handler.py` | реестр команд действий (`register_command`), обработчик `set_value_handler`, endpoint `action_commands` |
| `automation_dependencies` | `core/entities/automation/automation_dependencies.py` | валидация графа вызовов сценариев (защита от циклов), `iter_script_calls`, `get_call_target_error` |
| `AutomationStorage` | `db/repositories/automation_v4/automation_io.py` | YAML-хранилище сценариев (атомарная запись, fcntl-блокировка) |
| (legacy) | `core/entities/automation/automation.py`, `run_automation.py`, `register.py` | старый движок автоматизаций БД-модели |

### 2.5. Слой runtime (`app/core/runtime`)

| Компонент | Файл | Ответственность |
|---|---|---|
| `init_all` | `core/runtime/device/init.py` | загрузка устройств из БД, создание экземпляров через `DeviceClasses`, регистрация в `connect_store`/`device_store` |
| `device_poll` | `core/runtime/device/polling_device.py` | периодический опрос pull-устройств (цикл `loop`, ключ `LOOP_DEVICE_POLLING`) |
| `device_listener` | `core/runtime/device/listener.py` | обработчик очереди `deviceSetValue` → `__queue__.add("set_value", ...)` |
| `send_device_data` / `send_device_patch_data` | `core/runtime/device/send.py` | WebSocket-рассылка (полный срез по интервалу `SEND_DEVICE_CONF` + патчи по подписке) |
| `sender_device/room/service/script` | `core/runtime/*/send_rabbitmq.py` | FanoutSender-издатели в RabbitMQ (обменники device/room/service, очередь scriptData) |
| `setDataService` | `core/runtime/module/listener.py` | обработчик очереди `deviceServerReturnData` → `IBaseService.on_load_data` |
| `DeviceHistoryWriter` | `core/runtime/history/writer.py` | буферизированная запись истории в таблицу `values` |

### 2.6. Слой БД (`app/db`, `app/schemas`)

- `app/db/models/` — ormar-модели (`Device`, `DeviceField`, `Value`, `Room`, `TypeDevice`, `FieldTypeDevice`, legacy-автоматизации).
- `app/db/repositories/` — функции репозиториев по операциям (`create.py`, `read.py`, `update.py`, `delete.py`, `value.py` и т.п.) — тонкий слой над ormar без единого класса-репозитория.
- `app/db/mappers/`, `app/db/cache/` — преобразования моделей в схемы, кэширование.
- `app/schemas/` — pydantic-схемы API и доменных объектов (`DeviceSchema`, `DeviceSerializeSchema`, `AutomationSchema` и др.) + enum'ы (`app/schemas/device/enums.py`).
- `app/pkg/config/core.py` — `__config__` (config_lib): регистрация конфиг-параметров с колбэками (`itemConfig`, `ConfigItemType`), чтение `service_config.yml`.

### 2.7. Инфраструктурный слой (`app/pkg`)

`pkg/logger` (фабрики логгеров), `pkg/deps` (`auth.py`, `rabitmq.py` — `QueueConsumer`, `FanoutSender` из shared_lib), `pkg/runtime` (`loop` — периодический цикл задач, `queue` — очередь задач `__queue__` с обработчиком `set_value`), `pkg/websoket` (`WebSocketMenager` — broadcast `send_information(type, data)`), `pkg/routes` (класс `Routes`).

## 3. Механизм расширения через модули

### 3.1. Модули ядра (внутрипроцессные Python-модули)

- Каталог: `modules_core/` монтируется в `device_service` как `app/moduls/moduls` (`docker-compose-traefik.yml`, volume `modules_core`).
- Загрузчик: `ModulesArray` (`core/state/module_state.py`), вызывается `getModule()` (`app/moduls/__init__.py`) при старте:
  1. `install_dependencies` — читает `module-config.yml` каждого модуля и доустанавливает pip-пакеты (например, `paho-mqtt`, `yeelight`);
  2. `init_modules` — динамический импорт каждого подкаталога, регистрация атрибута `Module`;
  3. `start()` — вызов `Module.start()` у всех модулей.
- Базовые классы: `BaseModule` (`core/ports/module/baseModules.py`, метакласс `ModulesMeta`), `BaseService`/`IBaseService` (`core/ports/module/baseService.py`, `baseServiceInterface.py`) — сервисы модулей (например, MQTT-клиент) регистрируются в `servicesDataPoll[SERVICE_POLL]` и принимают команды через очередь `deviceServerReturnData`.
- Модули регистрируют классы устройств через наследование от `BaseDevice` (метакласс `DeviceMeta` автоматически добавляет класс в `DeviceClasses`) и конфиг-параметры через `__config__.register_config`.

Состав модулей ядра:

| Модуль | Сервисы/классы | Подтверждение |
|---|---|---|
| `mqtt_core_module` | `MqttService` (paho-mqtt клиент к Mosquitto, ретраи, колбэки по топикам), `MQTTDevice`, `device_set_value` | `modules_core/mqtt_core_module/` |
| `zigbee2mqtt_core_module` | `ZigbeeService`, данные координатора в `servicesDataPoll` | `modules_core/zigbee2mqtt_core_module/` |
| `yeelight_core_module` | классы устройств Yeelight | `modules_core/yeelight_core_module/` |
| `Virtual_devices` | виртуальные устройства (эмуляция) | `modules_core/Virtual_devices/` |

### 3.2. Docker-модули

- Каталог `modules/`; каждый модуль — Next.js-приложение с `module-config.yml` (type: `docker`, описание контейнеров, env, labels Traefik).
- Запуск/остановка через `modules_manager` (`ModuleManeger/server/app/internal/module/run_module.py`): генерация docker-compose из конфига, `docker compose build/up/stop`, реестр активных модулей (`active_modules.py` + `Configurate/_managers_/data.json`).
- Встраивание в UI: iframe по маршруту `/modules/<name>` с middleware `moduleauth` (передача Cookie), собственные WS `/ws/<name>`; данные сервисов получают из обменника `exchangeServiceData` (RabbitMQ).
- Frontend-страницы модулей агрегирует `page_service` (`PagesServices/app/internal/pages/logic/`): JSON-файлы страниц, меню, навигация.

### 3.3. Шаблон модуля

`template/new_module.sh` + `template/src/` — генератор заготовки нового модуля.

## 4. Структура остальных backend-сервисов

### 4.1. auth_service (`AuthService/SmartHomeAuth/app`)

- `internal/auth/` — аутентификация: `routes/{login, session, sso}.py`, `routes/oauth/{oauth, login, client}.py`; модели `Session`, `Client`, `AuthorizenCode`, `RefreshData`; схемы, логика, зависимости сессий (`session_dep`, `user_oauth_dep`, `user_preveleg_oauth_dep`).
- `internal/user/` — `User`, CRUD пользователей, смена пароля/роли.
- `internal/role/` — `Role`, `Privilege` (M2M), роуты ролей/привилегий (только `admin`).
- `internal/settings/` — `UserSetting` (JSON), роуты настроек.
- `internal/events/`, `internal/locales/`, `internal/exceptions/`.
- `pkg/email` — отправка задач в очередь `email` для EmailService; `pkg/rabitmq`, `pkg/ormar`.
- `configuration/initialization/` — инициализация привилегий, базовых ролей и admin-пользователя (`initPriviege`, `ADMIN_BASE_LOGIN/ADMIN_BASE_PASSWORD`).

### 4.2. script_service (`ScriptServices/app`)

- `internal/script/` — модели (`Script`, `ScriptNode`, `ScriptEdge`), роуты `/api-scripts/scripts`, схемы, сериализация.
- `internal/expression_parser/` — собственный интерпретатор выражений: `grammar.py`, `tokens.py`, `ast.py`, `evaluator.py`, `context.py`.
- `internal/run_script/` — исполнение: `run.py`, `run_script.py`, `context_build.py`, `context_store.py`, `methods/`.
- `internal/listener/` — слушатели RabbitMQ (`listener.py`, `device.py`, `room.py`, `script.py`, `handlers/`) — очередь `scriptData` и события устройств/комнат для триггеров скриптов.
- `internal/device/` — представление устройств, `internal/sender/` — отправка команд, `configuration/{loop, queue, routes}`.

### 4.3. page_service (`PagesServices/app`)

- `internal/pages/` — страницы модулей: `classes/BaseModules.py`, `ModulesMeta`, `logic/{get_page, get_menu, get_navigation, get_router, get_dialog, modulesArray}.py`, `serialize/` (форматирование web-конструктора), роуты `/api-pages/pages`.
- `internal/dashboard/` — актуальные дашборды: `models/dashboard.py` (`UserDashboard`), `schemas/dashboard.py` (дерево компонентов, actions, data-bindings), `storage/dashboard_storage.py` (YAML, global/users, перекрытие глобальных), роуты `/api-pages/dashboard`.
- `internal/dashboard/old/` — предыдущая версия дашбордов (legacy).
- `internal/listener/`, `internal/poll/`, `internal/senderPoll/` — приём событий устройств по RabbitMQ для отображения на дашбордах.

### 4.4. modules_manager (`ModuleManeger/server/app`)

- `internal/module/routes/{modules, modules_core, core}.py` — API управления.
- `internal/module/{run_module, delete, install_module_core, active_modules, restart, get_by_label}.py` — логика docker compose, реестр активных модулей, кэши модулей.
- `configuration/` — настройки (пути `MODULES_DIR`, `CONFIGURATE_DIR`, `.env`).

## 5. Структура frontend (`frontend/client_base/src`)

Архитектурный стиль — близкий к Feature-Sliced Design (слои `app/pages/widgets/features/entites/shared`):

| Слой | Содержимое | Назначение |
|---|---|---|
| `app` | `App.tsx`, `main.tsx`, `routs.tsx`, `store/` | инициализация, маршрутизация (React Router), Redux store, WS-подписки |
| `pages` | `Home`, `Device`, `DeviceDetail`, `Automations`, `AutomationEditor`, `Room`, `Scripts`, `Dashboards`, `Manager`, `Settings`, `modules`, `Root` | страницы приложения |
| `widgets` | `DeviceCard`, `AutomationCard`, `Automation_v4`, `AddDevice`, `EditDevice`, `Navigation`, `Dashboard`, `ServerConfig`, `ScriptCard` | композиционные блоки UI |
| `features` | `Dashboard`, `Device`, `Room` | действия пользователя (feature-компоненты) |
| `entites` | `devices`, `rooms`, `automation`, `automation_v4`, `dashboard`, `script`, `moduleManager`, `modulePages`, `navigation` | модели, API-клиенты, Redux-reducers, хуки (`hooks/update_device_data`), селекторы |
| `shared` | `api/baseAPI.ts`, `lib/hooks/webSocket.hook`, `ui`, `types`, `img` | базовый HTTP-клиент, WebSocket-хук (обработка `device-send`, `device-send-patch`), общие типы и UI |

Особенности:

- аутентификация через библиотеку `alex-evo-sh-auth` (`useAuth`, `ProtectGate`, `CallbackPage`) — OAuth-флоу с редиректом на `/auth-service`;
- UI на собственном ките `alex-evo-sh-ui-kit`; дашборды — `alex-evo-web-constructor`; редактор скриптов — `@xyflow/react`; графики истории — chart.js; интернационализация — i18next;
- связанные npm-пакеты разрабатываются в соседних репозиториях `/home/alex/Project/alex-evo-sh-ui-kit` и `/home/alex/Project/alex-evo-sh-auth`.

## 6. Механизмы обработки событий и команд (сводка)

| Механизм | Реализация |
|---|---|
| Событийная шина состояния (внутри процесса) | pub/sub в `DeviceStatusStore`/`RoomStateStore` (`subscribe_patch*`, `subscribe_snapshot*`) — события `DevicePatch`, `DeviceSnapshot`, `RoomDevicePatch` |
| Рассылка клиентам | `WebSocketMenager.send_information(type, data)` по `/ws/base`; периодический срез + патчи (`core/runtime/device/send.py`) |
| Межсервисные события | RabbitMQ fanout-обменники (`sender_device/room/service`), очереди (`sender_script`, listeners) |
| Команды устройствам | REST `set_status` → `connect_store` → транспорт модуля; либо очередь `deviceSetValue` → `device_listener` → `__queue__` |
| Фоновые задачи | `loop` (loop_lib) — периодические задачи (`device_poll`, `send_device_data`); APScheduler — датированные/интервальные задачи (автоматизации); `__queue__` — очередь команд |
| Обработка событий устройств | MQTT-колбэки `MqttService` → `device_set_value` → `FieldBase.set` → `device_store.apply_patch` |

## 7. Схема структуры программного комплекса (Mermaid)

``` mermaid
flowchart TB
    subgraph FE["Frontend: frontend/client_base (React SPA)"]
        direction TB
        FE_APP["app: routs.tsx, store (Redux)"]
        FE_PAGES["pages: Device, Room, Automations, AutomationEditor, Scripts, Dashboards, Manager, Settings"]
        FE_WIDGETS["widgets: DeviceCard, AddDevice, EditDevice, Navigation, ServerConfig"]
        FE_ENT["entites: devices, rooms, automation_v4, dashboard, script, moduleManager"]
        FE_SHARED["shared: baseAPI, webSocket.hook"]
        FE_APP --> FE_PAGES --> FE_WIDGETS --> FE_ENT --> FE_SHARED
    end

    subgraph DEV["device_service: SmartHome/app"]
        direction TB
        subgraph DEV_API["Слой API"]
            R_DEVICE["api/device, api/device_type, api/history"]
            R_ROOM["api/room"]
            R_AUTO["api/automation_v4 (+ legacy api/automation)"]
            R_CONF["pkg/config (config_lib)"]
            WS["api/websocket /ws/base → WebSocketMenager"]
        end
        subgraph DEV_CORE["Доменное ядро (app/core)"]
            STATE["state: StoreContainer — DeviceStatusStore, RoomStateStore, DevicesArray, DeviceClasses, AutomationManager_V4, ObservableDict"]
            ENT_DEV["entities/device: BaseDevice + DeviceMeta, FieldBase, createField, types/*"]
            ENT_AUTO["entities/automation: run_adapter, движок выражений blocks/*, device_action_handler (COMMANDS)"]
            RUNTIME["runtime: init_all, device_poll, send (WS), send_rabbitmq, listener, DeviceHistoryWriter"]
        end
        subgraph DEV_DB["Слой данных"]
            REPO["db/repositories: device, room, automation, automation_v4"]
            MODELS["db/models: Device, DeviceField, Value, Room, TypeDevice..."]
            SCHEMAS["schemas: DeviceSchema, AutomationSchema, enums"]
        end
        subgraph DEV_MODS["Подсистема модулей ядра"]
            MODARR["ModulesArray (module_state)"]
            BASEMOD["BaseModule / BaseService (core/ports)"]
            COREM["modules_core: mqtt_core_module (MqttService), zigbee2mqtt_core_module, yeelight_core_module, Virtual_devices"]
            MODARR --> BASEMOD --> COREM
        end
        DEV_API --> DEV_CORE
        DEV_CORE --> DEV_DB
        ENT_DEV --> STATE
        RUNTIME --> STATE
        DEV_CORE --> DEV_MODS
    end

    subgraph AUTH["auth_service: AuthService/SmartHomeAuth/app"]
        A_AUTH["internal/auth: oauth (authorize/token/check), sso, login, session"]
        A_USER["internal/user: User CRUD, password, role"]
        A_ROLE["internal/role: Role, Privilege (M2M)"]
        A_SET["internal/settings: UserSetting (JSON)"]
        A_INIT["configuration/initialization: initPriviege, admin"]
    end

    subgraph SCR["script_service: ScriptServices/app"]
        S_SCRIPT["internal/script: Script, ScriptNode, ScriptEdge + API /api-scripts/scripts"]
        S_PARSE["internal/expression_parser: grammar, ast, evaluator"]
        S_RUN["internal/run_script: run, context_store, methods"]
        S_LIST["internal/listener: script/device/room listeners (RabbitMQ)"]
        S_SCRIPT --> S_PARSE --> S_RUN
        S_LIST --> S_RUN
    end

    subgraph PGS["page_service: PagesServices/app"]
        P_PAGES["internal/pages: pages/menu/navigation модулей (JSON)"]
        P_DASH["internal/dashboard: DashboardStorage (YAML), UserDashboard, API /api-pages/dashboard"]
    end

    subgraph MGR["modules_manager: ModuleManeger/server/app"]
        M_ROUTE["internal/module/routes: /modules, /modules-core, /core"]
        M_RUN["run_module: docker compose через docker.sock"]
        M_ACT["active_modules: реестр (Configurate/_managers_)"]
        M_ROUTE --> M_RUN --> M_ACT
    end

    subgraph EXT["Внешние компоненты"]
        DMODS["docker-модули: modules/mqtt_page, modules/smarthome_zigbee_containers (Next.js)"]
        RMQ["RabbitMQ"]
        MQTTB["Mosquitto (MQTT)"]
    end

    FE -- "REST /api-*, WebSocket /ws/base" --> DEV
    FE -- "OAuth2 редиректы" --> AUTH
    DEV -- "fanout-события, команды" --> RMQ
    SCR -- "очередь scriptData" --> RMQ
    RMQ -- "подписка: exchangeDeviceData, exchangeServiceData" --> PGS
    RMQ -- "подписка: exchangeServiceData" --> DMODS
    COREM -- "MQTT pub/sub" --> MQTTB
    M_RUN -- "запуск контейнеров" --> DMODS
```

Пояснения к схеме:

- Стрелки внутри `device_service` показывают зависимости слоёв: API зависит от ядра состояния, ядро — от слоя данных и модулей.
- `script_service` и `page_service` получают данные устройств через RabbitMQ (события от `device_service`), не через прямые вызовы.
- `auth_service` связан с остальными сервисами только через Traefik forwardauth (на схеме не показан для читаемости; см. `01_architecture.md`).
