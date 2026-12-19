// widgets/room/RoomCurtainsCompactWidget.tsx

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
import { RoomEmpty } from '../room/RoomEmpty';
import { CurtainsButtons } from '../shared/CurtainsButtons';
import { DeviceWidgetHeader } from '../shared/DeviceWidgetHeader';
import '../style.scss'


export function RoomCurtainsCompactWidget({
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
        <Panel style={{ minWidth: "250px" }}>
            <div className="curtains-compact">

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

                {empty && <RoomEmpty />}

            </div>
        </Panel>
    );
}


export const RoomCurtainsCompactWidgetData = roomWidgetItem({
    id: "roomCurtainsCompact",
    component: RoomCurtainsCompactWidget,
    nameKey: "dashboards.widgets.roomCurtainsCompact.name",
    descriptionKey: "dashboards.widgets.roomCurtainsCompact.description",
    titleDefaultKey: "dashboards.widgets.roomCurtainsCompact.titleDefault",
});
