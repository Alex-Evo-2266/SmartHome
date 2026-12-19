// widgets/room/RoomClimateCompactWidget.tsx

import {
    ConditionerIcon,
    Panel,
} from 'alex-evo-sh-ui-kit';
import {
    WidgetProps,
} from 'alex-evo-web-constructor';
import { useTranslation } from 'react-i18next';

import {
    getGroupBoolValues,
    getGroupFields,
    getGroupNumberAverage,
} from '../../helpers/groupFields';
import { roomWidgetItem } from '../../helpers/roomWidgetItem';
import {
    CLIMATE_TYPES,
    useRoomWidgetData,
} from '../../hooks/useRoomWidgetData';
import { RoomEmpty } from '../room/RoomEmpty';
import { DeviceWidgetHeader } from '../shared/DeviceWidgetHeader';
import '../style.scss'


export function RoomClimateCompactWidget({
    widget,
}: WidgetProps) {

    const { t } = useTranslation();

    const {
        title,
        demo,
        devices,
    } = useRoomWidgetData(
        widget.data?.room,
        widget.data?.title,
        widget.props?.title,
        CLIMATE_TYPES
    );

    const avgTemp = getGroupNumberAverage(
        getGroupFields(devices, "temp")
    );

    const heatOn = getGroupBoolValues(
        getGroupFields(devices, "heat")
    ).some(value => value === true);

    const coolOn = getGroupBoolValues(
        getGroupFields(devices, "cool")
    ).some(value => value === true);

    const statusText =
        heatOn ? t("deviceFields.heat") :
        coolOn ? t("deviceFields.cool") :
        t("deviceStates.off");

    const empty = !demo && devices.length === 0;

    return (
        <Panel style={{ minWidth: "250px" }}>
            <div className="climate-compact">

                <DeviceWidgetHeader
                    icon={<ConditionerIcon />}
                    title={title}
                    statusText={statusText}
                    active={heatOn || coolOn}
                    demo={demo}
                />

                <div className="climate-compact__temp">
                    {demo
                        ? "22.5°"
                        : avgTemp !== undefined
                            ? `${avgTemp.toFixed(1)}°`
                            : "—"
                    }
                </div>

                {empty && <RoomEmpty />}

            </div>
        </Panel>
    );
}


export const RoomClimateCompactWidgetData = roomWidgetItem({
    id: "roomClimateCompact",
    component: RoomClimateCompactWidget,
    nameKey: "dashboards.widgets.roomClimateCompact.name",
    descriptionKey: "dashboards.widgets.roomClimateCompact.description",
    titleDefaultKey: "dashboards.widgets.roomClimateCompact.titleDefault",
});
