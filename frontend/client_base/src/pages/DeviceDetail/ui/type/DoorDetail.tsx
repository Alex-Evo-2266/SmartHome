
import { HISTORY_START } from "@src/entites/devices/consts"
import { ContentBox } from "alex-evo-sh-ui-kit"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"

import { DetailDeviceTemplate } from "./Temlate.DetailPage"
import { useGetBinaryField } from "../../../../entites/devices"
import { FieldHistory } from "../../../../entites/devices/models/history"
import { DeviceField } from "../../../../widgets/DeviceCard/ui/fields"
import { getFieldHistory } from "../../helpers/getFieldHistory"
import { useDeviceHistory } from "../../hooks/history.hook"
import { DeviceDetailProps } from "../../models/props"

import "./ContactSensorDetail.scss"

const historyStartDate = new Date(HISTORY_START)

/**
 * Схематичное изображение двери с датчиком открытия.
 */
const DoorVisual: React.FC<{ open: boolean }> = ({ open }) => {
    return (
        <svg
            className={`contact-sensor-visual-icon ${open ? "contact-sensor-visual-icon--open" : ""}`}
            viewBox="0 0 180 180"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            {/* Стена */}
            <rect
                x="8"
                y="8"
                width="164"
                height="164"
                rx="19"
                fill="var(--Surface-container-high-color)"
                stroke="var(--Outline-color)"
                strokeWidth="1.5"
            />

            {/* Дверной проём */}
            <rect
                x="55"
                y="25"
                width="70"
                height="130"
                rx="4"
                fill="var(--Surface-container-color)"
                stroke="var(--Outline-color)"
                strokeWidth="2"
            />

            {/* Дверное полотно */}
            <g
                style={{
                    transform: open ? "translateX(8px) scaleX(0.85)" : "translateX(0px) scaleX(1)",
                    transformOrigin: "60px 90px",
                    transition: "transform 0.3s ease"
                }}
            >
                <rect
                    x="60"
                    y="30"
                    width="60"
                    height="120"
                    rx="3"
                    fill="var(--Primary-color)"
                    fillOpacity={open ? "0.2" : "0.1"}
                    stroke="var(--Primary-color)"
                    strokeWidth="2"
                />

                {/* Ручка */}
                <circle
                    cx="112"
                    cy="92"
                    r="4"
                    fill="var(--Outline-color)"
                />
            </g>

            {/* Датчик открытия */}
            <rect
                x="49"
                y="21"
                width="18"
                height="8"
                rx="3"
                fill={open ? "var(--Error-color)" : "var(--Success-color)"}
                fillOpacity="0.85"
            />
        </svg>
    )
}

export const DoorDetail: React.FC<DeviceDetailProps> = ({
    device,
    onEdit
}) => {

    const { t } = useTranslation()

    const {
        fieldValue: stateValue,
        field: state
    } = useGetBinaryField(device, "state")

    const { history, loading } = useDeviceHistory(
        device.system_name,
        historyStartDate.toISOString()
    )

    const historyFields = useMemo<FieldHistory[]>(() => {
        if (loading || !state) return []

        const fieldHistory = getFieldHistory(history, state.id ?? null)

        return fieldHistory ? [fieldHistory] : []
    }, [history, state, loading])

    const notUsedField = useMemo(
        () => device.fields?.filter(item => item.id !== state?.id) ?? [],
        [device.fields, state]
    )

    const isOpen = !!stateValue

    return (
        <DetailDeviceTemplate
            device={device}
            onEdit={onEdit}
            diagrams={historyFields}
            imageControl={
                <div className="contact-sensor-visual">
                    <DoorVisual open={isOpen} />

                    <div className="contact-sensor-visual__value">
                        <span
                            className={`contact-sensor-visual__number ${
                                isOpen
                                    ? "contact-sensor-visual__number--open"
                                    : "contact-sensor-visual__number--closed"
                            }`}
                        >
                            {stateValue == null
                                ? "—"
                                : isOpen
                                    ? t("deviceStates.open")
                                    : t("deviceStates.closed")}
                        </span>
                    </div>

                    <span className="contact-sensor-visual__description">
                        {t("deviceTypes.DOOR")}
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
                {state && !state.read_only && (
                    <ContentBox label={t("devices.control")}>
                        <DeviceField
                            deviceName={device.system_name}
                            field={state}
                        />
                    </ContentBox>
                )}
            </div>

        </DetailDeviceTemplate>
    )
}
