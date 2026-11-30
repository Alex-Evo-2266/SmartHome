// widgets/light/LightControlWidget.tsx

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


export function LightControlWidget({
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
        updateBrightness,
    } = useLightData(widget.data?.dev);

    return (
        <Panel style={{minWidth: "250px"}}>

            <div className="light-control">

                <div className="light-control__header">

                    <div className="light-control__device">

                        <div className="light-control__icon">
                            💡
                        </div>

                        <div>
                            <div className="light-control__title">
                                {title}
                            </div>

                            <div className="light-control__status">
                                {powerValue
                                    ? `● ${t("deviceStates.on")}`
                                    : `● ${t("deviceStates.off")}`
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


                <div className="light-control__brightness">

                    <div className="light-control__brightness-header">
                        <span>
                            {t("deviceFields.brightness")}
                        </span>

                        <b>
                            {Math.round(brightnessValue)}%
                        </b>
                    </div>

                    <input
                        type="range"
                        min={0}
                        max={100}
                        value={brightnessValue}
                        disabled={!powerValue}
                        onChange={e =>
                            updateBrightness(
                                Number(e.target.value)
                            )
                        }
                    />

                </div>

            </div>

        </Panel>
    );
}


export const LightControlWidgetData: WidgetStoreItem = {

    id: "lightControl",

    component: LightControlWidget,

    get name() { return i18n.t("dashboards.widgets.lightControl.name") },

    get description() { return i18n.t("dashboards.widgets.lightControl.description") },

    settings: [

        {
            data_name: "title",
            type: TypeFieldWidget.TEXT,
            sourse: "manula",
            readonly: true,
            get lable() { return i18n.t("dashboards.fields.title") },
            get default() { return i18n.t("dashboards.widgets.lightControl.titleDefault") },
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