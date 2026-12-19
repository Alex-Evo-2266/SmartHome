// widgets/room/RoomClimateControlWidget.tsx

import {
    ConditionerIcon,
    Panel,
} from 'alex-evo-sh-ui-kit';
import {
    WidgetProps,
} from 'alex-evo-web-constructor';
import { useTranslation } from 'react-i18next';

import { roomWidgetItem } from '../../helpers/roomWidgetItem';
import {
    CLIMATE_TYPES,
    useRoomWidgetData,
} from '../../hooks/useRoomWidgetData';
import { ClimateRow, RoomClimateRowConnected } from '../room/ClimateRow';
import { RoomEmpty } from '../room/RoomEmpty';
import { DeviceWidgetHeader } from '../shared/DeviceWidgetHeader';
import '../style.scss'


export function RoomClimateControlWidget({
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

    const empty = !demo && devices.length === 0;

    return (
        <Panel style={{ minWidth: "280px" }}>
            <div className="room-climate-widget">

                <DeviceWidgetHeader
                    icon={<ConditionerIcon />}
                    title={title}
                    statusText={
                        demo || devices.length > 0
                            ? t("dashboards.widgetsCommon.devicesCount", {
                                count: demo ? 1 : devices.length,
                            })
                            : undefined
                    }
                    demo={demo}
                />

                {demo ? (
                    <ClimateRow
                        name={t("dashboards.widgetsCommon.demoDevice")}
                        tempValue={22.5}
                        batteryValue={85}
                        heat={{
                            value: true,
                            disabled: true,
                            onChange: () => {},
                        }}
                        cool={{
                            value: false,
                            disabled: true,
                            onChange: () => {},
                        }}
                    />
                ) : empty ? (
                    <RoomEmpty />
                ) : (
                    <div className="room-climate-widget__list">
                        {devices.map(device => (
                            <RoomClimateRowConnected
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


export const RoomClimateControlWidgetData = roomWidgetItem({
    id: "roomClimateControl",
    component: RoomClimateControlWidget,
    nameKey: "dashboards.widgets.roomClimateControl.name",
    descriptionKey: "dashboards.widgets.roomClimateControl.description",
    titleDefaultKey: "dashboards.widgets.roomClimateControl.titleDefault",
});
