# 03. Проектирование хранилища данных SmartHome

> Материал для раздела 1.9 «Проектирование хранилища данных». Описаны реальные модели (ormar) и файловые хранилища; для каждого источника указан путь к коду.

## 1. Используемая СУБД

- **MariaDB** (образ `mariadb` в `docker-compose-traefik.yml`). Четыре независимые базы — по одной на сервис (подход database-per-service):
  - `SmartHome` (контейнер `sh_db`) — сервис устройств;
  - `SmartHomeAuth` (контейнер `sh_auth_db`) — сервис аутентификации;
  - `SmartHomeScript` (контейнер `sh_db_script`) — сервис скриптов;
  - `SmartHomePage` (контейнер `sh_page_db`) — сервис страниц/дашбордов.
- ORM — **ormar** поверх `databases` + SQLAlchemy, драйвер `mysql+pymysql` (`SmartHome/app/db/ormar/dbormar.py`, аналоги в остальных сервисах как `app/pkg/ormar/dbormar.py`).
- Миграции — **Alembic** (`SmartHome/alembic/`, `AuthService/SmartHomeAuth/alembic/`, `PagesServices/alembic/`, `ScriptServices/alembic/`).
- Дополнительно в БД `SmartHome` работает jobstore планировщика: таблица `apscheduler_jobs` (`SmartHome/app/scheduler.py`, SQLAlchemyJobStore).

## 2. БД `SmartHome` (device_service)

Модели: `SmartHome/app/db/models/`. Имена таблиц подтверждены миграциями `SmartHome/alembic/versions/`.

### 2.1. Таблица `devices` — описание устройства

Модель `Device` (`SmartHome/app/db/models/device/device.py`).

| Поле | Тип | PK | FK | NULL | Назначение |
|---|---|---|---|---|---|
| `system_name` | VARCHAR(200) | да | — | нет | системное (уникальное) имя устройства |
| `name` | VARCHAR(200) | — | — | нет | отображаемое имя |
| `class_device` | VARCHAR(200) | — | — | нет | имя класса устройства из реестра `DeviceClasses` (определяет модуль-обработчик) |
| `type` | VARCHAR(200) | — | — | да | тип устройства (`light`, `switch`, `climate` и т.д.) |
| `address` | VARCHAR(200) | — | — | да | адрес устройства (топик, IP и т.п.) |
| `connection_config` | VARCHAR(2000) | — | — | да | конфигурация подключения (строка, часто JSON) |
| `type_command` | VARCHAR(200) | — | — | нет | формат команд: `json` / `string` (`ReceivedDataFormat`) |
| `type_get_data` | VARCHAR(200) | — | — | нет | способ получения данных: `pull` / `push` (`DeviceGetData`) |
| `status` | VARCHAR(200) | — | — | нет | статус подключения: `link` / `unlink` (`DeviceStatusField`) |
| `room` | VARCHAR(200) | — | да → `rooms.name` | да | комната (при удалении комнаты — `SET NULL`) |
| `position_in_room` | VARCHAR(200) | — | — | да | позиция устройства в комнате (для UI) |

### 2.2. Таблица `devicefields` — поле устройства

Модель `DeviceField` (`SmartHome/app/db/models/device/device.py`).

