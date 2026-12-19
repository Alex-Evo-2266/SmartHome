// widgets/room/RoomCurtainsControlWidget.tsx

import {
    Curtains as CurtainsIcon,
    Panel,
} from 'alex-evo-sh-ui-kit';
import {
    WidgetProps,
} from 'alex-evo-web-constructor';
import { useTranslation } from 'react-i18next';

import { roomWidgetItem } from '../../helpers/roomWidgetItem';
import { useRoomCurtainsGroup } from '../../hooks/useRoomCurtainsGroup';
import {
    CURTAINS_TYPES,
    useRoomWidgetData,
} from '../../hooks/useRoomWidgetData';
import { CurtainsRow, RoomCurtainsRowConnected } from '../room/CurtainsRow';
import { RoomEmpty } from '../room/RoomEmpty';
import { CurtainsButtons } from '../shared/CurtainsButtons';
import { DeviceWidgetHeader } from '../shared/DeviceWidgetHeader';
import '../style.scss'


export function RoomCurtainsControlWidget({
    widget,
}: WidgetProps) {

    const { t } = useTranslation();

    const {
        title,
        demo,
        roomName,
        devices,
    } = useRoomWidgetData(
        widget.data?.room,
        widget.data?.title,
        widget.props?.title,
        CURTAINS_TYPES
    );

    const {
        positionAverage,
        canStop,
        openAll,
        closeAll,
        stopAll,
    } = useRoomCurtainsGroup(roomName, devices);

    const empty = !demo && devices.length === 0;

    return (
        <Panel style={{ minWidth: "280px" }}>
            <div className="curtains-control">

                <DeviceWidgetHeader
                    icon={<CurtainsIcon />}
                    title={title}
                    statusText={
                        demo
                            ? t("dashboards.widgetsCommon.positionValue", { value: 60 })
                            : positionAverage !== undefined
                                ? t("dashboards.widgetsCommon.positionValue", { value: Math.round(positionAverage) })
                                : t("deviceStates.unknown")
                    }
                    demo={demo}
                />

                <CurtainsButtons
                    canOpenClose={demo || devices.length > 0}
                    canStop={demo || canStop}
                    disabled={demo}
                    onOpen={openAll}
                    onClose={closeAll}
                    onStop={stopAll}
                />

                {demo ? (
                    <CurtainsRow
                        name={t("dashboards.widgetsCommon.demoDevice")}
                        statusText={t("dashboards.widgetsCommon.positionValue", { value: 60 })}
                        moving={false}
                        positionValue={60}
                        positionMin={0}
                        positionMax={100}
                        showPositionSlider={true}
                        canOpenClose={true}
                        canStop={true}
                        disabled={true}
                        onPositionChange={() => {}}
                        onOpen={() => {}}
                        onClose={() => {}}
                        onStop={() => {}}
                    />
                ) : empty ? (
                    <RoomEmpty />
                ) : (
                    <div className="curtains-control__list">
                        {devices.map(device => (
                            <RoomCurtainsRowConnected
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


export const RoomCurtainsControlWidgetData = roomWidgetItem({
    id: "roomCurtainsControl",
    component: RoomCurtainsControlWidget,
    nameKey: "dashboards.widgets.roomCurtainsControl.name",
    descriptionKey: "dashboards.widgets.roomCurtainsControl.description",
    titleDefaultKey: "dashboards.widgets.roomCurtainsControl.titleDefault",
});
