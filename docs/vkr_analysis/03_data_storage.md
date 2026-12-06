# 03. Проектирование хранилища данных SmartHome

> Материал для раздела 1.9 «Проектирование хранилища данных». Описаны реальные модели (ormar) и файловые хранилища; для каждого источника указан путь к коду.

## 1. Используемая СУБД

- **MariaDB** (образ `mariadb` в `docker-compose-traefik.yml`). Три независимые базы — по одной на сервис (подход database-per-service):
  - `SmartHome` (контейнер `sh_db`) — сервис устройств;
  - `SmartHomeAuth` (контейнер `sh_auth_db`) — сервис аутентификации;
  - `SmartHomePage` (контейнер `sh_page_db`) — сервис страниц/дашбордов.
- ORM — **ormar** поверх `databases` + SQLAlchemy, драйвер `mysql+pymysql` (`SmartHome/app/db/ormar/dbormar.py`, аналоги в остальных сервисах как `app/pkg/ormar/dbormar.py`).
- Миграции — **Alembic** (`SmartHome/alembic/`, `AuthService/SmartHomeAuth/alembic/`, `PagesServices/alembic/`).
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

### 2.6. (Историческая справка) Таблицы старых автоматизаций и `room_devices` — удалены из схемы

В актуальной схеме БД `SmartHome` отсутствуют:

- таблицы старой БД-модели автоматизаций (`automations`, `targetitems`, `conditionitems`, `actionitems`, `actionelseitems`) — модели, репозитории и API `/api-devices/automation` удалены из кода, а таблицы удаляются миграцией `SmartHome/alembic/versions/e4b7a2c91d05_drop_legacy_automation.py` (`op.drop_table` для всех пяти таблиц). Актуальная система автоматизаций (Automation v4) хранит сценарии в YAML-файлах (см. раздел 5) и не использует БД;
- ассоциативная таблица `room_devices` — удалена миграцией `eaf9aa979e7b_room.py`, связь «комната ↔ устройства» реализована полем `devices.room`.

Эти сущности в актуальные ER-модели не включаются.

### 2.7. Таблица `apscheduler_jobs`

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
(Историческая справка: промежуточная таблица `refreshs` создана миграцией `8c9c9e3190ca_auth_cods.py` и удалена миграцией `ac4afe9f307a_session_refrash.py`, заменена на `refreshdatas`; в актуальной схеме отсутствует.)

### 3.7. Таблица `usersettings` — пользовательские настройки

Модель `UserSetting` (`.../settings/models/settings.py`): `id` (PK), `user` (FK → `users.id`, CASCADE, unique), `data` (**JSON**, default `{}`). Единственное обнаруженное JSON-поле проекта; назначение — произвольные UI-настройки пользователя.

### 3.8. (Историческая справка) Таблица `sessionmoduleservices`

Создавалась миграцией `d15290b186fd_services.py` (временные токены модульных сервисов: `user`, `service`, `token`, `expires_at`, `host`) и удалена миграцией `c4f0950e2677_session.py` — вместо неё в таблицу `sessions` добавлено поле `type` (`TypeSession`). В актуальной схеме БД отсутствует; endpoint'ы `/module-service/temp-token` и `/module-service/check` работают через `sessions`.

## 4. БД `SmartHomePage` (page_service)

### 4.1. Таблица `userdashboard`

Модель `UserDashboard` (`PagesServices/app/internal/dashboard/models/dashboard.py`).

| Поле | Тип | PK | NULL | Назначение |
|---|---|---|---|---|
| `id` | INT | да (autoinc) | нет | id записи |
| `user_id` | VARCHAR(255), index | — | нет | владелец |
| `dashboard_id` | VARCHAR(255), index | — | нет | идентификатор дашборда |
| `title` | VARCHAR(255) | — | нет | заголовок |

Сами содержимые дашбордов хранятся в YAML (см. ниже). Таблица фиксирует выбор дашбордов, отображаемых на домашней панели конкретного пользователя (записи создаются/удаляются endpoint'ами `POST/DELETE /api-pages/dashboard/{dashboard_id}/activate`), — это выбор отображения, а не авторство дашборда.

## 5. Файловое хранилище (вне БД)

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
| Логи | `SmartHome/logs/`, `PagesServices/logs/` | текст | `app/pkg/logger` |

### Разграничение «описание / состояние / история / конфигурация»

| Категория | Где хранится |
|---|---|
| Описание устройства (структура, поля) | БД: `devices`, `devicefields` |
| Текущее состояние устройства | **только в памяти**: `DeviceStatusStore._states` (`SmartHome/app/core/state/device_store.py`); восстанавливается по событиям после рестарта, в БД не сохраняется |
| История изменения состояния | БД: `values` (писатель `DeviceHistoryWriter`) |
| Конфигурация устройства | БД (`devices.connection_config`) + файлы `Configurate/_devices_/` |
| Данные модулей/сервисов | память (`servicesDataPoll`, `SmartHome/app/core/state/ObservableDict.py`) + конфиги модулей |
| Сценарии автоматизации | YAML-файлы (Automation v4) |
| Дашборды | YAML + реестр в `userdashboard` |

## 6. Концептуальная модель данных (Mermaid)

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
    USER ||--o{ DASHBOARD : "персональные дашборды"
    MODULE }o--o{ DEVICE : "классы устройств"
```

## 7. Логическая модель базы данных (Mermaid)

Реальные таблицы и связи (объединённая схема всех трёх БД; в реальности таблицы изолированы по сервисам и межбазовых FK не существует):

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
```

Примечания к логической модели:

- Удалённые таблицы (`automations` и связанные, `room_devices`, `refreshs`, `sessionmoduleservices`) на схему не включены (см. разделы 2.6 и 3.8).
- Автоматизации v4, дашборды, текущее состояние устройств и данные сервисов модулей на ER-схему не включены: они хранятся в YAML/памяти и не являются таблицами БД.
- Межбазовых связей нет: например, `userdashboard.user_id` логически ссылается на `users.id` БД `SmartHomeAuth`, но FK отсутствует (связь поддерживается приложением).

## 8. Ограничения и особенности хранения

1. **Все значения полей устройств хранятся как строки** (`values.value` VARCHAR(500), `datatime` — строка ISO вместо DATETIME) — типизация выполняется на уровне приложения (`value_normalizer`, `SmartHome/app/core/entities/device/field/value_normalizer.py`).
2. Первичные ключи — строковые (`system_name`, `name`, `id`), что делает имена сущностей бизнес-значимыми и переиспользуемыми в API.
3. Каскадные удаления настроены через `ReferentialAction.CASCADE` для полей устройств, истории значений, сессий и связанных auth-сущностей; `SET NULL` для `devices.room`, `RESTRICT` для `users.role`.
4. Уникальные constraints: `users.name`, `roles.role_name`, `privileges.privilege`, `sessions(access, refresh)`.
5. История пишется батчами (batch_size=100, flush каждую 1 сек, debounce 0.05 сек на поле) — компромисс между нагрузкой на БД и задержкой записи (`SmartHome/app/core/runtime/history/writer.py`).
6. Автоматизации и дашборды записываются **атомарно** (temp-файл + replace), YAML читается только `safe_load` — защита от повреждённых файлов и инъекций объектов.
7. История пишется через буфер с периодическим flush (раз в секунду); корректное завершение сервисов обеспечивает сохранение накопленных данных истории.
