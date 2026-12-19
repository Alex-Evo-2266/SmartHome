// widgets/room/RoomLightExtendedWidget.tsx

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


export function RoomLightExtendedWidget({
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
            style={{ minWidth: "280px" }}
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
                    status={demo ? "on" : status}
                    checked={demo ? true : checked}
                    onCount={demo ? 1 : onCount}
                    total={demo ? 1 : devices.length}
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
                            extended={{
                                brightness: {
                                    value: 80,
                                    min: 0,
                                    max: 100,
                                    disabled: true,
                                    onChange: () => {},
                                },
                                temperature: {
                                    value: 4000,
                                    min: 2700,
                                    max: 6500,
                                    unit: "K",
                                    disabled: true,
                                    onChange: () => {},
                                },
                            }}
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
                                extended={true}
                            />
                        ))}
                    </div>
                )}
            </div>
        </Panel>
    );
}


export const RoomLightExtendedWidgetData = roomWidgetItem({
    id: "roomLightExtended",
    component: RoomLightExtendedWidget,
    nameKey: "dashboards.widgets.roomLightExtended.name",
    descriptionKey: "dashboards.widgets.roomLightExtended.description",
    titleDefaultKey: "dashboards.widgets.roomLightExtended.titleDefault",
});
