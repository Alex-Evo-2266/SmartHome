// widgets/climate/ClimateCompactWidget.tsx

import {
    TypeFieldWidget,
    WidgetStoreItem,
} from '@src/entites/dashboard/types/typeData';
import i18n from "@src/shared/lib/i18n";
import {
    ConditionerIcon,
    Panel,
} from 'alex-evo-sh-ui-kit';
import {
    useResolvedData,
    WidgetProps,
} from 'alex-evo-web-constructor';
import { useTranslation } from 'react-i18next';

import { useClimateData } from '../../hooks/useDeviceWidgetsData';
import { BatteryIndicator } from '../shared/BatteryIndicator';
import { DeviceWidgetHeader } from '../shared/DeviceWidgetHeader';
import '../style.scss'


export function ClimateCompactWidget({
    widget,
}: WidgetProps) {

    const { t } = useTranslation();

    const title =
        useResolvedData(widget.data?.title)
        ?? widget.props?.title;

    const {
        device,
        tempValue: realTempValue,
        batteryValue,
        heatValue: realHeatValue,
        coolValue,
    } = useClimateData(widget.data?.dev);

    const demo = !device;

    const tempValue = demo ? 22.5 : realTempValue;
    const heatValue = demo ? true : realHeatValue;

    const statusText =
        heatValue ? t("deviceFields.heat") :
        coolValue ? t("deviceFields.cool") :
        t("deviceStates.off");

    return (
        <Panel style={{ minWidth: "250px" }}>
            <div className="climate-compact">

                <DeviceWidgetHeader
                    icon={<ConditionerIcon />}
                    title={title ?? device?.name ?? t("dashboards.widgetsCommon.demoDevice")}
                    statusText={statusText}
                    active={heatValue || coolValue}
                    demo={demo}
                    control={<BatteryIndicator value={demo ? 85 : batteryValue} />}
                />

                <div className="climate-compact__temp">
                    {tempValue !== null
                        ? `${tempValue.toFixed(1)}°`
                        : "—"
                    }
                </div>

            </div>
        </Panel>
    );
}


export const ClimateCompactWidgetData: WidgetStoreItem = {

    id: "climateCompact",

    component: ClimateCompactWidget,

    get name() { return i18n.t("dashboards.widgets.climateCompact.name") },

    get description() { return i18n.t("dashboards.widgets.climateCompact.description") },

    settings: [

        {
            data_name: "title",
            type: TypeFieldWidget.TEXT,
            sourse: "manula",
            readonly: true,
            get lable() { return i18n.t("dashboards.fields.title") },
            get default() { return i18n.t("dashboards.widgets.climateCompact.titleDefault") },
        },

        {
            data_name: "dev",
            type: TypeFieldWidget.FOR_DEVICE_TYPE,
            sourse: "device",
            device_type: "climate",
            readonly: true,
            get lable() { return i18n.t("dashboards.fields.device") },
        },

    ],
};
