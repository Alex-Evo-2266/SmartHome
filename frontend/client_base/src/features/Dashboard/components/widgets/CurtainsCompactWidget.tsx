// widgets/curtains/CurtainsCompactWidget.tsx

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
import '../style.scss'


export function CurtainsCompactWidget({
    widget,
}: WidgetProps) {

    const { t } = useTranslation();

    const title =
        useResolvedData(widget.data?.title)
        ?? widget.props?.title;

    const {
        device,
        positionValue: realPositionValue,
        movingValue,
        canOpenClose: realCanOpenClose,
        canStop: realCanStop,
        onOpen,
        onClose,
        onStop,
    } = useCurtainsControl(widget.data?.dev);

    const demo = !device;

    const positionValue = demo ? 60 : realPositionValue;
    const canOpenClose = demo ? true : realCanOpenClose;
    const canStop = demo ? true : realCanStop;

    const isMoving =
        movingValue !== null &&
        !["stop", "stopped", ""].includes(movingValue.toLowerCase());

    return (
        <Panel style={{ minWidth: "250px" }}>
            <div className="curtains-compact">

                <DeviceWidgetHeader
                    icon={<CurtainsIcon />}
                    title={title ?? device?.name ?? t("dashboards.widgetsCommon.demoDevice")}
                    statusText={
                        isMoving
                            ? t("dashboards.widgetsCommon.moving")
                            : positionValue !== null
                                ? t("dashboards.widgetsCommon.positionValue", { value: Math.round(positionValue) })
                                : t("deviceStates.unknown")
                    }
                    active={isMoving}
                    demo={demo}
                />

                <CurtainsButtons
                    canOpenClose={canOpenClose}
                    canStop={canStop}
                    disabled={demo}
                    onOpen={onOpen}
                    onClose={onClose}
                    onStop={onStop}
                />

            </div>
        </Panel>
    );
}


export const CurtainsCompactWidgetData: WidgetStoreItem = {

    id: "curtainsCompact",

    component: CurtainsCompactWidget,

    get name() { return i18n.t("dashboards.widgets.curtainsCompact.name") },

    get description() { return i18n.t("dashboards.widgets.curtainsCompact.description") },

    settings: [

        {
            data_name: "title",
            type: TypeFieldWidget.TEXT,
            sourse: "manula",
            readonly: true,
            get lable() { return i18n.t("dashboards.fields.title") },
            get default() { return i18n.t("dashboards.widgets.curtainsCompact.titleDefault") },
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
