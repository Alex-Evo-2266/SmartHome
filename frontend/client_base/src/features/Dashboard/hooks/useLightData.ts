// widgets/light/useLightData.ts
import {
    DeviceSchema,
    useGetBinaryField,
    useGetNumberField,
} from '@src/entites/devices';
import { getDeviceInStore } from '@src/entites/devices/helpers/getDeviceInStore';
import { dashpoardDataNodeParse } from '@src/shared/lib/helpers/dashboardDataNodeParse';
import { useAppSelector } from '@src/shared/lib/hooks/redux';
import {
    DataNode,
} from 'alex-evo-web-constructor';
import { useMemo } from 'react';

import { getFieldRange } from '../helpers/fieldRange';

/**
 * Данные устройства типа LIGHT / LIGHT_DECO по самому устройству.
 * Используется и виджетом света, и строками списка
 * в комнатных виджетах освещения.
 */
export const useLightDeviceData = (device: DeviceSchema | undefined | null) => {

    const {
        fieldValue: powerValue,
        updateFieldState: updateFieldPower,
        field: powerField,
    } = useGetBinaryField(
        device ?? null,
        "power"
    );

    const {
        fieldValue: brightnessValue,
        updateFieldState: updateBrightness,
        field: brightnessField,
    } = useGetNumberField(
        device ?? null,
        "brightness"
    );

    const {
        fieldValue: satValue,
        updateFieldState: updateSat,
        field: satField,
    } = useGetNumberField(
        device ?? null,
        "sat"
    );

       const {
        fieldValue: colorValue,
        updateFieldState: updateColor,
        field: colorField,
    } = useGetNumberField(
        device ?? null,
        "color"
    );

    const {
        fieldValue: temperatureValue,
        updateFieldState: updateTemperature,
        field: temperatureField,
    } = useGetNumberField(
        device ?? null,
        "temp"
    );

    const temperatureDefault = useMemo(() => {
        const { min, max } = getFieldRange(temperatureField);
        return Math.round((min + max) / 2);
    }, [temperatureField]);

    return {
        device: device ?? undefined,

        powerValue: !!powerValue,
        updateFieldPower,

        brightnessValue:
            typeof brightnessValue === "number"
                ? brightnessValue
                : 100,

        updateBrightness,

        colorValue:
            typeof colorValue === "number"
                ? colorValue
                : 30,

        updateColor,

        satValue:
            typeof satValue === "number"
                ? satValue
                : 30,

        updateSat,

        temperatureValue:
            typeof temperatureValue === "number"
                ? temperatureValue
                : temperatureDefault,

        updateTemperature,

        powerField,
        brightnessField,
        colorField,
        satField,
        temperatureField,

        hasBrightness: brightnessField !== null,
        hasColor: colorField !== null && satField !== null,
        hasTemperature: temperatureField !== null,
    };
};

export const useLightData = (node?: unknown) => {

    let key: DataNode | undefined;

    if (
        typeof node === 'object' &&
        node !== null &&
        'binding' in node
    ) {
        key = node.binding as DataNode;
    }

    const data = dashpoardDataNodeParse(key);

    const { devicesData } = useAppSelector(
        state => state.devices
    );

    const deviceId = data && data.length >= 2
        ? data[1]
        : undefined;

    const device = useMemo(
        () => getDeviceInStore(devicesData, deviceId),
        [devicesData, deviceId]
    );

    return useLightDeviceData(device);
};
