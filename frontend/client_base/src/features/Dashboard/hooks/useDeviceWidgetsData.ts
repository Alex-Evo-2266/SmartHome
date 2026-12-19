import {
    DeviceSchema,
    useGetBinaryField,
    useGetEnumField,
    useGetNumberField,
} from '@src/entites/devices';

import { useDeviceData } from './useDeviceData';

const EMPTY = () => {};

/**
 * Данные переключателя (SWITCH): state1..state3.
 */
export const useSwitchData = (node?: unknown) => {

    const { device } = useDeviceData(node);

    const state1 = useGetBinaryField(device ?? null, "state1");
    const state2 = useGetBinaryField(device ?? null, "state2");
    const state3 = useGetBinaryField(device ?? null, "state3");

    return {
        device,

        state1Value: !!state1.fieldValue,
        state1Field: state1.field,
        updateState1: state1.updateFieldState,

        state2Value: !!state2.fieldValue,
        state2Field: state2.field,
        updateState2: state2.field
            ? state2.updateFieldState
            : EMPTY,

        state3Value: !!state3.fieldValue,
        state3Field: state3.field,
        updateState3: state3.field
            ? state3.updateFieldState
            : EMPTY,
    };
};

/**
 * Данные климатического устройства (CLIMATE) по самому устройству:
 * temp, heat, cool, battery (readOnly).
 */
export const useClimateDeviceData = (device: DeviceSchema | undefined | null) => {

    const temp = useGetNumberField(device ?? null, "temp");
    const heat = useGetBinaryField(device ?? null, "heat");
    const cool = useGetBinaryField(device ?? null, "cool");
    const battery = useGetNumberField(device ?? null, "battery");

    return {
        device: device ?? undefined,

        tempValue:
            typeof temp.fieldValue === "number"
                ? temp.fieldValue
                : null,
        tempField: temp.field,

        heatValue: !!heat.fieldValue,
        heatField: heat.field,
        updateHeat: heat.updateFieldState,

        coolValue: !!cool.fieldValue,
        coolField: cool.field,
        updateCool: cool.updateFieldState,

        batteryValue:
            typeof battery.fieldValue === "number"
                ? battery.fieldValue
                : null,
    };
};

/**
 * Данные климатического устройства (CLIMATE):
 * temp, heat, cool, battery (readOnly).
 */
export const useClimateData = (node?: unknown) => {

    const { device } = useDeviceData(node);

    return useClimateDeviceData(device);
};

/**
 * Данные контактного датчика (WINDOW / DOOR) по самому устройству: state.
 */
export const useContactDeviceData = (device: DeviceSchema | undefined | null) => {

    const state = useGetBinaryField(device ?? null, "state");

    return {
        device: device ?? undefined,

        stateValue: !!state.fieldValue,
        stateField: state.field,
        updateState: state.updateFieldState,
    };
};

/**
 * Данные контактного датчика (WINDOW / DOOR): state.
 */
export const useContactData = (node?: unknown) => {

    const { device } = useDeviceData(node);

    return useContactDeviceData(device);
};

/**
 * Данные датчика движения (MOTION) по самому устройству:
 * motion, battery (readOnly).
 */
export const useMotionDeviceData = (device: DeviceSchema | undefined | null) => {

    const motion = useGetBinaryField(device ?? null, "motion");
    const battery = useGetNumberField(device ?? null, "battery");

    return {
        device: device ?? undefined,

        motionValue: !!motion.fieldValue,
        motionField: motion.field,

        batteryValue:
            typeof battery.fieldValue === "number"
                ? battery.fieldValue
                : null,
    };
};

/**
 * Данные датчика движения (MOTION): motion, battery (readOnly).
 */
export const useMotionData = (node?: unknown) => {

    const { device } = useDeviceData(node);

    return useMotionDeviceData(device);
};

/**
 * Данные штор (CURTAINS) по самому устройству:
 * state (enum), position, moving (enum, readOnly).
 */
export const useCurtainsDeviceData = (device: DeviceSchema | undefined | null) => {

    const state = useGetEnumField(device ?? null, "state");
    const position = useGetNumberField(device ?? null, "position");
    const moving = useGetEnumField(device ?? null, "moving");

    const enumValues = state.field?.enum_values
        ?.split(",")
        .map(item => item.trim())
        .filter(Boolean) ?? [];

    return {
        device: device ?? undefined,

        stateValue:
            typeof state.fieldValue === "string"
                ? state.fieldValue
                : null,
        stateField: state.field,
        stateEnumValues: enumValues,
        updateState: state.updateFieldState,

        positionValue:
            typeof position.fieldValue === "number"
                ? position.fieldValue
                : null,
        positionField: position.field,
        updatePosition: position.updateFieldState,

        movingValue:
            typeof moving.fieldValue === "string"
                ? moving.fieldValue
                : null,
    };
};

/**
 * Данные штор (CURTAINS): state (enum), position, moving (enum, readOnly).
 */
export const useCurtainsData = (node?: unknown) => {

    const { device } = useDeviceData(node);

    return useCurtainsDeviceData(device);
};
