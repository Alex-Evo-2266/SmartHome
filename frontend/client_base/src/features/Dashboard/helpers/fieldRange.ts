import { DeviceSerializeFieldSchema } from "@src/entites/devices";

function parseLimit(value: string | null | undefined, fallback: number): number {
    const parsed = Number(value);
    return Number.isFinite(parsed) && value !== null && value !== undefined && value !== ""
        ? parsed
        : fallback;
}

/**
 * Границы числового поля устройства (low/high из схемы поля).
 * Если границы не заданы или некорректны — возвращаются fallback-значения.
 */
export function getFieldRange(
    field: DeviceSerializeFieldSchema | null | undefined,
    fallbackMin = 0,
    fallbackMax = 100,
): { min: number; max: number } {
    const min = parseLimit(field?.low, fallbackMin);
    const max = parseLimit(field?.high, fallbackMax);

    if (min >= max) {
        return { min: fallbackMin, max: fallbackMax };
    }

    return { min, max };
}
