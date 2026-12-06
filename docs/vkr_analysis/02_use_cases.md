# 02. Диаграмма вариантов использования SmartHome

> Материал для раздела 1.7 «Диаграмма вариантов использования». Все варианты использования подтверждены кодом актуальной версии проекта; удалённые подсистемы упоминаются только в исторических примечаниях.

## 1. Акторы

| Актор | Тип | Описание | Подтверждение |
|---|---|---|---|
| Пользователь | человек | Работает с системой через SPA-frontend после аутентификации; обладает набором привилегий, выданных через роль. Базовая привилегия `base` — доступ к просмотру | `AuthService/SmartHomeAuth/app/internal/user/models/user.py`; frontend `frontend/client_base/src/app/routs.tsx` |
| Администратор | человек | Пользователь с ролью `admin` (`BASE_ROLE.ADMIN`). Обладает всеми возможностями обычного пользователя и дополнительно управляет пользователями, ролями, привилегиями и глобальными дашбордами; docker-модулями в целевой модели управляет только администратор | `AuthService/SmartHomeAuth/app/configuration/settings.py` (`BASE_ROLE`), `.../role/routes/role.py` |
| Физическое устройство | внешний актор | Устройство умного дома (MQTT-совместимое, Zigbee через zigbee2mqtt, Yeelight): публикует телеметрию и принимает команды | `modules_core/mqtt_core_module/`, `modules_core/zigbee2mqtt_core_module/`, `modules_core/yeelight_core_module/` |
| Docker-модуль | внешний актор / вторичный | Next.js-приложение в отдельном контейнере, встраивается в UI как iframe, обменивается данными через RabbitMQ и собственные API | `modules/mqtt_page/`, `modules/smarthome_zigbee_containers/`, `ModuleManeger/server/app/internal/module/` |
| Внешний сервис-источник команд | внешний актор | Сервис, публикующий команды в очередь RabbitMQ `deviceSetValue` и данные в `deviceServerReturnData` | `SmartHome/app/lifespan/listener.py` |

Дополнительно в системе есть инфраструктурные участники (Traefik, RabbitMQ, MQTT-брокер), которые не являются акторами в смысле Use Case, а реализуют механизмы взаимодействия.

## 2. Привилегии и доступ (предварительные условия)

Проверка доступа к API выполняется на два уровня:

1. Traefik forwardauth → `auth_service` (`/api-auth/oauth/check`) — проверка токена/сессии;
2. Backend проверяет привилегию из заголовка `x-user-privilege` через `auth_privilege_dep(...)` (`shared_lib/auth_dep_lib/auth_dep_lib/depends/auth.py`).

Состав привилегий:

- сервисные: `device`, `room`, `automation`, `modules_manager`, `page` — задаются переменной окружения `AUTH_PIVILEGES` (`.env`);
- системные: `base`, `admin`, `user.add`, `user.edit`, `user.editrole`, `user.delete`, `role.edit`, `client.edit` — создаются при инициализации (`AuthService/SmartHomeAuth/app/configuration/initialization/privilege.py`).

## 3. Варианты использования

### 3.1. Аутентификация и управление доступом

#### UC-01. Вход в систему (OAuth2)

- Актор: Пользователь.
- Цель: получить доступ к системе.
- Предусловие: пользователь зарегистрирован; зарегистрирован OAuth-клиент (таблица `clients`).
- Основной сценарий: frontend перенаправляет на `/api-auth/oauth/authorize` (PKCE, `code_challenge`) → страница входа `client_auth` (`/auth-service`) → ввод логина/пароля (`POST /api-auth/sso/login` либо oauth login) → код авторизации (модель `AuthorizenCode`) → обмен кода на токены `POST /api-auth/oauth/token` → возврат на `/callback` frontend.
- Альтернативные: неверные данные → отказ; обновление токенов `POST /api-auth/oauth/refresh`.
- Подтверждение: `AuthService/SmartHomeAuth/app/internal/auth/routes/oauth/oauth.py`, `.../oauth/login.py`, `.../sso.py`; frontend `CallbackPage` из `alex-evo-sh-auth` (`frontend/client_base/src/app/routs.tsx`).

#### UC-02. Выход из системы

