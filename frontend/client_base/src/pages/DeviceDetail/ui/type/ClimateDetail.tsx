
import { HISTORY_START } from "@src/entites/devices/consts"
import { ContentBox, Range, Switch } from "alex-evo-sh-ui-kit"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"

import { DetailDeviceTemplate } from "./Temlate.DetailPage"
import { useGetBinaryField, useGetNumberField } from "../../../../entites/devices"
import { FieldHistory } from "../../../../entites/devices/models/history"
import { useDebounce } from "../../../../shared"
import { BatteryLevel } from "../../../../shared/ui/BatteryLevel/BatteryLevel"
import { DeviceField } from "../../../../widgets/DeviceCard/ui/fields"
import { getFieldHistory } from "../../helpers/getFieldHistory"
import { useDeviceHistory } from "../../hooks/history.hook"
import { DeviceDetailProps } from "../../models/props"

import "./ClimateDetail.scss"

const historyStartDate = new Date(HISTORY_START)

/**
 * Схематичное изображение термостата.
 */
const ThermostatVisual: React.FC<{
    heating: boolean
    cooling: boolean
}> = ({ heating, cooling }) => {
    return (
        <svg
            className={`climate-thermostat-icon ${heating ? "climate-thermostat-icon--heat" : ""} ${cooling ? "climate-thermostat-icon--cool" : ""}`}
            viewBox="0 0 180 180"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            {/* Корпус */}
            <circle
                cx="90"
                cy="90"
                r="72"
                fill="var(--Surface-container-high-color)"
                stroke="var(--Outline-color)"
                strokeWidth="2"
            />

            {/* Дисплей */}
            <circle
                cx="90"
                cy="90"
                r="56"
                fill="var(--Surface-container-color)"
                stroke="var(--Outline-color)"
                strokeOpacity="0.5"
            />

            {/* Индикатор нагрева */}
            {heating && (
                <path
                    d="M90 42C90 42 78 56 78 66C78 73 83 78 90 78C97 78 102 73 102 66C102 56 90 42 90 42Z"
                    fill="var(--Error-color)"
                    fillOpacity="0.8"
                />
            )}

            {/* Индикатор охлаждения */}
            {cooling && (
                <path
                    d="M90 138C90 138 78 124 78 114C78 107 83 102 90 102C97 102 102 107 102 114C102 124 90 138 90 138Z"
                    fill="var(--Primary-color)"
                    fillOpacity="0.8"
                />
            )}

            {/* Метки шкалы */}
            <path
                d="M90 18V26M90 154V162M18 90H26M154 90H162"
                stroke="var(--Outline-color)"
                strokeWidth="3"
                strokeLinecap="round"
            />

            {/* Центральный элемент */}
            <circle
                cx="90"
                cy="90"
                r="8"
                fill="var(--Primary-color)"
                fillOpacity="0.2"
                stroke="var(--Primary-color)"
                strokeWidth="2"
            />
        </svg>
    )
}

export const ClimateDetail: React.FC<DeviceDetailProps> = ({
    device,
    onEdit
}) => {

    const { t, i18n } = useTranslation()

    const {
        fieldValue: tempValue,
        updateFieldState: updateTemp,
        field: temp
    } = useGetNumberField(device, "temp")

    const {
        fieldValue: heatValue,
        updateFieldState: updateHeat,
        field: heat
    } = useGetBinaryField(device, "heat")

    const {
        fieldValue: coolValue,
        updateFieldState: updateCool,
        field: cool
    } = useGetBinaryField(device, "cool")

    const {
        field: battery,
        fieldValue: batteryValue
    } = useGetNumberField(device, "battery")

    const debouncedTempSend = useDebounce(updateTemp, 300)

    const { history, loading } = useDeviceHistory(
        device.system_name,
        historyStartDate.toISOString()
    )

    const historyFields = useMemo<FieldHistory[]>(() => {
        if (loading) return []

        return [
            getFieldHistory(history, temp?.id ?? null),
            getFieldHistory(history, heat?.id ?? null),
            getFieldHistory(history, cool?.id ?? null)
        ].filter((item): item is FieldHistory => !!item)
    }, [history, temp, heat, cool, loading])

    const usedField = useMemo(() => [
        temp?.id,
        heat?.id,
        cool?.id,
        battery?.id
    ].filter(item => item != null), [temp, heat, cool, battery])

    const notUsedField = useMemo(
        () => device.fields?.filter(item => !usedField.includes(item.id)) ?? [],
        [device.fields, usedField]
    )

    const formattedTemp = useMemo(() => {
        if (tempValue === null || tempValue === undefined) return "—"

        const value = Number(tempValue)

        return Number.isFinite(value)
            ? value.toLocaleString(i18n.language, { maximumFractionDigits: 1 })
            : "—"
    }, [tempValue, i18n.language])

    return (
        <DetailDeviceTemplate
            device={device}
            onEdit={onEdit}
            diagrams={historyFields}
            imageControl={
                <div className="climate-visual">
                    <ThermostatVisual
                        heating={!!heatValue}
                        cooling={!!coolValue}
                    />

                    <div className="climate-visual__value">
                        <span className="climate-visual__number">
                            {formattedTemp}
                        </span>
                        <span className="climate-visual__unit">°C</span>
                    </div>

                    <span className="climate-visual__description">
                        {t("devices.currentTemperature")}
                    </span>
                </div>
            }
            rightPanel={
                notUsedField.length > 0 && (
                    <ContentBox
                        label={t("devices.other")}
                        collapsible
                        defaultVisible
                    >
                        {notUsedField.map(item => (
                            <DeviceField
                                deviceName={device.system_name}
                                field={item}
                                key={`${device.system_name}-field-${item.id}`}
                            />
                        ))}
                    </ContentBox>
                )
            }
        >
            <div className="main-control">
                <ContentBox label={t("devices.control")}>
                    {temp && !temp.read_only && (
                        <div className="climate-detail__control">
                            <div className="climate-detail__control-header">
                                <span className="climate-detail__control-label">
                                    {t("devices.targetTemperature")}
                                </span>

                                <span className="climate-detail__control-value">
                                    {formattedTemp} °C
                                </span>
                            </div>

                            <Range
                                className="range-light"
                                strokeWidth="50px"
                                colorBg="var(--Surface-container-high-color)"
                                max={temp.high != null ? Number(temp.high) : 100}
                                min={temp.low != null ? Number(temp.low) : 0}
                                value={tempValue ?? undefined}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                    debouncedTempSend(Number(e.target.value))
                                }
                            />
                        </div>
                    )}

                    <div className="climate-detail__modes">
                        {heat && !heat.read_only && (
                            <div className="climate-detail__mode">
                                <span className="climate-detail__control-label">
                                    {t("deviceFields.heat")}
                                </span>

                                <Switch
                                    className="control-switch-state"
                                    size="small"
                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                        updateHeat(e.target.checked)
                                    }
                                    checked={!!heatValue}
                                />
                            </div>
                        )}

                        {cool && !cool.read_only && (
                            <div className="climate-detail__mode">
                                <span className="climate-detail__control-label">
                                    {t("deviceFields.cool")}
                                </span>

                                <Switch
                                    className="control-switch-state"
                                    size="small"
                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                        updateCool(e.target.checked)
                                    }
                                    checked={!!coolValue}
                                />
                            </div>
                        )}
                    </div>
                </ContentBox>

                <BatteryLevel value={batteryValue} />
            </div>

        </DetailDeviceTemplate>
    )
}
