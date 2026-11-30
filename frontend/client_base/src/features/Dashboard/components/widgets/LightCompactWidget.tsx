// widgets/light/LightCompactWidget.tsx

import {
    TypeFieldWidget,
    WidgetStoreItem,
} from '@src/entites/dashboard/types/typeData';

import {
    Panel,
    Switch,
} from 'alex-evo-sh-ui-kit';

import {
    useResolvedData,
    WidgetProps,
} from 'alex-evo-web-constructor';
import { useLightData } from '../../hooks/useLightData';
import { useTranslation } from 'react-i18next';
import i18n from "@src/shared/lib/i18n";
import '../style.scss'


export function LightCompactWidget({
    widget,
}: WidgetProps) {

    const { t } = useTranslation();

    const title =
        useResolvedData(widget.data?.title)
        ?? widget.props?.title;

    const {
        powerValue,
        updateFieldPower,
        brightnessValue,
    } = useLightData(widget.data?.dev);

    return (
        <Panel style={{minWidth: "250px"}}>
            <div className="light-compact">

                <div className="light-compact__info">

                    <div className="light-compact__icon">
                        💡
                    </div>

                    <div>
                        <div className="light-compact__title">
                            {title}
                        </div>

                        <div className="light-compact__value">
                            {powerValue
                                ? `${Math.round(brightnessValue)}%`
                                : t("deviceStates.offAbbr")
                            }
                        </div>
                    </div>

                </div>

                <Switch
                    checked={powerValue}
                    onChange={(e:React.ChangeEvent<HTMLInputElement>) =>
                        updateFieldPower(
                            e.target.checked
                        )
                    }
                />

            </div>
        </Panel>
    );
}


export const LightCompactWidgetData: WidgetStoreItem = {

    id: "lightCompact",

    component: LightCompactWidget,

    get name() { return i18n.t("dashboards.widgets.lightCompact.name") },

    get description() { return i18n.t("dashboards.widgets.lightCompact.description") },

    settings: [

        {
            data_name: "title",
            type: TypeFieldWidget.TEXT,
            sourse: "manula",
            readonly: true,
            get lable() { return i18n.t("dashboards.fields.title") },
            get default() { return i18n.t("dashboards.widgets.lightCompact.titleDefault") },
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