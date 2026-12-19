// widgets/motion/MotionWidget.tsx

import {
    TypeFieldWidget,
    WidgetStoreItem,
} from '@src/entites/dashboard/types/typeData';
import i18n from "@src/shared/lib/i18n";
import {
    Panel,
    SensorWarning,
} from 'alex-evo-sh-ui-kit';
import {
    useResolvedData,
    WidgetProps,
} from 'alex-evo-web-constructor';
import { useTranslation } from 'react-i18next';

import { useMotionData } from '../../hooks/useDeviceWidgetsData';
import { BatteryIndicator } from '../shared/BatteryIndicator';
import { DeviceWidgetHeader } from '../shared/DeviceWidgetHeader';
import '../style.scss'


export function MotionWidget({
    widget,
}: WidgetProps) {

    const { t } = useTranslation();

    const title =
        useResolvedData(widget.data?.title)
        ?? widget.props?.title;

    const {
        device,
        motionValue: realMotionValue,
        batteryValue,
    } = useMotionData(widget.data?.dev);

    const demo = !device;

    const motionValue = demo ? true : realMotionValue;

    return (
        <Panel
            style={{ minWidth: "250px" }}
            className={
                motionValue
                    ? "motion-widget-panel_active"
                    : undefined
            }
        >
            <div className="motion-widget">

                <DeviceWidgetHeader
                    icon={<SensorWarning />}
                    title={title ?? device?.name ?? t("dashboards.widgetsCommon.demoDevice")}
                    statusText={
                        motionValue
                            ? t("dashboards.widgetsCommon.motionDetected")
                            : t("dashboards.widgetsCommon.noMotion")
                    }
                    active={motionValue}
                    demo={demo}
                    control={<BatteryIndicator value={demo ? 90 : batteryValue} />}
                />

                <div
                    className={
                        `motion-widget__indicator${
                            motionValue
                                ? " motion-widget__indicator_active"
                                : ""
                        }`
                    }
                >
                    <span className="motion-widget__pulse" />
                    {motionValue
                        ? t("dashboards.widgetsCommon.motionDetected")
                        : t("dashboards.widgetsCommon.noMotion")
                    }
                </div>

            </div>
        </Panel>
    );
}


export const MotionWidgetData: WidgetStoreItem = {

    id: "motionSensor",

    component: MotionWidget,

    get name() { return i18n.t("dashboards.widgets.motionSensor.name") },

    get description() { return i18n.t("dashboards.widgets.motionSensor.description") },

    settings: [

        {
            data_name: "title",
            type: TypeFieldWidget.TEXT,
            sourse: "manula",
            readonly: true,
            get lable() { return i18n.t("dashboards.fields.title") },
            get default() { return i18n.t("dashboards.widgets.motionSensor.titleDefault") },
        },

        {
            data_name: "dev",
            type: TypeFieldWidget.FOR_DEVICE_TYPE,
            sourse: "device",
            device_type: "motion",
            readonly: true,
            get lable() { return i18n.t("dashboards.fields.device") },
        },

    ],
};
