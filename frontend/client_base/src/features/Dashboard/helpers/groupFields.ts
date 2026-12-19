import {
    DeviceSchema,
    DeviceSerializeFieldSchema,
} from '@src/entites/devices';

export interface GroupDeviceField {
    device: DeviceSchema;
    field: DeviceSerializeFieldSchema;
    name: string;
}

export type GroupBoolStatus = "on" | "off" | "mixed" | "unknown";

/**
 * Возвращает поля с заданным именем типа (name_field_type)
 * для списка устройств. Аналог getFields со страницы комнаты.
 */
export function getGroupFields(
    devices: DeviceSchema[],
    fieldName: string,
): GroupDeviceField[] {
    return devices.flatMap(device =>
        (device.type_mask?.fields ?? []).flatMap(typeField => {
            if (typeField.name_field_type !== fieldName) {
                return [];
            }
            const field = device.fields?.find(
                item => item.id === typeField.id_field_device
            );
            return field ? [{ device, field, name: fieldName }] : [];
        })
    );
}

export function readGroupFieldValue(
    { device, field }: GroupDeviceField,
): string | undefined {
    return device.value?.[field.name] ?? field.value ?? undefined;
}

function booleanValue(
    { field }: GroupDeviceField,
    value: string | undefined,
): boolean | undefined {
    if (value === undefined) return undefined;
    if (field.high != null && value === field.high) return true;
    if (field.low != null && value === field.low) return false;
    if (value === "1" || value.toLowerCase() === "true") return true;
    if (value === "0" || value.toLowerCase() === "false") return false;
    return undefined;
}

/**
 * Агрегированное состояние группы бинарных полей:
 * все включены — on, все выключены — off, иначе mixed/unknown.
 */
export function getGroupBoolValues(
    fields: GroupDeviceField[],
): (boolean | undefined)[] {
    return fields.map(field =>
        booleanValue(field, readGroupFieldValue(field))
    );
}

export function getGroupBoolStatus(
    fields: GroupDeviceField[],
): { status: GroupBoolStatus; checked: boolean; nextValue: boolean } {
    const values = getGroupBoolValues(fields);
    const onCount = values.filter(value => value === true).length;
    const offCount = values.filter(value => false === value).length;

    const status: GroupBoolStatus =
        onCount > 0 && offCount > 0
            ? "mixed"
            : onCount > 0 && values.every(value => value === true)
                ? "on"
                : offCount > 0 && values.every(value => value === false)
                    ? "off"
                    : "unknown";

    return {
        status,
        checked: status === "on",
        nextValue: status !== "on",
    };
}

/**
 * Среднее значение числовых полей группы
 * (для температуры, положения штор и т.п.).
 */
export function getGroupNumberAverage(
    fields: GroupDeviceField[],
): number | undefined {
    const values = fields
        .map(field => readGroupFieldValue(field))
        .filter((value): value is string =>
            value !== undefined && value.trim() !== ""
        )
        .map(Number)
        .filter(Number.isFinite);

    return values.length
        ? values.reduce((sum, value) => sum + value, 0) / values.length
        : undefined;
}
