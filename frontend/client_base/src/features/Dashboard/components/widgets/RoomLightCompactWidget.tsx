// widgets/room/RoomLightCompactWidget.tsx

import {
    Panel,
} from 'alex-evo-sh-ui-kit';
import {
    WidgetProps,
} from 'alex-evo-web-constructor';

import { roomWidgetItem } from '../../helpers/roomWidgetItem';
import { useRoomLightMaster } from '../../hooks/useRoomLightMaster';
import {
    LIGHT_TYPES,
    useRoomWidgetData,
} from '../../hooks/useRoomWidgetData';
import { RoomEmpty } from '../room/RoomEmpty';
import { RoomLightMasterBlock } from '../room/RoomLightMasterBlock';
import '../style.scss'


export function RoomLightCompactWidget({
    widget,
}: WidgetProps) {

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
            <RoomLightMasterBlock
                title={title}
                demo={demo}
                status={demo ? "on" : status}
                checked={demo ? true : checked}
                onCount={onCount}
                total={devices.length}
                disabled={demo}
                onToggle={toggle}
            />
            {empty && <RoomEmpty />}
        </Panel>
    );
}


export const RoomLightCompactWidgetData = roomWidgetItem({
    id: "roomLightCompact",
    component: RoomLightCompactWidget,
    nameKey: "dashboards.widgets.roomLightCompact.name",
    descriptionKey: "dashboards.widgets.roomLightCompact.description",
    titleDefaultKey: "dashboards.widgets.roomLightCompact.titleDefault",
});