| Поле | Тип | PK | FK | NULL | Назначение |
|---|---|---|---|---|---|
| `id` | VARCHAR(100) | да | — | нет | идентификатор поля |
| `name` | VARCHAR(200) | — | — | нет | имя поля (используется как ключ состояния) |
| `category` | VARCHAR(50) | — | — | да | `config` / `diagnostic` (`DeviceFieldCategory`) |
| `tag` | VARCHAR(200) | — | — | да | тег (добавлен миграциями `device_field_tag`) |
| `address` | VARCHAR(200) | — | — | да | адрес поля (например, MQTT-топик) |
| `type` | VARCHAR(200) | — | — | нет | тип поля: `binary`, `number`, `text`, `enum`, `base`, `counter` (`TypeDeviceField`) |
| `type_get_value` | VARCHAR(200) | — | — | да | способ чтения: `publish` / `read` (`FieldGetDataType`) |
| `low` / `high` | VARCHAR(200) | — | — | да | границы для числовых полей |
| `enum_values` | VARCHAR(1000) | — | — | да | допустимые значения для enum-полей |
| `read_only` | BOOLEAN | — | — | нет | только чтение |
| `icon` | VARCHAR(200) | — | — | нет | иконка UI (default `room`) |
| `unit` | VARCHAR(200) | — | — | да | единицы измерения |
| `entity` | VARCHAR(100) | — | — | да | привязка к сущности модуля |
| `virtual_field` | BOOLEAN | — | — | нет | виртуальное поле (не связано с железом) |
| `device` | VARCHAR(200) | — | да → `devices.system_name` | — | устройство (`CASCADE`) |

### 2.3. Таблица `values` — история значений полей

Модель `Value` (`SmartHome/app/db/models/device/device.py`). Записи создает `DeviceHistoryWriter` (`SmartHome/app/core/runtime/history/writer.py`): буферизация + пакетная вставка `bulk_create`, debounce по полю.

| Поле | Тип | PK | FK | NULL | Назначение |
|---|---|---|---|---|---|
| `id` | VARCHAR(100) | да | — | нет | UUID записи |
| `datatime` | VARCHAR(50) | — | — | нет | время в ISO-строке (не datetime-тип) |
| `value` | VARCHAR(500) | — | — | нет | значение поля (строка) |
| `status_device` | VARCHAR(50) | — | — | нет | статус устройства при записи (`StatusDevice`: `online`/`offline`/…) |
| `field` | VARCHAR(100) | — | да → `devicefields.id` | — | поле (`CASCADE`) |

Примечание: закомментированная модель `DeviceHistory` (по-устройственная история) в том же файле не используется.

### 2.4. Таблица `rooms` — комната

Модель `Room` (`SmartHome/app/db/models/room/room.py`).

| Поле | Тип | PK | NULL | Назначение |
|---|---|---|---|---|
| `name` | VARCHAR(200) | да | нет | имя комнаты |
| `poligon` | VARCHAR(500) | — | нет | геометрия комнаты для планировки (default `""`) |

Связь «комната → устройства»: один ко многим через `devices.room` (FK с `SET NULL`). Агрегированное состояние комнаты хранится в памяти (`RoomStateStore`), в БД не пишется.

### 2.5. Таблицы типов устройств: `typedevices`, `fieldtypedevices`

Модели `TypeDevice`, `FieldTypeDevice` (`SmartHome/app/db/models/device/device_type.py`).

`typedevices`: `id` (PK, VARCHAR(100)), `name_type` (VARCHAR(100)), `device` (VARCHAR(100) — тип устройства, напр. `light`), `main` (BOOLEAN — основной тип).

`fieldtypedevices`: `id` (PK), `device_type` (FK → `typedevices.id`, CASCADE), `name_field_type` (VARCHAR(100)), `id_field_device` (VARCHAR(100) — id поля конкретного устройства), `description` (VARCHAR(300)), `required` (BOOLEAN), `field_type` (VARCHAR(200), `TypeDeviceField`).

Назначение: маппинг «тип устройства → какие поля и какого типа у него должны быть» для унификации отображения в комнатах/автоматизациях.

### 2.6. (Legacy) Таблицы автоматизаций старой версии

Модели `Automation`, `TargetItem`, `ConditionItem`, `ActionItem`, `ActionElseItem` (`SmartHome/app/db/models/automation/automation.py`); таблицы `automations`, `targetitems`, `conditionitems`, `actionitems`, `actionelseitems`. API `/api-devices/automation` зарегистрировано, но стартовая инициализация использует автоматизации v4 (YAML). Актуальная система хранения автоматизаций — файловая (см. раздел 6).