- Актор: Пользователь. Цель: завершить сессию.
- Сценарий: `GET /api-auth/sso/logout` (или oauth logout) → удаление/деактивация сессии (`Session`).
- Подтверждение: `AuthService/SmartHomeAuth/app/internal/auth/routes/sso.py`, модель `Session` (`.../auth/models/auth.py`).

#### UC-03. Просмотр собственных данных и смена пароля

- Актор: Пользователь.
- API: `GET /api-auth/users` (свои данные), `GET /api-auth/oauth/me`, `PATCH /api-auth/users/password`, `GET /api-auth/sessions` (список сессий).
- Подтверждение: `AuthService/SmartHomeAuth/app/internal/user/routes/user.py`, `.../auth/routes/session.py`.

#### UC-04. Управление пользователями

- Актор: Администратор.
- Цель: создание, редактирование, удаление пользователей, назначение ролей.
- API: `POST /api-auth/users`, `GET /api-auth/users/all(+ /page)`, `GET/PUT/DELETE /api-auth/users/{id}`, `PATCH /api-auth/users/role` — все под `user_preveleg_oauth_dep(BASE_ROLE.ADMIN)`.
- Подтверждение: `AuthService/SmartHomeAuth/app/internal/user/routes/user.py`.

#### UC-05. Управление ролями и привилегиями

- Актор: Администратор.
- API: `POST/GET(all)/DELETE /api-auth/roles`, `PUT /api-auth/roles/privilege`; `POST/GET/DELETE /api-auth/privileges`.
- Подтверждение: `AuthService/SmartHomeAuth/app/internal/role/routes/role.py`, `.../privilege.py`; модели `Role`, `Privilege` (M2M).

### 3.2. Устройства

#### UC-06. Просмотр списка устройств и их состояния

- Актор: Пользователь (привилегия `device`).
- Предусловие: аутентификация.
- Сценарий: `GET /api-devices/devices` → срез из in-memory `DeviceStatusStore`; далее состояние обновляется по WebSocket `/ws/base` (сообщения `device-send`, `device-send-patch`).
- Подтверждение: `SmartHome/app/api/device/device.py` (`get_all_dev`), `SmartHome/app/pkg/websoket/manager.py`; frontend страница `DevicePage`.

#### UC-07. Добавление устройства

- Актор: Пользователь (`device`).
- Сценарий: получение опций классов устройств `GET /api-devices/devices/options` → заполнение формы → `POST /api-devices/devices` (схема `AddDeviceSchema`) → создание записей `Device` + `DeviceField` в БД.
- Подтверждение: `SmartHome/app/api/device/device.py`, `SmartHome/app/db/repositories/device/create.py`, `SmartHome/app/core/services/device/helpers/get_option_device.py`; frontend widget `AddDevice`.

#### UC-08. Настройка (редактирование) устройства

- Актор: Пользователь (`device`).
- API: `PUT /api-devices/devices/{system_name}` (`EditDeviceSchema`), `GET /api-devices/devices/{system_name}/row` (сырые данные для формы).
- Подтверждение: `SmartHome/app/api/device/device.py`, `SmartHome/app/db/repositories/device/update.py`; frontend widget `EditDevice`.

#### UC-09. Удаление устройства

- Актор: Пользователь (`device`). API: `DELETE /api-devices/devices/{system_name}` → `delete_device`.
- Подтверждение: `SmartHome/app/api/device/device.py`, `SmartHome/app/db/repositories/device/delete.py`.

#### UC-10. Управление состоянием устройства

- Актор: Пользователь (`device`).
- Сценарий: `GET /api-devices/devices/{system_name}/values/{field_id}/set/{value}` или `PATCH /api-devices/devices/{system_name}/values` (несколько полей) → `set_status` → экземпляр устройства (`connect_store`) → транспорт модуля (MQTT publish и т.п.).
- Альтернатива: внешний сервис отправляет команду в очередь `deviceSetValue` → `device_listener` → очередь задач.
- Подтверждение: `SmartHome/app/api/device/device.py`, `SmartHome/app/core/services/device/set_status.py`, `SmartHome/app/core/runtime/device/listener.py`.

#### UC-11. Управление статусом подключения устройства (link/unlink)

