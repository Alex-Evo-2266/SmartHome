// widgets/room/RoomSensorsWidget.tsx

import {
    Panel,
    SensorWarning,
} from 'alex-evo-sh-ui-kit';
import {
    WidgetProps,
} from 'alex-evo-web-constructor';
import { useTranslation } from 'react-i18next';

import { roomWidgetItem } from '../../helpers/roomWidgetItem';
import {
    SENSOR_TYPES,
    useRoomWidgetData,
} from '../../hooks/useRoomWidgetData';
import { RoomEmpty } from '../room/RoomEmpty';
import { RoomSensorRowConnected, SensorRow } from '../room/SensorRow';
import { DeviceWidgetHeader } from '../shared/DeviceWidgetHeader';
import '../style.scss'


export function RoomSensorsWidget({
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

    const empty = !demo && devices.length === 0;

    const deviceType = (device: (typeof devices)[number]) =>
        device.all_types.find(item =>
            SENSOR_TYPES.includes(item.name_type)
        )?.name_type ?? "";

    return (
        <Panel style={{ minWidth: "250px" }}>
            <div className="room-sensors-widget">

                <DeviceWidgetHeader
                    icon={<SensorWarning />}
                    title={title}
                    statusText={
                        t("dashboards.widgetsCommon.devicesCount", {
                            count: demo ? 2 : devices.length,
                        })
                    }
                    demo={demo}
                />

                {demo ? (
                    <div className="room-sensors-widget__list">
                        <SensorRow
                            icon={<SensorWarning />}
                            name={t("dashboards.widgetsCommon.demoDevice")}
                            statusText={t("dashboards.widgetsCommon.motionDetected")}
                            active={true}
                            kind="motion"
                        />
                    </div>
                ) : empty ? (
                    <RoomEmpty />
                ) : (
                    <div className="room-sensors-widget__list">
                        {devices.map(device => (
                            <RoomSensorRowConnected
                                key={device.system_name}
                                device={device}
                                type={deviceType(device)}
                                t={t}
                            />
                        ))}
                    </div>
                )}

            </div>
        </Panel>
    );
}


export const RoomSensorsWidgetData = roomWidgetItem({
    id: "roomSensors",
    component: RoomSensorsWidget,
    nameKey: "dashboards.widgets.roomSensors.name",
    descriptionKey: "dashboards.widgets.roomSensors.description",
    titleDefaultKey: "dashboards.widgets.roomSensors.titleDefault",
});
