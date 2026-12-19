
import {
    DeviceSchema,
} from '@src/entites/devices';
import { useRoomAPI } from '@src/entites/rooms';
import { useCallback, useMemo } from 'react';

import {
    getGroupFields,
    getGroupNumberAverage,
} from '../helpers/groupFields';

export interface RoomCurtainsGroup {
    positionAverage: number | undefined;
    /** Доступна ли групповая остановка (есть stop в enum state). */
    canStop: boolean;
    openAll: () => void;
    closeAll: () => void;
    stopAll: () => void;
}

/**
 * Групповое управление шторами комнаты через существующий
 * API комнат: PATCH /api-devices/rooms/set/value
 * (поля position и state типа CURTAINS).
 */
export const useRoomCurtainsGroup = (
    roomName: string | undefined,
    devices: DeviceSchema[],
): RoomCurtainsGroup => {

    const { roomSetDeviceValue } = useRoomAPI();

    const positionAverage = getGroupNumberAverage(
        getGroupFields(devices, "position")
    );

    const stopValue = useMemo(() => {
        for (const device of devices) {
            const typeField = device.type_mask?.fields.find(
                item => item.name_field_type === "state"
            );
            const field = device.fields?.find(
                item => item.id === typeField?.id_field_device
            );
            if (!field || field.read_only) continue;
            const values = field.enum_values
                ?.split(",")
                .map(item => item.trim())
                .filter(Boolean) ?? [];
            const stop = values.find(
                item => item.toLowerCase() === "stop"
            ) ?? values.find(
                item => item.toLowerCase().includes("stop")
            );
            if (stop) return stop;
        }
        return undefined;
    }, [devices]);

    const canStop = stopValue !== undefined;

    const openAll = useCallback(() => {
        if (!roomName) return;
        void roomSetDeviceValue(roomName, "CURTAINS", "position", "100");
    }, [roomSetDeviceValue, roomName]);

    const closeAll = useCallback(() => {
        if (!roomName) return;
        void roomSetDeviceValue(roomName, "CURTAINS", "position", "0");
    }, [roomSetDeviceValue, roomName]);

    const stopAll = useCallback(() => {
        if (!roomName || !stopValue) return;
        void roomSetDeviceValue(roomName, "CURTAINS", "state", stopValue);
    }, [roomSetDeviceValue, roomName, stopValue]);

    return {
        positionAverage,
        canStop,
        openAll,
        closeAll,
        stopAll,
    };
};
