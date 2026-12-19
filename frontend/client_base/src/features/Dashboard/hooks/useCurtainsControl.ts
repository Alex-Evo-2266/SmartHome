
import { DeviceSchema } from '@src/entites/devices';
import { useCallback, useMemo } from 'react';


import { useDeviceData } from './useDeviceData';
import { useCurtainsDeviceData } from './useDeviceWidgetsData';
import { getFieldRange } from '../helpers/fieldRange';

function findEnumValue(values: string[], needle: string): string | undefined {
    const lower = needle.toLowerCase();
    return (
        values.find(item => item.toLowerCase() === lower) ??
        values.find(item => item.toLowerCase().includes(lower))
    );
}

/**
 * Общая логика управления шторами по самому устройству:
 * определяет доступные действия (открыть/закрыть/стоп,
 * регулировка положения) на основе реальных полей устройства.
 */
export const useCurtainsDeviceControl = (device: DeviceSchema | undefined | null) => {

    const data = useCurtainsDeviceData(device);

    const {
        stateField,
        stateEnumValues,
        updateState,
        positionField,
        updatePosition,
    } = data;

    const positionWritable =
        positionField !== null && !positionField.read_only;

    const positionRange = useMemo(
        () => getFieldRange(positionField),
        [positionField]
    );

    const enumOpen = useMemo(
        () => findEnumValue(stateEnumValues, "open"),
        [stateEnumValues]
    );
    const enumClose = useMemo(
        () => findEnumValue(stateEnumValues, "close"),
        [stateEnumValues]
    );
    const enumStop = useMemo(
        () => findEnumValue(stateEnumValues, "stop"),
        [stateEnumValues]
    );

    const stateWritable =
        stateField !== null && !stateField.read_only;

    const canOpenClose =
        positionWritable ||
        (stateWritable && !!enumOpen && !!enumClose);

    const canStop = stateWritable && !!enumStop;

    const onOpen = useCallback(() => {
        if (positionWritable) {
            updatePosition(positionRange.max);
        } else if (stateWritable && enumOpen) {
            updateState(enumOpen);
        }
    }, [positionWritable, stateWritable, enumOpen, positionRange, updatePosition, updateState]);

    const onClose = useCallback(() => {
        if (positionWritable) {
            updatePosition(positionRange.min);
        } else if (stateWritable && enumClose) {
            updateState(enumClose);
        }
    }, [positionWritable, stateWritable, enumClose, positionRange, updatePosition, updateState]);

    const onStop = useCallback(() => {
        if (stateWritable && enumStop) {
            updateState(enumStop);
        }
    }, [stateWritable, enumStop, updateState]);

    return {
        ...data,
        positionWritable,
        positionRange,
        canOpenClose,
        canStop,
        onOpen,
        onClose,
        onStop,
    };
};

/**
 * Логика управления шторами по binding-узлу устройства
 * (для виджетов отдельных устройств).
 */
export const useCurtainsControl = (node?: unknown) => {

    const { device } = useDeviceData(node);

    return useCurtainsDeviceControl(device);
};
