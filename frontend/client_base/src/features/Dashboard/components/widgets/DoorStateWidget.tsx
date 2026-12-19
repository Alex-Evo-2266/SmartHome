// widgets/door/DoorStateWidget.tsx

import {
    TypeFieldWidget,
    WidgetStoreItem,
} from '@src/entites/dashboard/types/typeData';
import i18n from "@src/shared/lib/i18n";
import {
    Panel,
    Sensor3,
} from 'alex-evo-sh-ui-kit';
import {
    useResolvedData,
    WidgetProps,
} from 'alex-evo-web-constructor';
import { useTranslation } from 'react-i18next';

import { useContactData } from '../../hooks/useDeviceWidgetsData';
import { ContactStateView } from '../shared/ContactStateView';
import '../style.scss'


export function DoorStateWidget({
    widget,
}: WidgetProps) {

    const title =
        useResolvedData(widget.data?.title)
        ?? widget.props?.title;

    const {
        device,
        stateValue,
        stateField,
        updateState,
    } = useContactData(widget.data?.dev);

    const { t } = useTranslation();

    const demo = !device;

    const deviceName =
        device?.name ?? t("dashboards.widgetsCommon.demoDevice");

    return (
        <Panel style={{ minWidth: "250px" }}>
            <ContactStateView
                icon={<Sensor3 />}
                title={title ?? deviceName}
                deviceName={deviceName}
                open={demo ? false : stateValue}
                field={stateField}
                demo={demo}
                onChange={updateState}
            />
        </Panel>
    );
}


export const DoorStateWidgetData: WidgetStoreItem = {

    id: "doorState",

    component: DoorStateWidget,

    get name() { return i18n.t("dashboards.widgets.doorState.name") },

    get description() { return i18n.t("dashboards.widgets.doorState.description") },

    settings: [

        {
            data_name: "title",
            type: TypeFieldWidget.TEXT,
            sourse: "manula",
            readonly: true,
            get lable() { return i18n.t("dashboards.fields.title") },
            get default() { return i18n.t("dashboards.widgets.doorState.titleDefault") },
        },

        {
            data_name: "dev",
            type: TypeFieldWidget.FOR_DEVICE_TYPE,
            sourse: "device",
            device_type: "door",
            readonly: true,
            get lable() { return i18n.t("dashboards.fields.device") },
        },

    ],
};
