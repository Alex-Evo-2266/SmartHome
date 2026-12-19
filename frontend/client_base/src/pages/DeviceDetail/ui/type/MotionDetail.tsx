
import { HISTORY_START } from "@src/entites/devices/consts"
import { ContentBox } from "alex-evo-sh-ui-kit"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"

import { DetailDeviceTemplate } from "./Temlate.DetailPage"
import { useGetBinaryField, useGetNumberField } from "../../../../entites/devices"
import { FieldHistory } from "../../../../entites/devices/models/history"
import { DeviceField } from "../../../../widgets/DeviceCard/ui/fields"
import { getFieldHistory } from "../../helpers/getFieldHistory"
import { useDeviceHistory } from "../../hooks/history.hook"
import { DeviceDetailProps } from "../../models/props"

import "./MotionDetail.scss"
import { BatteryLevel } from "@src/shared/ui/BatteryLevel/BatteryLevel"

const historyStartDate = new Date(HISTORY_START)

/**
 * Схематичное изображение датчика движения.
 */
const MotionVisual: React.FC<{ active: boolean }> = ({ active }) => {
    return (
        <svg
            className={`motion-visual-icon ${active ? "motion-visual-icon--active" : ""}`}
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

            {/* Линза датчика */}
            <circle
                cx="90"
                cy="90"
                r="37"
                fill="var(--Primary-color)"
                fillOpacity={active ? "0.25" : "0.09"}
                stroke="var(--Primary-color)"
                strokeWidth="2.5"
            />

            {/* Сегменты линзы */}
            <path
                d="M53 90H127M90 53V127M64 64L116 116M116 64L64 116"
                stroke="var(--Primary-color)"
                strokeWidth="1.5"
                strokeOpacity="0.5"
            />

            {/* Волны движения */}
            {active && (
                <>
                    <path
                        d="M36 66C30 76 30 104 36 114"
                        stroke="var(--Primary-color)"
                        strokeWidth="3"
                        strokeLinecap="round"
                    />
                    <path
                        d="M144 66C150 76 150 104 144 114"
                        stroke="var(--Primary-color)"
                        strokeWidth="3"
                        strokeLinecap="round"
                    />
                </>
            )}

            {/* Индикатор состояния */}
            <circle
                cx="90"
                cy="90"
                r="4"
                fill={active ? "var(--Primary-color)" : "var(--Outline-color)"}
            />
        </svg>
    )
}

export const MotionDetail: React.FC<DeviceDetailProps> = ({
    device,
    onEdit
}) => {

    const { t } = useTranslation()

    const {
        fieldValue: motionValue,
        field: motion
    } = useGetBinaryField(device, "motion")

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
            getFieldHistory(history, motion?.id ?? null),
            getFieldHistory(history, battery?.id ?? null),
        ].filter((item): item is FieldHistory => !!item)
    }, [history, motion, battery, loading])

    const usedField = useMemo(
        () =>
            [motion?.id, battery?.id].filter(
                (item): item is NonNullable<typeof item> =>
                    item !== null && item !== undefined
            ),
        [motion, battery]
    )

    const notUsedField = useMemo(
        () =>
            device.fields?.filter(
                item => !usedField.includes(item.id)
            ) ?? [],
        [device.fields, usedField]
    )

    const isActive = !!motionValue

    return (
        <DetailDeviceTemplate
            device={device}
            onEdit={onEdit}
            diagrams={historyFields}
            imageControl={
                <div className="motion-visual">
                    <MotionVisual active={isActive} />

                    <div className="motion-visual__value">
                        <span
                            className={`motion-visual__number ${
                                isActive ? "motion-visual__number--active" : ""
                            }`}
                        >
                            {motionValue == null
                                ? "—"
                                : isActive
                                    ? t("devices.motionDetected")
                                    : t("devices.noMotion")}
                        </span>
                    </div>

                    <span className="motion-visual__description">
                        {t("deviceTypes.MOTION")}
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
            <div className="scenario-button-controls">
                {motion && !motion.read_only && (
                    <ContentBox label={t("devices.control")}>
                        <DeviceField
                            deviceName={device.system_name}
                            field={motion}
                        />
                    </ContentBox>
                )}
                {
                    battery && <BatteryLevel value={batteryValue} />
                }
            </div>

        </DetailDeviceTemplate>
    )
}
