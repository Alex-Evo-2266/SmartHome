// widgets/switch/SwitchCompactWidget.tsx

import {
    TypeFieldWidget,
    WidgetStoreItem,
} from '@src/entites/dashboard/types/typeData';
import i18n from "@src/shared/lib/i18n";
import {
    Panel,
    Switch,
    SwitchIcon,
} from 'alex-evo-sh-ui-kit';
import {
    useResolvedData,
    WidgetProps,
} from 'alex-evo-web-constructor';
import { useTranslation } from 'react-i18next';

import { useSwitchData } from '../../hooks/useDeviceWidgetsData';
import { DeviceWidgetHeader } from '../shared/DeviceWidgetHeader';
import '../style.scss'


export function SwitchCompactWidget({
    widget,
}: WidgetProps) {

    const { t } = useTranslation();

    const title =
        useResolvedData(widget.data?.title)
        ?? widget.props?.title;

    const {
        device,
        state1Value: realState1Value,
        state1Field,
        updateState1,
    } = useSwitchData(widget.data?.dev);

    const demo = !device;

    const state1Value = demo ? true : realState1Value;

    return (
        <Panel style={{ minWidth: "250px" }}>
            <DeviceWidgetHeader
                icon={<SwitchIcon />}
                title={title ?? device?.name ?? t("dashboards.widgetsCommon.demoDevice")}
                statusText={
                    state1Value
                        ? t("deviceStates.on")
                        : t("deviceStates.off")
                }
                active={state1Value}
                demo={demo}
                control={
                    <Switch
                        checked={state1Value}
                        disabled={demo || (state1Field?.read_only ?? false)}
                        onChange={(
                            e: React.ChangeEvent<HTMLInputElement>
                        ) => updateState1(e.target.checked)}
                    />
                }
            />
        </Panel>
    );
}


export const SwitchCompactWidgetData: WidgetStoreItem = {

    id: "switchCompact",

    component: SwitchCompactWidget,

    get name() { return i18n.t("dashboards.widgets.switchCompact.name") },

    get description() { return i18n.t("dashboards.widgets.switchCompact.description") },

    settings: [

        {
            data_name: "title",
            type: TypeFieldWidget.TEXT,
            sourse: "manula",
            readonly: true,
            get lable() { return i18n.t("dashboards.fields.title") },
            get default() { return i18n.t("dashboards.widgets.switchCompact.titleDefault") },
        },

        {
            data_name: "dev",
            type: TypeFieldWidget.FOR_DEVICE_TYPE,
            sourse: "device",
            device_type: "switch",
            readonly: true,
            get lable() { return i18n.t("dashboards.fields.device") },
        },

    ],
};