| Таблица | Ключ | Назначение |
|---|---|---|
| `automations` | `name` (PK, VARCHAR(200)) | имя, `condition_type` (AND/OR), `is_enabled` |
| `targetitems` | `id` (INT, autoinc) | триггеры: `service`, `trigger`, `option`, FK → `automations.name` |
| `conditionitems` | `id` (INT, autoinc) | условия: `operation`, `arg1_service`, `arg1`, `arg2_service`, `arg2`, FK |
| `actionitems` | `id` (INT, autoinc) | действия: `index`, `service`, `action`, `data`, `type_set`, FK |
| `actionelseitems` | `id` (INT, autoinc) | else-ветка: `index`, `service`, `object`, `field`, `data`, `type_set`, FK |

Все FK на `automations.name` с `CASCADE`.

### 2.7. (Legacy) Таблица `room_devices`

Присутствует в миграциях (`44d0c61108bb_room.py`, `b1dc329e6c03_room3.py`, `eaf9aa979e7b_room.py`) как ассоциативная таблица `room` → `rooms.name`, `device` → `devices.system_name` (обе FK `CASCADE`). В текущем коде модель отсутствует — связь реализована полем `devices.room`. Считать устаревшей.

### 2.8. Таблица `apscheduler_jobs`

Создаётся SQLAlchemyJobStore планировщика (`SmartHome/app/scheduler.py`). Хранит сериализованные задачи APScheduler (в т.ч. периодическую задачу автоматизаций `automation-v4-run-due`). Управляется библиотекой, структура не описывается моделями проекта.

## 3. БД `SmartHomeAuth` (auth_service)

Модели: `AuthService/SmartHomeAuth/app/internal/{user,role,auth,settings}/models/`.

### 3.1. Таблица `users` — пользователь

Модель `User` (`.../user/models/user.py`). Уникальный constraint по `name`.

| Поле | Тип | PK | FK | NULL | Назначение |
|---|---|---|---|---|---|
| `id` | VARCHAR(100) | да | — | нет | идентификатор пользователя |
| `name` | VARCHAR(100) | — | — | нет | логин (уникальный) |
| `email` | VARCHAR(200) | — | — | нет | email (default `""`) |
| `password` | VARCHAR(400) | — | — | нет | хэш пароля |
| `role` | VARCHAR(100) | — | да → `roles.id` | — | роль (`RESTRICT`) |

### 3.2. Таблицы `roles`, `privileges`, `roles_privileges`

Модель `Role` (`.../role/models/role.py`): `id` (PK), `role_name` (уникальный), связь `ManyToMany(Privilege)` → ассоциативная таблица `roles_privileges`.
Модель `Privilege`: `id` (PK), `privilege` (уникальный, VARCHAR(200)).
Связь: многие ко многим.

### 3.3. Таблица `sessions` — сессия

Модель `Session` (`.../auth/models/auth.py`), constraint уникальности по паре (`access`, `refresh`).

| Поле | Тип | PK | FK | Назначение |
|---|---|---|---|---|
| `id` | VARCHAR(100) | да | — | идентификатор сессии |
| `user` | VARCHAR(100) | — | да → `users.id` (CASCADE) | владелец |
| `service` | VARCHAR(100) | — | — | сервис, для которого выдана сессия |
| `access` / `refresh` | TEXT(512) | — | — | токены |
| `expires_at` | DATETIME | — | — | срок действия |
| `host` | TEXT(200) | — | — | хост |
| `ip` | VARCHAR(100) | — | — | IP клиента |
| `type` | VARCHAR(20) | — | — | тип сессии (`TypeSession`) |

### 3.4. Таблица `clients` — OAuth-клиент

Модель `Client`: `id` (PK), `name` (VARCHAR(100)), `redirect_uri` (VARCHAR(200)).