- Актор: Пользователь (`device`). API: `PATCH /api-devices/devices/{system_name}/polling` (`StatusForm`) → поле `status` (`DeviceStatusField`).
- Подтверждение: `SmartHome/app/api/device/device.py`, `SmartHome/app/db/repositories/device/update.py` (`edit_status_device`).

#### UC-12. Просмотр истории значений устройства

- Актор: Пользователь (`device`).
- API: `GET /api-devices/stories/field/{field_id}?time_start=...`, `GET /api-devices/stories/device/{system_name}?time_start=...`.
- История пишется автоматически: `DeviceHistoryWriter` подписан на патчи состояния и батчами вставляет строки `Value` в БД.
- Подтверждение: `SmartHome/app/api/device/history.py`, `SmartHome/app/db/repositories/device/value.py`, `SmartHome/app/core/runtime/history/writer.py`; frontend `DeviceDetail` (графики chart.js).

#### UC-13. Управление типами устройств

- Актор: Пользователь (`device`).
- API: `POST /api-devices/device-types` (create/update), `GET /all`, `GET /{id}`, `DELETE /{id}`, назначение основного типа (`set_main`).
- Подтверждение: `SmartHome/app/api/device/device_type.py`, `SmartHome/app/db/repositories/device/*_type.py`, модели `TypeDevice`, `FieldTypeDevice`.

### 3.3. Комнаты

#### UC-14. Просмотр комнат

- Актор: Пользователь (привилегия `room`).
- API: `GET /api-devices/rooms`, `GET /api-devices/rooms/{name}`.
- Подтверждение: `SmartHome/app/api/room/room.py`, `SmartHome/app/db/repositories/room/get_room.py`; frontend страницы `RoomsPage`, `RoomControlPage`.

#### UC-15. Создание, редактирование и удаление комнат

- Актор: Пользователь (`room`).
- API: `POST /api-devices/rooms`, `PUT /api-devices/rooms/{name}`, `DELETE /api-devices/rooms/{name}`, `PATCH /api-devices/rooms/{name}/devices` (порядок/состав устройств), `POST /api-devices/rooms/link_device` (привязка устройства).
- Подтверждение: `SmartHome/app/api/room/room.py`, `SmartHome/app/db/repositories/room/`.

#### UC-16. Групповое управление устройствами через комнату

- Актор: Пользователь (`room`).
- Сценарий: `PATCH /api-devices/rooms/set/value` (`RoomDevicesSet`: комната + тип устройства + поле + значение) → `set_value_room` применяет значение ко всем устройствам указанного типа в комнате.
- Подтверждение: `SmartHome/app/api/room/room.py`, `SmartHome/app/core/entities/room/set_value_room.py`, `SmartHome/app/core/state/room_store.py`.

### 3.4. Автоматизации

#### UC-17. Просмотр списка автоматизаций

- Актор: Пользователь (привилегия `automation`).
- API: `GET /api-devices/automation-v4` — список из `AutomationManager_V4` (YAML-хранилище).
- Подтверждение: `SmartHome/app/api/automation/automation_v4.py`, `SmartHome/app/db/repositories/automation_v4/automation_io.py`; frontend страница `AutomationPage`.

#### UC-18. Создание и редактирование автоматизации

- Актор: Пользователь (привилегия `automation`).
- Предусловия: id должен быть допустимым именем YAML-файла (`_ensure_safe_id`); граф зависимостей между сценариями проверяется (`validate_automation_dependencies` — защита от циклических вызовов).
- Сценарий: `POST /api-devices/automation-v4` (создание, HTTP 201; конфликт → 409) или `PUT /api-devices/automation-v4/{id}` (обновление) → атомарная запись YAML-файла → регистрация в `AutomationManager_V4`.
- Вспомогательные endpoint'ы конструктора: `GET /api-devices/automation-v4/action_commands` (доступные команды), `GET /expression-capabilities` (возможности движка выражений), `GET /{id}/call-targets` (допустимые цели вызова сценариев).
- Подтверждение: `SmartHome/app/api/automation/automation_v4.py`, `SmartHome/app/schemas/automation/automation_v4.py`, `SmartHome/app/core/entities/automation/`; frontend `AutomationEditorPage`.

