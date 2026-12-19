import {
    DeviceSchema,
} from '@src/entites/devices';
import {
    useResolvedData,
} from 'alex-evo-web-constructor';
import { useTranslation } from 'react-i18next';

import { useRoomData } from './useRoomData';

export const LIGHT_TYPES = ["LIGHT", "LIGHT_DECO"];
export const CLIMATE_TYPES = ["CLIMATE"];
export const CURTAINS_TYPES = ["CURTAINS"];
export const SENSOR_TYPES = [
    "MOTION",
    "WINDOW",
    "DOOR",
    "ILLUMINANCE",
    "WINDOW_ILLUMINANCE",
];

export interface RoomWidgetData {
    /** Заголовок виджета (из настроек или имя комнаты). */
    title: string;
    roomName: string | undefined;
    /** true, если комната не выбрана — демо-режим превью. */
    demo: boolean;
    loading: boolean;
    /** Устройства комнаты нужной категории. */
    devices: DeviceSchema[];
    /** Все устройства комнаты. */
    allDevices: DeviceSchema[];
}

/**
 * Общие данные комнатного виджета: заголовок, комната,
 * устройства выбранной категории, признак демо-режима.
 */
export const useRoomWidgetData = (
    node: unknown,
    titleNode: unknown,
    propsTitle: unknown,
    types: string[],
): RoomWidgetData => {

    const { t } = useTranslation();

    const resolvedTitle =
        useResolvedData(titleNode)
        ?? (typeof propsTitle === "string" ? propsTitle : undefined);

    const {
        room,
        roomName,
        loading,
        devices,
    } = useRoomData(node);

    const demo = !room;

    const typeSet = new Set(types);

    const filtered = devices.filter(device =>
        (device.all_types ?? []).some(item =>
            typeSet.has(item.name_type)
        )
    );

    return {
        title:
            resolvedTitle ??
            room?.name_room ??
            t("dashboards.widgetsCommon.demoRoom"),
        roomName,
        demo,
        loading,
        devices: filtered,
        allDevices: devices,
    };
};
