
import { ContentBox, Range } from "alex-evo-sh-ui-kit"
import { useCallback, useMemo } from "react"
import { useTranslation } from "react-i18next"

import { DetailDeviceTemplate } from "./Temlate.DetailPage"
import { FieldHistory } from "../../../../entites/devices/models/history"
import { useGetBinaryField, useGetNumberField } from "../../../../entites/devices"
import { useDebounce } from "../../../../shared"
import { kelvinCSSGradient } from "../../../../shared/lib/helpers/tempColor"
import ColorWheel from "../../../../shared/ui/Color/Palitra"
import { DeviceField } from "../../../../widgets/DeviceCard/ui/fields"
import { getFieldHistory } from "../../helpers/getFieldHistory"
import { useDeviceHistory } from "../../hooks/history.hook"
import { DeviceDetailProps } from "../../models/props"

import "./LightDetail.scss"
import { HISTORY_START } from "@src/entites/devices/consts"

const historyStartDate = new Date(HISTORY_START)


const kelvinToRGB = (kelvin: number): string => {
    const temperature = Math.min(40000, Math.max(1000, kelvin)) / 100

    let red: number
    let green: number
    let blue: number

    if (temperature <= 66) {
        red = 255
        green = 99.4708025861 * Math.log(temperature) - 161.1195681661
        blue = temperature <= 19
            ? 0
            : 138.5177312231 * Math.log(temperature - 10) - 305.0447927307
    } else {
        red = 329.698727446 * Math.pow(temperature - 60, -0.1332047592)
        green = 288.1221695283 * Math.pow(temperature - 60, -0.0755148492)
        blue = 255
    }

    const r = Math.round(Math.min(255, Math.max(0, red)))
    const g = Math.round(Math.min(255, Math.max(0, green)))
    const b = Math.round(Math.min(255, Math.max(0, blue)))

    return `rgb(${r}, ${g}, ${b})`
}


/**
 * Схематичное изображение умной лампы.
 */

const LightBulb: React.FC<{
    status: boolean
    lightColor: string
}> = ({ status, lightColor }) => {
    return (
        <svg
            className={`light-bulb-icon ${status ? "light-bulb-icon--on" : ""}`}
            viewBox="0 0 180 180"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            {/* Свечение */}
            {status && (
                <>
                    <circle
                        cx="90"
                        cy="76"
                        r="65"
                        fill={lightColor}
                        fillOpacity="0.12"
                    />
                    <circle
                        cx="90"
                        cy="76"
                        r="49"
                        fill={lightColor}
                        fillOpacity="0.2"
                    />
                </>
            )}

            {/* Колба лампы */}
            <path
                d="M90 17C61 17 39 39 39 67C39 86 48 99 60 112C67 120 70 128 70 136H110C110 128 113 120 120 112C132 99 141 86 141 67C141 39 119 17 90 17Z"
                fill={status ? lightColor : "var(--Surface-container-high-color)"}
                fillOpacity={status ? "0.3" : "1"}
                stroke="var(--Primary-color)"
                strokeWidth="3"
                strokeLinejoin="round"
            />

            {/* Внутренняя нить накаливания */}
            <path
                d="M76 87L83 97L90 87L97 97L104 87"
                stroke={status ? lightColor : "var(--Primary-color)"}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
            />

            {/* Контактные элементы */}
            <path
                d="M70 136H110M72 145H108M76 154H104"
                stroke="var(--Outline-color)"
                strokeWidth="4"
                strokeLinecap="round"
            />

            <path
                d="M80 163H100"
                stroke="var(--Outline-color)"
                strokeWidth="5"
                strokeLinecap="round"
            />

            {/* Отражение на колбе */}
            <path
                d="M57 64C58 45 72 32 89 30"
                stroke="white"
                strokeWidth="4"
                strokeLinecap="round"
                opacity="0.7"
            />

            {/* Индикатор состояния */}
            <circle
                cx="90"
                cy="76"
                r="5"
                fill={status ? lightColor : "var(--Outline-color)"}
            />
        </svg>
    )
}


