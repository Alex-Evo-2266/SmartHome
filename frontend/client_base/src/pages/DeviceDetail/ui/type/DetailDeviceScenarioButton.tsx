
import { ContentBox } from "alex-evo-sh-ui-kit"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"

import { useGetEnumField } from "@src/entites/devices/hooks/getField.hook"
import { useGetNumberField } from "@src/entites/devices"
import { HISTORY_START } from "@src/entites/devices/consts"
import { FieldHistory } from "@src/entites/devices/models/history"
import { DeviceField } from "@src/widgets/DeviceCard/ui/fields"

import { ActionStatus } from "@src/shared/ui/ActionStatus/ActionStatus"

import { DetailDeviceTemplate } from "./Temlate.DetailPage"
import { getFieldHistory } from "../../helpers/getFieldHistory"
import { useDeviceHistory } from "../../hooks/history.hook"
import { DeviceDetailProps } from "../../models/props"

import "./DetailDeviceScenarioButton.scss"
import { BatteryLevel } from "@src/shared/ui/BatteryLevel/BatteryLevel"

const historyStartDate = new Date(HISTORY_START)

const ScenarioButtonVisual: React.FC = () => {
    const { t } = useTranslation()
    return (
        <div className="scenario-button-visual">
            <div className="scenario-button-visual__body">
                <div className="scenario-button-visual__button">
                    <div className="scenario-button-visual__button-inner" />
                </div>
            </div>

            <span className="scenario-button-visual__label">
                {t("deviceTypes.SCENARIO_BUTTON")}
            </span>
        </div>
    )
}

export const DetailDeviceScenarioButton: React.FC<DeviceDetailProps> = ({
    device,
    onEdit,
}) => {
    const { t } = useTranslation()
    const {
        field: action,
        fieldValue: actionValue,
    } = useGetEnumField(device, "action")

    const {
        field: battery,
        fieldValue: batteryValue,
    } = useGetNumberField(device, "battery")

    const { history, loading } = useDeviceHistory(
        device.system_name,
        historyStartDate.toISOString()
    )

    const historyFields = useMemo<FieldHistory[]>(() => {
        if (loading) return []

        return [
            getFieldHistory(history, action?.id ?? null),
            getFieldHistory(history, battery?.id ?? null),
        ].filter((item): item is FieldHistory => !!item)
    }, [history, action, battery, loading])

    const usedField = useMemo(
        () =>
            [action?.id, battery?.id].filter(
                (item): item is NonNullable<typeof item> =>
                    item !== null && item !== undefined
            ),
        [action, battery]
    )

    const notUsedField = useMemo(
        () =>
            device.fields?.filter(
                item => !usedField.includes(item.id)
            ) ?? [],
        [device.fields, usedField]
    )

    console.log(actionValue, batteryValue, action)

    return (
        <DetailDeviceTemplate
            device={device}
            onEdit={onEdit}
            diagrams={historyFields}
            imageControl={<ScenarioButtonVisual />}
        >
            <div className="scenario-button-controls">
                {
                   action && <ActionStatus value={actionValue} />
                }
                <BatteryLevel value={batteryValue} />
            </div>

            {notUsedField.length > 0 && (
                <ContentBox label={t("devices.other")} collapsible defaultVisible>
                    {notUsedField.map((item, index) => (
                        <DeviceField
                            deviceName={device.system_name}
                            field={item}
                            key={`${device.system_name}-field-${index}`}
                        />
                    ))}
                </ContentBox>
            )}
        </DetailDeviceTemplate>
    )
}
