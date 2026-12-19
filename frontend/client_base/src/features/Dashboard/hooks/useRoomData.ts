
import {
    DeviceSchema,
} from '@src/entites/devices';
import { Room } from '@src/entites/rooms';
import { useRoom } from '@src/features/Room';
import { dashpoardDataNodeParse } from '@src/shared/lib/helpers/dashboardDataNodeParse';
import { useAppSelector } from '@src/shared/lib/hooks/redux';
import {
    DataNode,
} from 'alex-evo-web-constructor';
import { useMemo } from 'react';

function extractBinding(node?: unknown): DataNode | undefined {
    if (
        typeof node === 'object' &&
        node !== null &&
        'binding' in node
    ) {
        return node.binding as DataNode;
    }
    return undefined;
}

export interface RoomDevicesData {
    room: Room | undefined;
    roomName: string | undefined;
    loading: boolean;
    /** Все устройства комнаты с актуальным состоянием из стора. */
    devices: DeviceSchema[];
    /** Устройства комнаты, сгруппированные по типу (name_type). */
    devicesByType: ReadonlyMap<string, DeviceSchema[]>;
}

/**
 * Извлекает имя комнаты из binding-узла вида
 * `{ binding: "rooms.<name_room>" }`, получает комнату и
 * возвращает устройства комнаты, сгруппированные по типам.
 * Состав комнаты и состояние устройств обновляются реактивно.
 */
export const useRoomData = (node?: unknown): RoomDevicesData => {

    const key = extractBinding(node);

    const data = dashpoardDataNodeParse(key);

    const roomName = data && data.length >= 2 && data[0] === "rooms"
        ? data[1]
        : undefined;

    const { rooms, loading } = useRoom();

    const { devicesData } = useAppSelector(
        state => state.devices
    );

    const room = useMemo(
        () => rooms.find(item => item.name_room === roomName),
        [rooms, roomName]
    );

    const devices = useMemo(() => {
        if (!room) {
            return [];
        }
        const names = new Set(
            room.devices.map(item => item.system_name)
        );
        return devicesData.filter(item =>
            names.has(item.system_name)
        );
    }, [devicesData, room]);

    const devicesByType = useMemo(() => {
        const grouped = new Map<string, DeviceSchema[]>();
        for (const device of devices) {
            for (const typeInfo of device.all_types ?? []) {
                const list = grouped.get(typeInfo.name_type) ?? [];
                list.push(device);
                grouped.set(typeInfo.name_type, list);
            }
        }
        return grouped;
    }, [devices]);

    return {
        room,
        roomName,
        loading,
        devices,
        devicesByType,
    };
};