export const DetailDeviceLight: React.FC<DeviceDetailProps> = ({
    device,
    onEdit
}) => {

    const { t } = useTranslation()

    const {
        fieldValue: powerValue,
        updateFieldState: updateFieldPower,
        field: power
    } = useGetBinaryField(device, "power")

    const {
        field: mode
    } = useGetBinaryField(device, "mode")

    const {
        fieldValue: brightnessValue,
        updateFieldState: updateFieldBrightness,
        field: brightness
    } = useGetNumberField(device, "brightness")

    const {
        fieldValue: tempVal,
        updateFieldState: updateTemp,
        field: temp
    } = useGetNumberField(device, "temp")

    const {
        fieldValue: colorVal,
        updateFieldState: updateColor,
        field: color
    } = useGetNumberField(device, "color")

    const {
        fieldValue: satVal,
        updateFieldState: updateSat,
        field: sat
    } = useGetNumberField(device, "sat")

    const lightColor = useMemo(
        () => kelvinToRGB(Number(tempVal) || 4000),
        [tempVal]
    )   

    const debouncedBrightnessSend = useDebounce(updateFieldBrightness, 300)
    const debouncedTempSend = useDebounce(updateTemp, 300)

    const { history, loading } = useDeviceHistory(
        device.system_name,
        historyStartDate.toISOString()
    )

    const historyFields = useMemo<FieldHistory[]>(() => {
        if (loading) return []

        return [
            getFieldHistory(history, power?.id ?? null),
            getFieldHistory(history, brightness?.id ?? null),
            getFieldHistory(history, temp?.id ?? null),
            getFieldHistory(history, mode?.id ?? null)
        ].filter((item): item is FieldHistory => !!item)
    }, [history, power, brightness, temp, loading, mode])

    const usedField = useMemo(() => {
        const fields = [
            power?.id,
            brightness?.id,
            temp?.id,
            mode?.id
        ].filter((item): item is string => item != null)

        if (color && sat) {
            fields.push(color.id, sat.id)
        }

        return fields
    }, [power, brightness, temp, color, sat, mode])

    const notUsedField = useMemo(
        () => device.fields?.filter(item => !usedField.includes(item.id)) ?? [],
        [device.fields, usedField]
    )

    const setColor = useCallback((color: string, sat: string) => {
        updateColor(Number(color))
        updateSat(Number(sat))
    }, [updateColor, updateSat])

    const formattedBrightness = useMemo(() => {
        if (brightnessValue == null) return "—"

        const value = Number(brightnessValue)

        return Number.isFinite(value)
            ? value.toLocaleString("ru-RU", { maximumFractionDigits: 1 })
            : "—"
    }, [brightnessValue])

    return (
        <DetailDeviceTemplate
            device={device}
            onEdit={onEdit}
            diagrams={historyFields}
            rightPanel={notUsedField.length > 0 && (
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
            )}
            imageControl={
                <div className="light-visual">
                    <button
                        type="button"
                        className="light-visual__button"
                        onClick={() => updateFieldPower(!powerValue)}
                        aria-label={powerValue ? t("devices.turnOffLamp") : t("devices.turnOnLamp")}
                    >
                        <LightBulb status={!!powerValue} lightColor={lightColor}/>
                    </button>
                {
                    brightness &&
                    <div className="light-visual__value">
                        <span className="light-visual__number">
                            {formattedBrightness}
                        </span>
                        <span className="light-visual__unit">%</span>
                    </div>
                }

                    <span className="light-visual__description">
                        {powerValue ? t("devices.lampOn") : t("devices.lampOff")}
                    </span>
                </div>
            }
        >
            <div className="main-control">
                {brightness && (
                    <div className="range-light-container">
                        <Range
                            className="range-light"
                            strokeWidth="50px"
                            colorBg="var(--Surface-container-high-color)"
                            max={brightness.high != null ? Number(brightness.high) : 100}
                            min={brightness.low != null ? Number(brightness.low) : 0}
                            value={brightnessValue ?? undefined}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                debouncedBrightnessSend(Number(e.target.value))
                            }
                        />
                    </div>
                )}

                {temp && (
                    <div className="range-light-container">
                        <Range
                            colorRange="var(--Surface-container-high-color)"
                            strokeWidth="50px"
                            className="range-light"
                            styleTrack="point"
                            max={temp.high != null ? Number(temp.high) : 100}
                            min={temp.low != null ? Number(temp.low) : 0}
                            value={tempVal ?? undefined}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                debouncedTempSend(Number(e.target.value))
                            }
                            colorBg={kelvinCSSGradient(
                                temp.high != null ? Number(temp.high) : 10000,
                                temp.low != null ? Number(temp.low) : 2000,
                                10,
                                "to right"
                            )}
                        />
                    </div>
                )}

                {color && sat && (
                    <div className="color-container">
                        <ColorWheel
                            color={colorVal?.toString() ?? "0"}
                            sat={satVal?.toString() ?? "0"}
                            onChange={setColor}
                        />
                    </div>
                )}
                {
                    mode && <DeviceField
                        deviceName={device.system_name}
                        field={mode}
                    />
                }
            </div>

        </DetailDeviceTemplate>
    )
}