#### UC-19. Удаление автоматизации

- Актор: Пользователь (привилегия `automation`). API: `DELETE /api-devices/automation-v4/{id}` (HTTP 204).
- Альтернативный сценарий: если сценарий вызывается из других сценариев → HTTP 409 с перечнем вызывающих (`callers`).
- Подтверждение: `SmartHome/app/api/automation/automation_v4.py`.

#### UC-20. Включение/отключение и ручной запуск автоматизации

- Актор: Пользователь (привилегия `automation`).
- API: `PATCH /api-devices/automation-v4/{id}/enable` (`EnableSchema`), `POST /api-devices/automation-v4/{id}/run` → `run_adapter`.
- Альтернатива: запуск отключённой автоматизации → HTTP 409.
- Автоматический запуск: триггеры устройства/комнаты (подписки на патчи состояния) и временные триггеры (APScheduler, задача каждую минуту).
- Подтверждение: `SmartHome/app/api/automation/automation_v4.py`, `SmartHome/app/lifespan/automation_v4.py`, `SmartHome/app/core/entities/automation/automation_v4.py`.

> Примечание: единственная действующая подсистема автоматизаций — Automation v4. Ранее существовавшие старая БД-модель автоматизаций (API `/api-devices/automation`) и отдельный сервис узловых скриптов (`ScriptServices`, API `/api-scripts`, БД `SmartHomeScript`) **удалены из проекта** (см. миграцию `SmartHome/alembic/versions/e4b7a2c91d05_drop_legacy_automation.py`) и в варианты использования не входят. Шаг `script` внутри сценария Automation v4 — это вызов другого сценария того же движка, а не отдельная подсистема.

### 3.5. Дашборды и страницы модулей

#### UC-21. Просмотр дашбордов

- Актор: Пользователь (привилегия `base`).
- API: `GET /api-pages/dashboard` — все доступные пользователю дашборды: глобальные и персональные, при совпадении id персональный перекрывает глобальный (`DashboardStorage.list_for_user`); `GET /api-pages/dashboard/active` — дашборды, выбранные пользователем для домашней панели (таблица `userdashboard`); `GET /api-pages/dashboard/{id}` — конкретный дашборд.
- Важно: глобальные дашборды доступны пользователю для выбора, но на домашней панели автоматически не отображаются — пользователь сам выбирает отображаемые дашборды (см. UC-22).
- Подтверждение: `PagesServices/app/internal/dashboard/routes/dashboard.py`, `.../storage/dashboard_storage.py`; frontend `DashboardsPage`, `PreviewDashboardPage`.

#### UC-22. Создание, редактирование дашборда и выбор для домашней панели (web-конструктор)

- Актор: Пользователь с привилегией `page`.
- API: `POST/PUT/DELETE /api-pages/dashboard/{id}` — персональные дашборды; `POST /api-pages/dashboard/{dashboard_id}/activate` и `DELETE /api-pages/dashboard/{dashboard_id}/activate` — добавление/удаление дашборда на домашней панели (запись в таблице `userdashboard`: связь «пользователь ↔ выбранный дашборд», не авторство).
- Администратор (привилегия `admin`) — управление глобальными дашбордами: `POST/PUT/DELETE /api-pages/dashboard/global...`.
- Подтверждение: `PagesServices/app/internal/dashboard/routes/dashboard.py`, `PagesServices/app/internal/dashboard/models/dashboard.py` (`UserDashboard`); конструктор `alex-evo-web-constructor` на frontend.

#### UC-23. Просмотр страниц модулей и навигации

- Актор: Пользователь.
- API: `GET /api-pages/pages/all`, `GET /api-pages/pages/navigations`, `GET /api-pages/pages/{module}/{page}` — сервис собирает данные страниц/меню от модулей (`PagesServices/app/internal/pages/logic/`).
- Встроенные iframe-модули открываются по маршруту `/module_pages/:moduleName/:pageName` (frontend `ModulesPage`) и проксируются Traefik на `/modules/<name>` с middleware `moduleauth`.
- Подтверждение: `PagesServices/app/internal/pages/routes/pages.py`, `frontend/client_base/src/app/routs.tsx`, labels в `modules/*/module-config.yml`.

