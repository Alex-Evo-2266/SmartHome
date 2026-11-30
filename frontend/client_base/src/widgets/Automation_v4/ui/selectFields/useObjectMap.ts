import { TypeDeviceField } from "@src/entites/devices"
import { useRoom } from "@src/features/Room"
import { useAppSelector } from "@src/shared/lib/hooks/redux"
import { useMemo } from "react"

import { mapDeviceFieldValueType } from "./mapDeviceFieldValueType"
import {
    ObjectMap,
    ObjectNode,
    UseObjectMapProps
} from "../../../../shared/lib/object-map/types"
import { splitEnum } from "@src/shared/lib/helpers/enumStrimg"


/**
 * Создание узла поля устройства.
 */
const createFieldNode = (
    type: TypeDeviceField,
    readonly: boolean,
    enum_vals?: string
): ObjectNode => {
    const vals = enum_vals ? splitEnum(enum_vals) : undefined
    return {
        meta: {
            kind: "field",
            type,
            valueType: mapDeviceFieldValueType(type),
            readonly,
            enum_vals: vals
        }
    }
}

const SYSTEM_FIELDS: Record<string, ObjectNode> = {
    time: { meta: { kind: "field", valueType: "time" } },
    hour_minute: { meta: { kind: "field", valueType: "time" } },
    date: { meta: { kind: "field", valueType: "string" } },
    weekday: { meta: { kind: "field", valueType: "number" } },
    timestamp: { meta: { kind: "field", valueType: "number" } },
    utc_offset: { meta: { kind: "field", valueType: "number" } }
}

/**
 * Создание узла устройства.
 *
 * Ключ узла — system_name (внутренний идентификатор,
 * используется в путях), label — обычное название
 * устройства name для отображения пользователю.
 */
const createDeviceNode = (
    fields: Record<string, ObjectNode>,
    label?: string
): ObjectNode => ({
    ...(label ? { label } : {}),
    meta: {
        kind: "object"
    },
    children: fields
})

/**
 * Создание узла комнаты.
 */
const createRoomNode = (
    devices: Record<string, ObjectNode>
): ObjectNode => ({
    meta: {
        kind: "object"
    },
    children: devices
})

export const useObjectMap = ({
    variables = {},
    system = {}
}: UseObjectMapProps = {}): ObjectMap => {

    const { devicesData } = useAppSelector(
        state => state.devices
    )

    const { rooms } = useRoom()

    /**
     * Устройства:
     *
     * device
     * └── lamp_1
     *     ├── state
     *     └── brightness
     */
    const deviceMap = useMemo<ObjectMap>(() => {

        const devices: Record<string, ObjectNode> = {}

        /**
         * Считаем дубликаты отображаемых названий,
         * чтобы устройства с одинаковым name
         * различались по system_name.
         */
        const nameCount = new Map<string, number>()

        devicesData.forEach(device => {
            const displayName = device.name || device.system_name
            nameCount.set(
                displayName,
                (nameCount.get(displayName) ?? 0) + 1
            )
        })

        devicesData.forEach(device => {

            const fields: Record<string, ObjectNode> = {}

            device.fields?.forEach(field => {
                fields[field.name] = createFieldNode(
                    field.type,
                    field.read_only,
                    field.enum_values ?? undefined
                )
            })

            const displayName = device.name || device.system_name

            const label =
                (nameCount.get(displayName) ?? 0) > 1
                    ? `${displayName} (${device.system_name})`
                    : displayName

            devices[device.system_name] = createDeviceNode(
                fields,
                label
            )
        })

        return {
            device: {
                meta: {
                    kind: "namespace"
                },
                children: devices
            }
        }

    }, [devicesData])

    /**
     * Комнаты:
     *
     * room
     * └── kitchen
     *     └── lamp_1
     *         └── state
     */
    const roomMap = useMemo<ObjectMap>(() => {

        const result: Record<string, ObjectNode> = {}

        rooms.forEach(room => {

            const devices: Record<string, ObjectNode> = {}

            for (const deviceName in room.device_room) {

                const roomDevice = room.device_room[deviceName]

                const fields: Record<string, ObjectNode> = {}

                for (const fieldName in roomDevice.fields) {

                    const field = roomDevice.fields[fieldName]

                    fields[fieldName] = createFieldNode(
                        field.field_type,
                        field.readonly
                    )
                }

                devices[deviceName] = createDeviceNode(fields)
            }

            result[room.name_room] = createRoomNode(devices)
        })

        return {
            room: {
                meta: {
                    kind: "namespace"
                },
                children: result
            }
        }

    }, [rooms])

    /**
     * Итоговое дерево объектов.
     */
    return useMemo<ObjectMap>(() => {

        return {
            ...deviceMap,
            ...roomMap,

            variable: {
                meta: {
                    kind: "namespace"
                },
                children: variables
            },

            system: {
                meta: {
                    kind: "namespace"
                },
                children: {
                    ...SYSTEM_FIELDS,
                    ...system
                }
            }
        }

    }, [
        deviceMap,
        roomMap,
        variables,
        system
    ])
}