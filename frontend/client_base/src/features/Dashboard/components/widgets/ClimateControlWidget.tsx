// widgets/climate/ClimateControlWidget.tsx

import {
    TypeFieldWidget,
    WidgetStoreItem,
} from '@src/entites/dashboard/types/typeData';
import i18n from "@src/shared/lib/i18n";
import {
    ConditionerIcon,
    Panel,
    Switch,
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


export function ClimateControlWidget({
    widget,
}: WidgetProps) {

    const { t } = useTranslation();

    const title =
        useResolvedData(widget.data?.title)
        ?? widget.props?.title;

    const {
        device,
        tempValue: realTempValue,
        heatValue: realHeatValue,
        heatField,
        updateHeat,
        coolValue,
        coolField,
        updateCool,
        batteryValue,
    } = useClimateData(widget.data?.dev);

    const demo = !device;

    const tempValue = demo ? 22.5 : realTempValue;
    const heatValue = demo ? true : realHeatValue;
    const showHeat = demo || heatField !== null;
    const showCool = demo || coolField !== null;

    return (
        <Panel style={{ minWidth: "250px" }}>
            <div className="climate-control">

                <DeviceWidgetHeader
                    icon={<ConditionerIcon />}
                    title={title ?? device?.name ?? t("dashboards.widgetsCommon.demoDevice")}
                    statusText={
                        heatValue ? t("deviceFields.heat") :
                        coolValue ? t("deviceFields.cool") :
                        t("deviceStates.off")
                    }
                    active={heatValue || coolValue}
                    demo={demo}
                    control={<BatteryIndicator value={demo ? 85 : batteryValue} />}
                />

                <div className="climate-control__temp-block">
                    <div className="climate-control__temp-lable">
                        {t("devices.currentTemperature")}
                    </div>
                    <div className="climate-control__temp">
                        {tempValue !== null
                            ? `${tempValue.toFixed(1)}°`
                            : "—"
                        }
                    </div>
                </div>

                <div className="climate-control__modes">
                    {showHeat && (
                        <div
                            className={
                                `climate-control__mode${
                                    heatValue
                                        ? " climate-control__mode_heat"
                                        : ""
                                }`
                            }
                        >
                            <span>{t("deviceFields.heat")}</span>
                            <Switch
                                checked={heatValue}
                                disabled={demo || (heatField?.read_only ?? false)}
                                onChange={(
                                    e: React.ChangeEvent<HTMLInputElement>
                                ) => updateHeat(e.target.checked)}
                            />
                        </div>
                    )}
                    {showCool && (
                        <div
                            className={
                                `climate-control__mode${
                                    coolValue
                                        ? " climate-control__mode_cool"
                                        : ""
                                }`
                            }
                        >
                            <span>{t("deviceFields.cool")}</span>
                            <Switch
                                checked={coolValue}
                                disabled={demo || (coolField?.read_only ?? false)}
                                onChange={(
                                    e: React.ChangeEvent<HTMLInputElement>
                                ) => updateCool(e.target.checked)}
                            />
                        </div>
                    )}
                </div>

            </div>
        </Panel>
    );
}


export const ClimateControlWidgetData: WidgetStoreItem = {

    id: "climateControl",

    component: ClimateControlWidget,

    get name() { return i18n.t("dashboards.widgets.climateControl.name") },

    get description() { return i18n.t("dashboards.widgets.climateControl.description") },

    settings: [

        {
            data_name: "title",
            type: TypeFieldWidget.TEXT,
            sourse: "manula",
            readonly: true,
            get lable() { return i18n.t("dashboards.fields.title") },
            get default() { return i18n.t("dashboards.widgets.climateControl.titleDefault") },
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
