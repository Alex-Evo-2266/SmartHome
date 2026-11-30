
import { ContentBox } from "alex-evo-sh-ui-kit"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"

import { DetailDeviceTemplate } from "./Temlate.DetailPage"
import { FieldHistory } from "../../../../entites/devices/models/history"
import { useGetNumberField } from "../../../../entites/devices"
import { DeviceField } from "../../../../widgets/DeviceCard/ui/fields"
import { getFieldHistory } from "../../helpers/getFieldHistory"
import { useDeviceHistory } from "../../hooks/history.hook"
import { DeviceDetailProps } from "../../models/props"

import "./IlluminanceDetail.scss"
import { HISTORY_START } from "@src/entites/devices/consts"

const historyStartDate = new Date(HISTORY_START)

/**
 * Схематичное изображение датчика освещённости.
 */

const IlluminanceSensor: React.FC = () => {
    return (
        <svg
            className="illuminance-sensor-icon"
            viewBox="0 0 180 180"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            {/* Корпус */}
            <rect
                x="23"
                y="23"
                width="134"
                height="134"
                rx="36"
                fill="var(--Surface-container-high-color)"
                stroke="var(--Outline-color)"
                strokeWidth="2"
            />

            {/* Внутренняя площадка */}
            <rect
                x="37"
                y="37"
                width="106"
                height="106"
                rx="29"
                fill="var(--Surface-container-color)"
                stroke="var(--Outline-color)"
                strokeOpacity="0.5"
            />

            {/* Оптическое окно / стекло */}
            <circle
                cx="90"
                cy="90"
                r="37"
                fill="var(--Primary-color)"
                fillOpacity="0.09"
                stroke="var(--Primary-color)"
                strokeWidth="2.5"
            />

            {/* Подложка под стеклом */}
            <circle
                cx="90"
                cy="90"
                r="29"
                fill="var(--Primary-color)"
                fillOpacity="0.08"
            />

            {/* Фоточувствительный элемент */}
            <rect
                x="77"
                y="77"
                width="26"
                height="26"
                rx="7"
                fill="var(--Surface-container-high-color)"
                stroke="var(--Primary-color)"
                strokeWidth="2"
            />

            {/* Чувствительная поверхность */}
            <rect
                x="83"
                y="83"
                width="14"
                height="14"
                rx="4"
                fill="var(--Primary-color)"
                fillOpacity="0.2"
            />

            <circle
                cx="90"
                cy="90"
                r="3.5"
                fill="var(--Primary-color)"
            />

            {/* Отражение на стекле */}
            <path
                d="M67 75C70 63 81 56 92 56"
                stroke="white"
                strokeWidth="4"
                strokeLinecap="round"
                opacity="0.8"
            />

            <path
                d="M65 85C66 81 68 78 71 75"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.5"
            />

            {/* Крепёжные элементы */}
            <circle
                cx="47"
                cy="47"
                r="3"
                fill="var(--Outline-color)"
                opacity="0.5"
            />
            <circle
                cx="133"
                cy="47"
                r="3"
                fill="var(--Outline-color)"
                opacity="0.5"
            />
            <circle
                cx="47"
                cy="133"
                r="3"
                fill="var(--Outline-color)"
                opacity="0.5"
            />
            <circle
                cx="133"
                cy="133"
                r="3"
                fill="var(--Outline-color)"
                opacity="0.5"
            />

            {/* Индикатор работы */}
            <circle
                cx="90"
                cy="126"
                r="3"
                fill="var(--Primary-color)"
            />
        </svg>
    )
}


export const DetailDeviceIlluminance: React.FC<DeviceDetailProps> = ({
    device,
    onEdit
}) => {

    const { t, i18n } = useTranslation()

    const {
        fieldValue: lumValue,
        field: lum
    } = useGetNumberField(device, "lum")

    const {
        field: battery
    } = useGetNumberField(device, "battery")

    const {
        history,
        loading
    } = useDeviceHistory(
        device.system_name,
        historyStartDate.toISOString()
    )

    // История освещённости
    const historyFields = useMemo<FieldHistory[]>(() => {
        if (loading || !lum) return []

        const fieldHistory = getFieldHistory(
            history,
            lum.id ?? null
        )

        return fieldHistory ? [fieldHistory] : []
    }, [history, lum, loading])


    // Поля, которые не используются основным интерфейсом
    const notUsedField = useMemo(() => {
        return device.fields?.filter(
            item =>  ![battery?.id, lum?.id].includes(item.id)
        ) ?? []
    }, [device.fields, lum, battery])

    const formattedValue = useMemo(() => {
        if (lumValue === null || lumValue === undefined) {
            return "—"
        }

        const value = Number(lumValue)

        if (!Number.isFinite(value)) {
            return "—"
        }

        return value.toLocaleString(i18n.language, {
            maximumFractionDigits: 1
        })
    }, [lumValue, i18n.language])

    return (
        <DetailDeviceTemplate
            device={device}
            onEdit={onEdit}
            diagrams={historyFields}
            rightPanel={
                notUsedField.length > 0 &&
                <ContentBox
                    label={t("devices.other")}
                    collapsible
                    defaultVisible
                >
                    {
                        notUsedField.map(item => (
                            <DeviceField
                                deviceName={device.system_name}
                                field={item}
                                key={`${device.system_name}-field-${item.id}`}
                            />
                        ))
                    }
                </ContentBox>
            }
            imageControl={
                <div className="illuminance-visual">
                    <IlluminanceSensor />

                    <div className="illuminance-value">
                        <span className="illuminance-value__number">
                            {formattedValue}
                        </span>

                        <span className="illuminance-value__unit">
                            lx
                        </span>
                    </div>

                    <span className="illuminance-value__description">
                        {t("deviceFields.illuminance")}
                    </span>
                </div>
            }
        >
            {
                battery &&
                <ContentBox label="">
                    <DeviceField
                        deviceName={device.system_name}
                        field={battery}
                    />
                </ContentBox>
                
            }
        </DetailDeviceTemplate>
    )
}
