// widgets/room/RoomInfoWidget.tsx

import {
    ConditionerIcon,
    Curtains as CurtainsIcon,
    LampIcon,
    Panel,
    Room as RoomIcon,
    Sensor2,
    SensorWarning,
} from 'alex-evo-sh-ui-kit';
import {
    WidgetProps,
} from 'alex-evo-web-constructor';
import { useTranslation } from 'react-i18next';

import {
    getGroupBoolStatus,
    getGroupBoolValues,
    getGroupFields,
    getGroupNumberAverage,
} from '../../helpers/groupFields';
import { roomWidgetItem } from '../../helpers/roomWidgetItem';
import {
    useRoomWidgetData,
} from '../../hooks/useRoomWidgetData';
import { RoomEmpty } from '../room/RoomEmpty';
import { DeviceWidgetHeader } from '../shared/DeviceWidgetHeader';
import '../style.scss'

const ALL_TYPES = [
    "LIGHT",
    "LIGHT_DECO",
    "SWITCH",
    "CLIMATE",
    "WINDOW",
    "DOOR",
    "MOTION",
    "CURTAINS",
    "ILLUMINANCE",
    "WINDOW_ILLUMINANCE",
    "BUTTON",
];

interface InfoRowProps {
    icon: React.ReactNode;
    label: string;
    value: string;
    active?: boolean;
}

function InfoRow({ icon, label, value, active = false }: InfoRowProps) {
    return (
        <div
            className={
                `room-info-widget__row${
                    active ? " room-info-widget__row_active" : ""
                }`
            }
        >
            <span className="room-info-widget__row-icon">{icon}</span>
            <span className="room-info-widget__row-label">{label}</span>
            <b>{value}</b>
        </div>
    );
}

export function RoomInfoWidget({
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
        ALL_TYPES
    );

    const byType = (type: string) =>
        devices.filter(device =>
            device.all_types.some(item => item.name_type === type)
        );

    const lights = byType("LIGHT").concat(byType("LIGHT_DECO"));
    const climate = byType("CLIMATE");
    const motion = byType("MOTION");
    const contacts = byType("WINDOW").concat(byType("DOOR"));
    const curtains = byType("CURTAINS");

    const lightStatus = getGroupBoolStatus(
        getGroupFields(lights, "power")
    );
    const lightOnCount = getGroupBoolValues(
        getGroupFields(lights, "power")
    ).filter(value => value === true).length;

    const motionActive = getGroupBoolValues(
        getGroupFields(motion, "motion")
    ).some(value => value === true);

    const openCount = getGroupBoolValues(
        getGroupFields(contacts, "state")
    ).filter(value => value === true).length;

    const avgTemp = getGroupNumberAverage(
        getGroupFields(climate, "temp")
    );

    const avgPosition = getGroupNumberAverage(
        getGroupFields(curtains, "position")
    );

    const empty = !demo && devices.length === 0;

    return (
        <Panel style={{ minWidth: "250px" }}>
            <div className="room-info-widget">

                <DeviceWidgetHeader
                    icon={<RoomIcon />}
                    title={title}
                    statusText={
                        t("dashboards.widgetsCommon.devicesCount", {
                            count: demo ? 4 : devices.length,
                        })
                    }
                    demo={demo}
                />

                {demo ? (
                    <div className="room-info-widget__rows">
                        <InfoRow
                            icon={<LampIcon />}
                            label={t("deviceTypes.LIGHT")}
                            value={t("dashboards.widgetsCommon.lightsCount", { count: 2, total: 3 })}
                            active={true}
                        />
                        <InfoRow
                            icon={<SensorWarning />}
                            label={t("deviceTypes.MOTION")}
                            value={t("dashboards.widgetsCommon.noMotion")}
                        />
                        <InfoRow
                            icon={<ConditionerIcon />}
                            label={t("deviceTypes.CLIMATE")}
                            value="22.5°"
                        />
                    </div>
                ) : empty ? (
                    <RoomEmpty />
                ) : (
                    <div className="room-info-widget__rows">
                        {lights.length > 0 && (
                            <InfoRow
                                icon={<LampIcon />}
                                label={t("deviceTypes.LIGHT")}
                                value={
                                    lightStatus.status === "mixed"
                                        ? t("dashboards.widgetsCommon.lightsCount", { count: lightOnCount, total: lights.length })
                                        : lightStatus.status === "on"
                                            ? t("deviceStates.on")
                                            : lightStatus.status === "off"
                                                ? t("deviceStates.off")
                                                : t("deviceStates.unavailable")
                                }
                                active={lightStatus.status !== "off" && lightStatus.status !== "unknown"}
                            />
                        )}
                        {motion.length > 0 && (
                            <InfoRow
                                icon={<SensorWarning />}
                                label={t("deviceTypes.MOTION")}
                                value={
                                    motionActive
                                        ? t("dashboards.widgetsCommon.motionDetected")
                                        : t("dashboards.widgetsCommon.noMotion")
                                }
                                active={motionActive}
                            />
                        )}
                        {contacts.length > 0 && (
                            <InfoRow
                                icon={<Sensor2 />}
                                label={t("dashboards.widgetsCommon.contacts")}
                                value={t("dashboards.widgetsCommon.openChip", { count: openCount, total: contacts.length })}
                                active={openCount > 0}
                            />
                        )}
                        {climate.length > 0 && (
                            <InfoRow
                                icon={<ConditionerIcon />}
                                label={t("deviceTypes.CLIMATE")}
                                value={
                                    avgTemp !== undefined
                                        ? `${avgTemp.toFixed(1)}°`
                                        : "—"
                                }
                            />
                        )}
                        {curtains.length > 0 && (
                            <InfoRow
                                icon={<CurtainsIcon />}
                                label={t("deviceTypes.CURTAINS")}
                                value={
                                    avgPosition !== undefined
                                        ? `${Math.round(avgPosition)}%`
                                        : "—"
                                }
                            />
                        )}
                    </div>
                )}

            </div>
        </Panel>
    );
}


export const RoomInfoWidgetData = roomWidgetItem({
    id: "roomInfo",
    component: RoomInfoWidget,
    nameKey: "dashboards.widgets.roomInfo.name",
    descriptionKey: "dashboards.widgets.roomInfo.description",
    titleDefaultKey: "dashboards.widgets.roomInfo.titleDefault",
});
