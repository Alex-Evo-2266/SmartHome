// widgets/curtains/CurtainsControlWidget.tsx

import {
    TypeFieldWidget,
    WidgetStoreItem,
} from '@src/entites/dashboard/types/typeData';
import i18n from "@src/shared/lib/i18n";
import {
    Curtains as CurtainsIcon,
    Panel,
} from 'alex-evo-sh-ui-kit';
import {
    useResolvedData,
    WidgetProps,
} from 'alex-evo-web-constructor';
import { useTranslation } from 'react-i18next';

import { useCurtainsControl } from '../../hooks/useCurtainsControl';
import { CurtainsButtons } from '../shared/CurtainsButtons';
import { DeviceWidgetHeader } from '../shared/DeviceWidgetHeader';
import { SliderRow } from '../shared/SliderRow';
import '../style.scss'


export function CurtainsControlWidget({
    widget,
}: WidgetProps) {

    const { t } = useTranslation();

    const title =
        useResolvedData(widget.data?.title)
        ?? widget.props?.title;

    const {
        device,
        positionValue: realPositionValue,
        positionWritable,
        positionRange,
        updatePosition,
        movingValue,
        canOpenClose,
        canStop,
        onOpen,
        onClose,
        onStop,
    } = useCurtainsControl(widget.data?.dev);

    const demo = !device;

    const positionValue = demo ? 60 : realPositionValue;
    const showPositionSlider = demo || positionWritable;

    const isMoving =
        movingValue !== null &&
        !["stop", "stopped", ""].includes(movingValue.toLowerCase());

    return (
        <Panel style={{ minWidth: "250px" }}>
            <div className="curtains-control">

                <DeviceWidgetHeader
                    icon={<CurtainsIcon />}
                    title={title ?? device?.name ?? t("dashboards.widgetsCommon.demoDevice")}
                    statusText={
                        isMoving
                            ? t("dashboards.widgetsCommon.movingState", { state: movingValue })
                            : positionValue !== null
                                ? t("dashboards.widgetsCommon.positionValue", { value: Math.round(positionValue) })
                                : t("deviceStates.unknown")
                    }
                    active={isMoving}
                    demo={demo}
                />

                <div className="curtains-control__position">
                    <div className="curtains-control__position-track">
                        <div
                            className="curtains-control__position-fill"
                            style={{
                                width: `${
                                    ((Math.min(
                                        Math.max(
                                            positionValue ?? positionRange.min,
                                            positionRange.min
                                        ),
                                        positionRange.max
                                    ) - positionRange.min) /
                                    (positionRange.max - positionRange.min)) * 100
                                }%`,
                            }}
                        />
                    </div>
                </div>

                {showPositionSlider && (
                    <SliderRow
                        label={t("deviceFields.position")}
                        valueText={`${Math.round(positionValue ?? 0)}%`}
                        min={positionRange.min}
                        max={positionRange.max}
                        value={positionValue ?? positionRange.min}
                        disabled={demo}
                        onChange={updatePosition}
                    />
                )}

                <CurtainsButtons
                    canOpenClose={demo ? true : canOpenClose}
                    canStop={demo ? true : canStop}
                    disabled={demo}
                    onOpen={onOpen}
                    onClose={onClose}
                    onStop={onStop}
                />

            </div>
        </Panel>
    );
}


export const CurtainsControlWidgetData: WidgetStoreItem = {

    id: "curtainsControl",

    component: CurtainsControlWidget,

    get name() { return i18n.t("dashboards.widgets.curtainsControl.name") },

    get description() { return i18n.t("dashboards.widgets.curtainsControl.description") },

    settings: [

        {
            data_name: "title",
            type: TypeFieldWidget.TEXT,
            sourse: "manula",
            readonly: true,
            get lable() { return i18n.t("dashboards.fields.title") },
            get default() { return i18n.t("dashboards.widgets.curtainsControl.titleDefault") },
        },

        {
            data_name: "dev",
            type: TypeFieldWidget.FOR_DEVICE_TYPE,
            sourse: "device",
            device_type: "curtains",
            readonly: true,
            get lable() { return i18n.t("dashboards.fields.device") },
        },

    ],
};