### 3.6. Управление модулями

> В целевой модели docker-модули доступны только администратору. Фактическая защита endpoint'ов `modules_manager` сейчас обеспечивается middleware Traefik `auth_oauth` (проверка аутентификации); внутри роутеров дополнительная проверка привилегий не обнаружена (см. `05_sources_and_gaps.md`).

#### UC-24. Просмотр модулей (docker и core) и контейнеров

- Актор: Администратор.
- API: `GET /api-modules-manager/modules/all`, `GET /modules/data/{name_module}`, `GET /modules-core/all`, `GET /modules-core/data/{name_module}`, `GET /core/all`, `GET /core/restart/{id}`, `GET /modules/status`.
- Подтверждение: `ModuleManeger/server/app/internal/module/routes/`; frontend страницы `ManagerPage` (`DockerModuleList`, `CoreModuleList`, `CoreList`).

#### UC-25. Установка, запуск, остановка, сборка и обновление docker-модуля

- Актор: Администратор.
- Сценарий: `GET /api-modules-manager/modules/install` (установка из источника), `GET /modules/run?name=...`, `GET /modules/stop?name=...`, `GET /modules/build?name=...`, `GET /modules/update?name=...`, `DELETE /modules/{name}`, `GET /modules/generete` (генерация docker-compose из `module-config.yml`).
- Реализация: вызовы `docker compose` через Docker socket; реестр активных модулей в `Configurate/_managers_` (`active_modules.py`).
- Также доступны shell-скрипты: `scripts/start_module.sh`, `scripts/stop_module.sh`.
- Подтверждение: `ModuleManeger/server/app/internal/module/routes/modules.py`, `.../run_module.py`, `.../install_module_core.py`.

### 3.7. Настройки системы

#### UC-26. Просмотр и изменение конфигурации сервисов

- Актор: Пользователь (для device-сервиса — привилегия `device`).
- Реализация: конфиг-роутер генерируется библиотекой `config_lib` (`SmartHome/app/pkg/config/router.py`, тег `device-config`, префикс `/api-devices`); значения хранятся в `service_config.yml`; изменение триггерит колбэки (например, рестарт MQTT-клиента при смене параметров подключения, `modules_core/mqtt_core_module/__init__.py`).
- Подтверждение: `SmartHome/app/pkg/config/core.py`, frontend `SettingsPage` + widget `ServerConfig`.

### 3.8. Актор «Физическое устройство»

#### UC-27. Передача телеметрии в систему

- Актор: Физическое устройство.
- Сценарий: публикация в MQTT-топик → `MqttService.on_message` → колбэк `device_set_value` → `FieldBase.set` → патч в `DeviceStatusStore` → рассылка (WebSocket/RabbitMQ/история/автоматизации).
- Для Zigbee-устройств поток идёт через zigbee2mqtt → `ZigbeeService`.
- Подтверждение: `modules_core/mqtt_core_module/services/MqttService.py`, `modules_core/mqtt_core_module/device_field_set.py`.

#### UC-28. Приём команд от системы

- Актор: Физическое устройство.
- Сценарий: команда пользователя/автоматизации → `BaseDevice.set_value` → публикация в MQTT-топик устройства (для MQTT-устройств).
- Подтверждение: `SmartHome/app/core/entities/device/baseDevice.py`, `modules_core/mqtt_core_module/devices/MQTTDevice.py`.

## 4. Схема вариантов использования (Mermaid)

> Mermaid не имеет нативной Use Case Diagram; схема построена как flowchart: акторы — слева, варианты использования — овальные стилизованные узлы, связи показывают участие акторов. Отношения include показаны отдельными связями с подписью.