### 3.5. Таблица `authorizencodes` — код авторизации (OAuth2 + PKCE)

Модель `AuthorizenCode`: `id` (PK), `code` (VARCHAR(512)), `redirect_uri`, `code_challenge` (VARCHAR(100)), FK → `users.id`, FK → `clients.id`, FK → `sessions.id` (все CASCADE), `expires_at` (DATETIME).

### 3.6. Таблица `refreshdatas` — refresh-токены OAuth

Модель `RefreshData`: `id` (PK), `token` (VARCHAR(512)), FK → `users.id`, FK → `clients.id`, FK → `sessions.id` (все CASCADE), `expires_at`.
(В миграциях также встречается таблица `refreshs` — ранняя версия; актуальная модель — `RefreshData`.)

### 3.7. Таблица `usersettings` — пользовательские настройки

Модель `UserSetting` (`.../settings/models/settings.py`): `id` (PK), `user` (FK → `users.id`, CASCADE, unique), `data` (**JSON**, default `{}`). Единственное обнаруженное JSON-поле проекта; назначение — произвольные UI-настройки пользователя.

### 3.8. Таблица `sessionmoduleservices`

Присутствует в миграциях `AuthService/SmartHomeAuth/alembic/versions/`; модель в текущем коде не обнаружена (предположительно хранила сессии для iframe-модулей; endpoint'ы `/module-service/temp-token` и `/module-service/check` существуют). Требует уточнения у разработчика.

## 4. БД `SmartHomeScript` (script_service)

Модели: `ScriptServices/app/internal/script/models/script.py`.

### 4.1. Таблица `scripts`

| Поле | Тип | PK | NULL | Назначение |
|---|---|---|---|---|
| `id` | VARCHAR(200) | да | нет | идентификатор скрипта |
| `name` | VARCHAR(200) | — | нет | имя (unique) |
| `description` | VARCHAR(500) | — | да | описание |
| `is_active` | BOOLEAN | — | нет | активен |
| `created_at`, `updated_at` | DATETIME | — | нет | метки времени (default utcnow) |

### 4.2. Таблица `scriptnodes` — узел скрипта

| Поле | Тип | PK | FK | Назначение |
|---|---|---|---|---|
| `id` | VARCHAR(200) | да | — | id узла |
| `script` | VARCHAR(200) | — | да → `scripts.id` | скрипт |
| `type` | VARCHAR(20) | — | — | `trigger` / `condition` / `action` (`ScriptNodeType`, default `action`) |
| `expression` | TEXT | — | — | строка выражения для интерпретатора |
| `description` | TEXT | — | — | описание |
| `x`, `y` | INT | — | — | позиция узла в UI-редакторе |

### 4.3. Таблица `scriptedges` — связь узлов

| Поле | Тип | PK | FK | Назначение |
|---|---|---|---|---|
| `id` | VARCHAR(200) | да | — | id связи |
| `script` | VARCHAR(200) | — | да → `scripts.id` | скрипт |
| `source_node` | VARCHAR(200) | — | да → `scriptnodes.id` | источник |
| `target_node` | VARCHAR(200) | — | да → `scriptnodes.id` | приёмник |
| `condition_label` | VARCHAR(50) | — | — | метка ветки условия |

## 5. БД `SmartHomePage` (page_service)

### 5.1. Таблица `userdashboard`

Модель `UserDashboard` (`PagesServices/app/internal/dashboard/models/dashboard.py`).

| Поле | Тип | PK | NULL | Назначение |
|---|---|---|---|---|
| `id` | INT | да (autoinc) | нет | id записи |
| `user_id` | VARCHAR(255), index | — | нет | владелец |
| `dashboard_id` | VARCHAR(255), index | — | нет | идентификатор дашборда |
| `title` | VARCHAR(255) | — | нет | заголовок |

Сами содержимые дашбордов хранятся в YAML (см. ниже) — таблица фиксирует только реестр «пользователь ↔ дашборд».

## 6. Файловое хранилище (вне БД)

Значительная часть данных хранится в файлах, а не в БД. Корневой каталог конфигурации — `Configurate/` (монтируется томами в контейнеры, см. `docker-compose-*.yml`).

| Данные | Расположение | Формат | Код |
|---|---|---|---|
| Автоматизации v4 | `Configurate/_devices_/automation/*.yaml` (в контейнере `config_files/automation`) | YAML по схеме `AutomationSchema` (id, name, trigger[], steps{}, expressions{}, parameters{}, entry, is_enabled, schema_version) | `SmartHome/app/db/repositories/automation_v4/automation_io.py` (`AutomationStorage`: атомарная запись через temp-файл + `os.replace`, `allow_unicode`, блокировка `.dependencies.lock` через fcntl) |
| Дашборды | `Configurate/page_service/dashboards/global/*.yml` и `.../users/<user_id>/*.yml` | YAML (модель dashboard: data, actions, дерево компонентов web-конструктора) | `PagesServices/app/internal/dashboard/storage/dashboard_storage.py`, `.../schemas/dashboard.py` |
| Конфигурация сервисов | `service_config.yml` в `Configurate/_managers_/`, `Configurate/page_service/` и т.п. | YAML | библиотека `config_lib`, `SmartHome/app/pkg/config/core.py` |
| Конфигурация устройств | `Configurate/_devices_/` → `config_files` (кроме automation — прочие конфиг-файлы устройств) | файлы | монтирование в `docker-compose-traefik.yml` |
| Страницы модулей | JSON-файлы `pages/*.json` в директориях модулей | JSON (схемы `WebConstructorData`, `components.py`) | `PagesServices/app/internal/pages/logic/get_page.py` |
| Данные менеджера модулей | `Configurate/_managers_/{data.json, modules_cache.json, modules_info_cache.json}` | JSON | `ModuleManeger/server/app/internal/module/active_modules.py` |
| Конфиги модулей | `module-config.yml` в `modules/*/` и `modules_core/*/` | YAML (name, type: core/docker, containers, dependencies) | `ModuleManeger/server/app/internal/module/`, `SmartHome/app/core/state/module_state.py` |
| Медиа (иконки, изображения классов устройств) | `SmartHome/media/`, `modules_core/*/img` → `/media/modules/` | файлы | `SmartHome/app/bootstrap/const.py` (`MEDIA_DIR`, `MODULES_DIR`) |
| Локализация | `SmartHome/locales/`, `AuthService/SmartHomeAuth/locales/` | JSON/файлы переводов | `SmartHome/app/api/locales/` |
| Логи | `SmartHome/logs/`, `PagesServices/logs/`, `ScriptServices/logs/` | текст | `app/pkg/logger` |

### Разграничение «описание / состояние / история / конфигурация»

| Категория | Где хранится |
|---|---|
| Описание устройства (структура, поля) | БД: `devices`, `devicefields` |
| Текущее состояние устройства | **только в памяти**: `DeviceStatusStore._states` (`SmartHome/app/core/state/device_store.py`); восстанавливается по событиям после рестарта, в БД не сохраняется |
| История изменения состояния | БД: `values` (писатель `DeviceHistoryWriter`) |
| Конфигурация устройства | БД (`devices.connection_config`) + файлы `Configurate/_devices_/` |
| Данные модулей/сервисов | память (`servicesDataPoll`, `SmartHome/app/core/state/ObservableDict.py`) + конфиги модулей |
| Сценарии автоматизации | YAML-файлы (v4); legacy — БД-таблицы автоматизаций |
| Скрипты | БД `SmartHomeScript` |
| Дашборды | YAML + реестр в `userdashboard` |

## 7. Концептуальная модель данных (Mermaid)

Основные сущности предметной области и их связи (не привязано к конкретным таблицам):

``` mermaid
erDiagram
    USER ||--|| ROLE : "имеет роль"
    ROLE }|--|{ PRIVILEGE : "набор привилегий"
    USER ||--o{ SESSION : "открывает"
    USER ||--o| USER_SETTING : "настройки"
    CLIENT ||--o{ AUTHORIZATION_CODE : "выдаёт код"
    USER ||--o{ AUTHORIZATION_CODE : "получает"
    SESSION ||--o{ REFRESH_TOKEN : "обновляется"
    ROOM ||--o{ DEVICE : "размещает"
    DEVICE ||--|{ DEVICE_FIELD : "состоит из полей"
    DEVICE_FIELD ||--o{ VALUE_RECORD : "история значений"
    DEVICE }o--o| DEVICE_TYPE : "имеет тип"
    DEVICE_TYPE ||--|{ FIELD_TYPE : "маппинг полей"
    AUTOMATION }o--o{ DEVICE : "триггеры и действия"
    ROOM }o--o{ AUTOMATION : "триггеры комнаты"
    SCRIPT ||--|{ SCRIPT_NODE : "узлы"
    SCRIPT_NODE ||--o{ SCRIPT_EDGE : "исходящие связи"
    USER ||--o{ DASHBOARD : "персональные дашборды"
    MODULE }o--o{ DEVICE : "классы устройств"
```

## 8. Логическая модель базы данных (Mermaid)

Реальные таблицы и связи (объединённая схема всех четырёх БД; в реальности таблицы изолированы по сервисам и межбазовых FK не существует):

``` mermaid
erDiagram
    devices {
        string system_name PK
        string name
        string class_device
        string type
        string address
        string connection_config
        string type_command
        string type_get_data
        string status
        string room FK
        string position_in_room
    }
    devicefields {
        string id PK
        string name
        string category
        string tag
        string address
        string type
        string type_get_value
        string low
        string high
        string enum_values
        boolean read_only
        string icon
        string unit
        string entity
        boolean virtual_field
        string device FK
    }
    values {
        string id PK
        string datatime
        string value
        string status_device
        string field FK
    }
    rooms {
        string name PK
        string poligon
    }
    typedevices {
        string id PK
        string name_type
        string device
        boolean main
    }
    fieldtypedevices {
        string id PK
        string device_type FK
        string name_field_type
        string id_field_device
        string description
        boolean required
        string field_type
    }
    automations {
        string name PK
        string condition_type
        boolean is_enabled
    }
    targetitems {
        int id PK
        string service
        string trigger
        string option
        string automation FK
    }
    conditionitems {
        int id PK
        string operation
        string arg1_service
        string arg1
        string arg2_service
        string arg2
        string automation FK
    }
    actionitems {
        int id PK
        int index
        string service
        string action
        string data
        string type_set
        string automation FK
    }
    actionelseitems {
        int id PK
        int index
        string service
        string object
        string field
        string data
        string type_set
        string automation FK
    }
    users {
        string id PK
        string name
        string email
        string password
        string role FK
    }
    roles {
        string id PK
        string role_name
    }
    privileges {
        string id PK
        string privilege
    }
    roles_privileges {
        string role FK
        string privilege FK
    }
    sessions {
        string id PK
        string user FK
        string service
        string access
        string refresh
        datetime expires_at
        string host
        string ip
        string type
    }
    clients {
        string id PK
        string name
        string redirect_uri
    }
    authorizencodes {
        string id PK
        string code
        string redirect_uri
        string code_challenge
        string user FK
        string client FK
        string session FK
        datetime expires_at
    }
    refreshdatas {
        string id PK
        string token
        string user FK
        string client FK
        string session FK
        datetime expires_at
    }
    usersettings {
        string id PK
        string user FK
        json data
    }
    scripts {
        string id PK
        string name
        string description
        boolean is_active
        datetime created_at
        datetime updated_at
    }
    scriptnodes {
        string id PK
        string script FK
        string type
        string expression
        string description
        int x
        int y
    }
    scriptedges {
        string id PK
        string script FK
        string source_node FK
        string target_node FK
        string condition_label
    }
    userdashboard {
        int id PK
        string user_id
        string dashboard_id
        string title
    }

    rooms ||--o{ devices : "room (SET NULL)"
    devices ||--|{ devicefields : "device (CASCADE)"
    devicefields ||--o{ values : "field (CASCADE)"
    typedevices ||--|{ fieldtypedevices : "device_type (CASCADE)"
    automations ||--|{ targetitems : "triggers (CASCADE)"
    automations ||--|{ conditionitems : "conditions (CASCADE)"
    automations ||--|{ actionitems : "actions (CASCADE)"
    automations ||--|{ actionelseitems : "else_branch (CASCADE)"
    roles ||--|{ users : "role (RESTRICT)"
    roles }|--|{ privileges : "roles_privileges (M2M)"
    users ||--o{ sessions : "user (CASCADE)"
    users ||--o{ authorizencodes : "user (CASCADE)"
    clients ||--o{ authorizencodes : "client (CASCADE)"
    sessions ||--o{ authorizencodes : "session (CASCADE)"
    users ||--o{ refreshdatas : "user (CASCADE)"
    clients ||--o{ refreshdatas : "client (CASCADE)"
    sessions ||--o{ refreshdatas : "session (CASCADE)"
    users ||--o| usersettings : "user (CASCADE)"
    scripts ||--|{ scriptnodes : "nodes"
    scripts ||--|{ scriptedges : "edges"
    scriptnodes ||--o{ scriptedges : "out_edges"
    scriptnodes ||--o{ scriptedges : "in_edges"
```

Примечания к логической модели:

- Таблица `room_devices` и legacy-таблицы миграций auth (`refreshs`, `sessionmoduleservices`) на схему не включены (см. разделы 2.7 и 3.8).
- Автоматизации v4, дашборды, текущее состояние устройств и данные сервисов модулей на ER-схему не включены: они хранятся в YAML/памяти и не являются таблицами БД.
- Межбазовых связей нет: например, `userdashboard.user_id` логически ссылается на `users.id` БД `SmartHomeAuth`, но FK отсутствует (связь поддерживается приложением).

## 9. Ограничения и особенности хранения

1. **Все значения полей устройств хранятся как строки** (`values.value` VARCHAR(500), `datatime` — строка ISO вместо DATETIME) — типизация выполняется на уровне приложения (`value_normalizer`, `SmartHome/app/core/entities/device/field/value_normalizer.py`).
2. Первичные ключи — строковые (`system_name`, `name`, `id`), что делает имена сущностей бизнес-значимыми и переиспользуемыми в API.
3. Каскадные удаления настроены через `ReferentialAction.CASCADE` для полей, истории, элементов автоматизаций, сессий; `SET NULL` для `devices.room`, `RESTRICT` для `users.role`.
4. Уникальные constraints: `users.name`, `roles.role_name`, `privileges.privilege`, `sessions(access, refresh)`, `scripts.name`.
5. История пишется батчами (batch_size=100, flush каждую 1 сек, debounce 0.05 сек на поле) — компромисс между нагрузкой на БД и задержкой записи (`SmartHome/app/core/runtime/history/writer.py`).
6. Автоматизации и дашборды записываются **атомарно** (temp-файл + replace), YAML читается только `safe_load` — защита от повреждённых файлов и инъекций объектов.
7. Буфер истории не персистентен: flush выполняется раз в секунду только в процессе работы; метод `DeviceHistoryWriter.shutdown()` с финальной записью существует, но в `SmartHome/app/lifespan/shutdown.py` не вызывается — при остановке контейнера возможна потеря последних записей буфера.
