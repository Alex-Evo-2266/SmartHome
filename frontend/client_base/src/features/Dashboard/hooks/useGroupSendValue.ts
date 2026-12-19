
import { useSendValue } from '@src/entites/devices/api/sendValue';
import { getOutData } from '@src/features/Device/helpers/fieldUtils';
import { useSnackbar } from '@src/shared/lib/hooks/snackbar.hook';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import {
    GroupDeviceField,
} from '../helpers/groupFields';

/**
 * Групповая отправка команд устройствам комнаты.
 * Повторяет логику DeviceTypeControlCard: команды уходят только
 * в записываемые поля, ошибки показываются через snackbar.
 */
export const useGroupSendValue = () => {

    const { sendValue } = useSendValue();
    const { showSnackbar } = useSnackbar();
    const { t } = useTranslation();

    const sendGroupValue = useCallback(async (
        targets: GroupDeviceField[],
        valueFor: (target: GroupDeviceField) => string,
    ) => {
        const writableTargets = targets.filter(
            ({ field }) => !field.read_only
        );

        const results = await Promise.allSettled(
            writableTargets.map(target =>
                sendValue(
                    target.device.system_name,
                    target.field.id,
                    valueFor(target),
                    true
                )
            )
        );

        const failed = results.flatMap((result, index) =>
            result.status === "rejected"
                ? [writableTargets[index].device.name]
                : []
        );

        if (failed.length) {
            showSnackbar(
                t("rooms.controlDevicesError", {
                    devices: failed.join(", "),
                }),
                {},
                10000
            );
        }
    }, [sendValue, showSnackbar, t]);

    const sendGroupBoolean = useCallback((
        targets: GroupDeviceField[],
        value: boolean,
    ) => {
        void sendGroupValue(
            targets,
            ({ field }) => getOutData(field.high, field.low, value)
        );
    }, [sendGroupValue]);

    return {
        sendGroupValue,
        sendGroupBoolean,
    };
};