``` mermaid
flowchart LR
    U["Пользователь"]
    A["Администратор (наследует возможности пользователя)"]
    D["Физическое устройство"]
    M["Docker-модуль"]

    subgraph Auth["Аутентификация и доступ"]
        UC01(["UC-01 Вход в систему (OAuth2)"])
        UC02(["UC-02 Выход из системы"])
        UC03(["UC-03 Профиль и смена пароля"])
        UC04(["UC-04 Управление пользователями"])
        UC05(["UC-05 Управление ролями и привилегиями"])
    end

    subgraph Dev["Устройства"]
        UC06(["UC-06 Просмотр устройств и состояния"])
        UC07(["UC-07 Добавление устройства"])
        UC08(["UC-08 Настройка устройства"])
        UC09(["UC-09 Удаление устройства"])
        UC10(["UC-10 Управление состоянием устройства"])
        UC11(["UC-11 Статус подключения устройства"])
        UC12(["UC-12 История значений"])
        UC13(["UC-13 Типы устройств"])
    end

    subgraph Room["Комнаты"]
        UC14(["UC-14 Просмотр комнат"])
        UC15(["UC-15 Управление комнатами"])
        UC16(["UC-16 Групповое управление в комнате"])
    end

    subgraph Auto["Автоматизации (Automation v4)"]
        UC17(["UC-17 Просмотр автоматизаций"])
        UC18(["UC-18 Создание и редактирование"])
        UC19(["UC-19 Удаление"])
        UC20(["UC-20 Включение и запуск"])
    end

    subgraph Pages["Дашборды и страницы"]
        UC21(["UC-21 Просмотр дашбордов"])
        UC22(["UC-22 Редактирование и выбор дашбордов"])
        UC23(["UC-23 Страницы модулей и навигация"])
    end

    subgraph Mods["Модули и настройки"]
        UC24(["UC-24 Просмотр модулей"])
        UC25(["UC-25 Запуск/остановка модулей"])
        UC26(["UC-26 Настройки сервисов"])
    end

    subgraph Ext["Внешние взаимодействия"]
        UC27(["UC-27 Передача телеметрии (MQTT)"])
        UC28(["UC-28 Приём команд (MQTT)"])
    end

    U --> UC01 & UC02 & UC03
    U --> UC06 & UC07 & UC08 & UC09 & UC10 & UC11 & UC12 & UC13
    U --> UC14 & UC15 & UC16
    U --> UC17 & UC18 & UC19 & UC20
    U --> UC21 & UC22 & UC23
    U --> UC26
    A --> UC04 & UC05
    A --> UC22
    A --> UC24 & UC25
    D --> UC27
    D --> UC28
    M --> UC23

    UC06 -. include .-> UC01
    UC10 -. include .-> UC06
    UC18 -. include .-> UC10
    UC16 -. include .-> UC10
    UC25 -. include .-> UC24
```

Пояснения к схеме:

- Все операции с API требуют аутентификации (UC-01); чтобы не перегружать схему, `include` показан только для части связей — по умолчанию он подразумевается для всех UC-04…UC-26.
- Администратор наследует все варианты использования пользователя; на схеме показаны только его дополнительные UC (управление пользователями/ролями, глобальные дашборды, управление модулями).
- UC-10 включён в UC-16 (комната применяет команду к устройствам) и используется автоматизациями (UC-18) — связи показаны пунктиром.

## 5. Статус реализации направлений

| Направление | Статус | Комментарий |
|---|---|---|
| Авторизация и управление доступом | реализовано | OAuth2+PKCE, SSO, роли, привилегии, forwardauth |
| Просмотр устройств | реализовано | REST + WebSocket обновления |
| Добавление/удаление устройств | реализовано | `SmartHome/app/api/device/device.py` |
| Настройка устройств | реализовано | редактирование, типы, статус подключения |
| Управление состоянием устройств | реализовано | REST, очередь RabbitMQ, автоматизации |
| Просмотр комнат / управление через комнаты | реализовано | `SmartHome/app/api/room/room.py` |
| Создание и редактирование автоматизаций | реализовано | Automation v4: YAML-движок (`/api-devices/automation-v4`); старая БД-версия и сервис скриптов удалены из проекта |
| Запуск и остановка автоматизаций | реализовано | enable-флаг, ручной `run`, триггеры |
| Управление модулями | реализовано | docker-модули через modules_manager; core-модули загружаются при старте device_service |
| Просмотр истории состояний | реализовано | таблица `values`, API `/api-devices/stories` |
| Управление настройками системы | реализовано | config_lib + `service_config.yml`, UI SettingsPage |
| Email-уведомления | частично реализовано | сервис и очередь есть; точки, генерирующие письма в текущем коде, не локализованы (см. 05_sources_and_gaps.md) |
