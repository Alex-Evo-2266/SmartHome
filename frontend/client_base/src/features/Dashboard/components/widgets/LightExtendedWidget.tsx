// widgets/light/LightExtendedWidget.tsx

import {
    TypeFieldWidget,
    WidgetStoreItem,
} from '@src/entites/dashboard/types/typeData';
import i18n from "@src/shared/lib/i18n";
import ColorWheel from '@src/shared/ui/Color/Palitra';
import {
    LampIcon,
    Panel,
    Switch,
} from 'alex-evo-sh-ui-kit';
import {
    useResolvedData,
    WidgetProps,
} from 'alex-evo-web-constructor';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { getFieldRange } from '../../helpers/fieldRange';
import { useLightData } from '../../hooks/useLightData';
import { DeviceWidgetHeader } from '../shared/DeviceWidgetHeader';
import { SliderRow } from '../shared/SliderRow';
import '../style.scss'


export function LightExtendedWidget({
    widget,
}: WidgetProps) {

    const { t } = useTranslation();

    const title =
        useResolvedData(widget.data?.title)
        ?? widget.props?.title;

    const {
        device,
        powerValue: realPowerValue,
        updateFieldPower,
        powerField,
        brightnessValue: realBrightnessValue,
        updateBrightness,
        brightnessField,
        hasBrightness: realHasBrightness,
        temperatureValue: realTemperatureValue,
        updateTemperature,
        temperatureField,
        hasTemperature: realHasTemperature,
        colorValue,
        satValue,
        updateColor,
        updateSat,
        hasColor: realHasColor,
    } = useLightData(widget.data?.dev);

    const demo = !device;

    const powerValue = demo ? true : realPowerValue;
    const brightnessValue = demo ? 80 : realBrightnessValue;
    const temperatureValue = demo ? 50 : realTemperatureValue;
    const hasBrightness = demo ? true : realHasBrightness;
    const hasTemperature = demo ? true : realHasTemperature;
    const hasColor = demo ? true : realHasColor;

    const setColor = useCallback((color: string, sat: string) => {
        updateColor(Number(color));
        updateSat(Number(sat));
    }, [updateColor, updateSat]);

    const brightnessRange = getFieldRange(brightnessField);
    const temperatureRange = getFieldRange(temperatureField);
    const temperatureUnit = temperatureField?.unit ?? "K";

    return (
        <Panel
            style={{ minWidth: "250px" }}
            className={
                powerValue
                    ? "light-extended-panel_on"
                    : undefined
            }
        >
            <div className="light-extended">

                <DeviceWidgetHeader
                    icon={<LampIcon />}
                    title={title ?? device?.name ?? t("dashboards.widgetsCommon.demoDevice")}
                    statusText={
                        powerValue
                            ? t("deviceStates.on")
                            : t("deviceStates.off")
                    }
                    active={powerValue}
                    demo={demo}
                    control={
                        <Switch
                            checked={powerValue}
                            disabled={demo || (powerField?.read_only ?? false)}
                            onChange={(
                                e: React.ChangeEvent<HTMLInputElement>
                            ) => updateFieldPower(e.target.checked)}
                        />
                    }
                />

                {hasBrightness && (
                    <SliderRow
                        label={t("deviceFields.brightness")}
                        valueText={`${Math.round(brightnessValue)}${brightnessField?.unit ?? "%"}`}
                        min={brightnessRange.min}
                        max={brightnessRange.max}
                        value={brightnessValue}
                        disabled={demo || !powerValue}
                        accentColor="#ffb52e"
                        onChange={updateBrightness}
                    />
                )}

                {hasTemperature && (
                    <SliderRow
                        label={t("deviceFields.colorTemp")}
                        valueText={`${Math.round(temperatureValue)}${temperatureUnit}`}
                        min={temperatureRange.min}
                        max={temperatureRange.max}
                        value={temperatureValue}
                        disabled={demo || !powerValue}
                        accentColor="#e8a33d"
                        onChange={updateTemperature}
                    />
                )}

                {hasColor && (
                    <div className="light-extended__color">
                        <ColorWheel
                            color={colorValue?.toString() ?? "0"}
                            sat={satValue?.toString() ?? "0"}
                            onChange={setColor}
                        />
                    </div>
                )}

            </div>
        </Panel>
    );
}


export const LightExtendedWidgetData: WidgetStoreItem = {

    id: "lightExtended",

    component: LightExtendedWidget,

    get name() { return i18n.t("dashboards.widgets.lightExtended.name") },

    get description() { return i18n.t("dashboards.widgets.lightExtended.description") },

    settings: [

        {
            data_name: "title",
            type: TypeFieldWidget.TEXT,
            sourse: "manula",
            readonly: true,
            get lable() { return i18n.t("dashboards.fields.title") },
            get default() { return i18n.t("dashboards.widgets.lightExtended.titleDefault") },
        },

        {
            data_name: "dev",
            type: TypeFieldWidget.FOR_DEVICE_TYPE,
            sourse: "device",
            device_type: "light",
            readonly: true,
            get lable() { return i18n.t("dashboards.fields.device") },
        },

    ],
};
