// widgets/switch/SwitchControlWidget.tsx

import {
    TypeFieldWidget,
    WidgetStoreItem,
} from '@src/entites/dashboard/types/typeData';
import {
    DeviceSerializeFieldSchema,
} from '@src/entites/devices';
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

interface ChannelRowProps {
    lable: string;
    value: boolean;
    field: DeviceSerializeFieldSchema | null;
    demo?: boolean;
    onChange: (value: boolean) => void;
}

function ChannelRow({ lable, value, field, demo = false, onChange }: ChannelRowProps) {
    const { t } = useTranslation();

    if (!field && !demo) {
        return null;
    }

    return (
        <div className="switch-control__row">
            <div>
                <div className="switch-control__row-title">
                    {lable}
                </div>
                <div
                    className={
                        `switch-control__row-status${
                            value
                                ? " switch-control__row-status_active"
                                : ""
                        }`
                    }
                >
                    {value
                        ? t("deviceStates.on")
                        : t("deviceStates.off")
                    }
                </div>
            </div>
            <Switch
                checked={value}
                disabled={demo || (field?.read_only ?? false)}
                onChange={(
                    e: React.ChangeEvent<HTMLInputElement>
                ) => onChange(e.target.checked)}
            />
        </div>
    );
}


export function SwitchControlWidget({
    widget,
}: WidgetProps) {

    const { t } = useTranslation();

    const title =
        useResolvedData(widget.data?.title)
        ?? widget.props?.title;

    const {
        device,
        state1Value,
        state1Field,
        updateState1,
        state2Value,
        state2Field,
        updateState2,
        state3Value,
        state3Field,
        updateState3,
    } = useSwitchData(widget.data?.dev);

    const demo = !device;

    const deviceName =
        device?.name ?? t("dashboards.widgetsCommon.demoDevice");

    return (
        <Panel style={{ minWidth: "250px" }}>
            <div className="switch-control">

                <DeviceWidgetHeader
                    icon={<SwitchIcon />}
                    title={title ?? deviceName}
                    statusText={deviceName}
                    demo={demo}
                />

                <div className="switch-control__channels">
                    <ChannelRow
                        lable={t("devices.channel", { number: 1 })}
                        value={demo ? true : state1Value}
                        field={state1Field}
                        demo={demo}
                        onChange={updateState1}
                    />
                    <ChannelRow
                        lable={t("devices.channel", { number: 2 })}
                        value={state2Value}
                        field={state2Field}
                        demo={demo}
                        onChange={updateState2}
                    />
                    <ChannelRow
                        lable={t("devices.channel", { number: 3 })}
                        value={demo ? true : state3Value}
                        field={state3Field}
                        demo={demo}
                        onChange={updateState3}
                    />
                </div>

            </div>
        </Panel>
    );
}


export const SwitchControlWidgetData: WidgetStoreItem = {

    id: "switchControl",

    component: SwitchControlWidget,

    get name() { return i18n.t("dashboards.widgets.switchControl.name") },

    get description() { return i18n.t("dashboards.widgets.switchControl.description") },

    settings: [

        {
            data_name: "title",
            type: TypeFieldWidget.TEXT,
            sourse: "manula",
            readonly: true,
            get lable() { return i18n.t("dashboards.fields.title") },
            get default() { return i18n.t("dashboards.widgets.switchControl.titleDefault") },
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
