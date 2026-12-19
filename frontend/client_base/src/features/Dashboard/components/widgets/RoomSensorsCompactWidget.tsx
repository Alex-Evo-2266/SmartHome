// widgets/room/RoomSensorsCompactWidget.tsx

import {
    Panel,
    Sensor2,
    SensorWarning,
} from 'alex-evo-sh-ui-kit';
import {
    WidgetProps,
} from 'alex-evo-web-constructor';
import { useTranslation } from 'react-i18next';

import {
    getGroupBoolValues,
    getGroupFields,
} from '../../helpers/groupFields';
import { roomWidgetItem } from '../../helpers/roomWidgetItem';
import {
    SENSOR_TYPES,
    useRoomWidgetData,
} from '../../hooks/useRoomWidgetData';
import { RoomEmpty } from '../room/RoomEmpty';
import { DeviceWidgetHeader } from '../shared/DeviceWidgetHeader';
import '../style.scss'


export function RoomSensorsCompactWidget({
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
        SENSOR_TYPES
    );

    const motionDevices = devices.filter(device =>
        device.all_types.some(item => item.name_type === "MOTION")
    );
    const contactDevices = devices.filter(device =>
        device.all_types.some(item =>
            item.name_type === "WINDOW" || item.name_type === "DOOR"
        )
    );

    const motionActive = getGroupBoolValues(
        getGroupFields(motionDevices, "motion")
    ).some(value => value === true);

    const openCount = getGroupBoolValues(
        getGroupFields(contactDevices, "state")
    ).filter(value => value === true).length;

    const empty = !demo && devices.length === 0;

    const showMotion = demo || motionDevices.length > 0;
    const showContacts = demo || contactDevices.length > 0;

    return (
        <Panel style={{ minWidth: "250px" }}>
            <div className="room-sensors-compact">

                <DeviceWidgetHeader
                    icon={<SensorWarning />}
                    title={title}
                    statusText={
                        (demo ? true : motionActive)
                            ? t("dashboards.widgetsCommon.motionDetected")
                            : t("dashboards.widgetsCommon.noMotion")
                    }
                    active={demo || motionActive}
                    demo={demo}
                />

                <div className="room-sensors-compact__chips">
                    {showMotion && (
                        <div
                            className={
                                `room-sensors-compact__chip${
                                    (demo || motionActive)
                                        ? " room-sensors-compact__chip_motion"
                                        : ""
                                }`
                            }
                        >
                            <SensorWarning />
                            {t("dashboards.widgetsCommon.motionChip", {
                                count: demo ? 1 : motionDevices.length,
                            })}
                        </div>
                    )}
                    {showContacts && (
                        <div
                            className={
                                `room-sensors-compact__chip${
                                    openCount > 0
                                        ? " room-sensors-compact__chip_open"
                                        : ""
                                }`
                            }
                        >
                            <Sensor2 />
                            {t("dashboards.widgetsCommon.openChip", {
                                count: demo ? 1 : openCount,
                                total: demo ? 2 : contactDevices.length,
                            })}
                        </div>
                    )}
                </div>

                {empty && <RoomEmpty />}

            </div>
        </Panel>
    );
}


export const RoomSensorsCompactWidgetData = roomWidgetItem({
    id: "roomSensorsCompact",
    component: RoomSensorsCompactWidget,
    nameKey: "dashboards.widgets.roomSensorsCompact.name",
    descriptionKey: "dashboards.widgets.roomSensorsCompact.description",
    titleDefaultKey: "dashboards.widgets.roomSensorsCompact.titleDefault",
});
