
import {
    DeviceSchema,
} from '@src/entites/devices';
import { getDeviceInStore } from '@src/entites/devices/helpers/getDeviceInStore';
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

/**
 * Извлекает system_name устройства из binding-узла вида
 * `{ binding: "devices.<system_name>" }` и возвращает устройство
 * из redux-стора вместе с его актуальным состоянием.
 */
export const useDeviceData = (node?: unknown): {
    device: DeviceSchema | undefined;
    systemName: string | undefined;
} => {

    const key = extractBinding(node);

    const data = dashpoardDataNodeParse(key);

    const { devicesData } = useAppSelector(
        state => state.devices
    );

    const systemName = data && data.length >= 2
        ? data[1]
        : undefined;

    const device = useMemo(
        () => getDeviceInStore(devicesData, systemName),
        [devicesData, systemName]
    );

    return {
        device,
        systemName,
    };
};
