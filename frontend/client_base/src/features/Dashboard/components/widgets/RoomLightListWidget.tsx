// widgets/room/RoomLightListWidget.tsx

import {
    Panel,
} from 'alex-evo-sh-ui-kit';
import {
    WidgetProps,
} from 'alex-evo-web-constructor';
import { useTranslation } from 'react-i18next';

import { roomWidgetItem } from '../../helpers/roomWidgetItem';
import { useRoomLightMaster } from '../../hooks/useRoomLightMaster';
import {
    LIGHT_TYPES,
    useRoomWidgetData,
} from '../../hooks/useRoomWidgetData';
import { LightRow, RoomLightRowConnected } from '../room/LightRow';
import { RoomEmpty } from '../room/RoomEmpty';
import { RoomLightMasterBlock } from '../room/RoomLightMasterBlock';
import '../style.scss'


export function RoomLightListWidget({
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
        LIGHT_TYPES
    );

    const {
        status,
        checked,
        onCount,
        toggle,
    } = useRoomLightMaster(devices);

    const empty = !demo && devices.length === 0;

    return (
        <Panel
            style={{ minWidth: "250px" }}
            className={
                status === "on" || status === "mixed"
                    ? "room-light-panel_on"
                    : undefined
            }
        >
            <div className="room-light-widget">
                <RoomLightMasterBlock
                    title={title}
                    demo={demo}
                    status={demo ? "mixed" : status}
                    checked={demo ? false : checked}
                    onCount={demo ? 1 : onCount}
                    total={demo ? 2 : devices.length}
                    disabled={demo}
                    onToggle={toggle}
                />

                {demo ? (
                    <div className="room-light-widget__list">
                        <LightRow
                            name={t("dashboards.widgetsCommon.demoDevice")}
                            on={true}
                            disabled={true}
                            onToggle={() => {}}
                        />
                        <LightRow
                            name={`${t("dashboards.widgetsCommon.demoDevice")} 2`}
                            on={false}
                            disabled={true}
                            onToggle={() => {}}
                        />
                    </div>
                ) : empty ? (
                    <RoomEmpty />
                ) : (
                    <div className="room-light-widget__list">
                        {devices.map(device => (
                            <RoomLightRowConnected
                                key={device.system_name}
                                device={device}
                            />
                        ))}
                    </div>
                )}
            </div>
        </Panel>
    );
}


export const RoomLightListWidgetData = roomWidgetItem({
    id: "roomLightList",
    component: RoomLightListWidget,
    nameKey: "dashboards.widgets.roomLightList.name",
    descriptionKey: "dashboards.widgets.roomLightList.description",
    titleDefaultKey: "dashboards.widgets.roomLightList.titleDefault",
});
