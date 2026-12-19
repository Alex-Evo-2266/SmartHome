import {
    Room as RoomIcon,
    Switch,
} from 'alex-evo-sh-ui-kit';
import { useTranslation } from 'react-i18next';


import { GroupBoolStatus } from '../../helpers/groupFields';
import { DeviceWidgetHeader } from '../shared/DeviceWidgetHeader';
import '../style.scss'

export interface RoomLightMasterBlockProps {
    title: string;
    demo?: boolean;
    status: GroupBoolStatus;
    checked: boolean;
    onCount: number;
    total: number;
    disabled?: boolean;
    onToggle: (value: boolean) => void;
}

/**
 * Верхний блок комнатных виджетов освещения:
 * название комнаты, агрегированное состояние
 * и общий выключатель.
 */
export function RoomLightMasterBlock({
    title,
    demo = false,
    status,
    checked,
    onCount,
    total,
    disabled = false,
    onToggle,
}: RoomLightMasterBlockProps) {
    const { t } = useTranslation();

    const statusText =
        status === "on"
            ? t("deviceStates.on")
            : status === "off"
                ? t("deviceStates.off")
                : status === "mixed"
                    ? t("dashboards.widgetsCommon.lightsCount", {
                        count: onCount,
                        total,
                    })
                    : t("deviceStates.unavailable");

    return (
        <DeviceWidgetHeader
            icon={<RoomIcon />}
            title={title}
            statusText={statusText}
            active={status === "on" || status === "mixed"}
            demo={demo}
            control={
                <Switch
                    checked={checked}
                    disabled={disabled}
                    onChange={(
                        e: React.ChangeEvent<HTMLInputElement>
                    ) => onToggle(e.target.checked)}
                />
            }
        />
    );
}
