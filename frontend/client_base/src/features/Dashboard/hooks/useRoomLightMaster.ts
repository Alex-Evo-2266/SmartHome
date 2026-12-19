import {
    DeviceSchema,
} from '@src/entites/devices';
import { useCallback, useMemo } from 'react';


import { useGroupSendValue } from './useGroupSendValue';
import {
    getGroupBoolStatus,
    getGroupBoolValues,
    getGroupFields,
    GroupBoolStatus,
    GroupDeviceField,
} from '../helpers/groupFields';


export interface RoomLightMaster {
    powerFields: GroupDeviceField[];
    status: GroupBoolStatus;
    checked: boolean;
    /** Количество включённых источников света. */
    onCount: number;
    toggle: (value: boolean) => void;
}

/**
 * Общий выключатель освещения комнаты:
 * агрегирует состояние полей power всех светильников
 * и отправляет групповую команду только записываемым полям.
 */
export const useRoomLightMaster = (
    lights: DeviceSchema[],
): RoomLightMaster => {

    const powerFields = useMemo(
        () => getGroupFields(lights, "power"),
        [lights]
    );

    const { sendGroupBoolean } = useGroupSendValue();

    const { status, checked } = getGroupBoolStatus(powerFields);

    const onCount = useMemo(
        () => getGroupBoolValues(powerFields)
            .filter(value => value === true)
            .length,
        [powerFields]
    );

    const toggle = useCallback((value: boolean) => {
        sendGroupBoolean(powerFields, value);
    }, [sendGroupBoolean, powerFields]);

    return {
        powerFields,
        status,
        checked,
        onCount,
        toggle,
    };
};
