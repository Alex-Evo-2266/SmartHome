
import { ContentBox } from "alex-evo-sh-ui-kit"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"

import { DetailDeviceTemplate } from "./Temlate.DetailPage"
import { FieldHistory } from "../../../../entites/devices/models/history"
import { useGetBinaryField } from "../../../../entites/devices"
import { useGetEnumField } from "../../../../entites/devices/hooks/getField.hook"
import { SwitchBtnProps } from "../../../../shared/ui/Switch/Switch"
import { DeviceField } from "../../../../widgets/DeviceCard/ui/fields"
import { getFieldHistory } from "../../helpers/getFieldHistory"
import { useDeviceHistory } from "../../hooks/history.hook"
import { DeviceDetailProps } from "../../models/props"

import "./SwitchDetail.scss"
import { HISTORY_START } from "@src/entites/devices/consts"
import { ActionStatus } from "@src/shared/ui/ActionStatus/ActionStatus"

const historyStartDate = new Date(HISTORY_START)

/**
 * Схематичное изображение настенного выключателя.
 */




const SwitchVisual: React.FC<{
    btns: SwitchBtnProps[]
}> = ({ btns }) => {
    const { t } = useTranslation()
    const count = btns.length

    const panelX = 19
    const panelY = 19
    const panelWidth = 142
    const panelHeight = 142
    const keyWidth = panelWidth / Math.max(count, 1)

    return (
        <svg
            className="switch-visual-icon"
            viewBox="0 0 180 180"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            {/* Общая рамка */}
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

            {/* Общая лицевая панель */}
            <rect
                x={panelX}
                y={panelY}
                width={panelWidth}
                height={panelHeight}
                rx="12"
                fill="var(--Surface-container-color)"
                stroke="var(--Outline-color)"
                strokeOpacity="0.35"
            />

            {/* Клавиши */}
            {btns.map((btn, index) => {
                const x = panelX + index * keyWidth

                return (
                    <g
                        key={btn.name}
                        className="switch-visual-icon__key"
                        role="button"
                        tabIndex={0}
                        aria-label={t("devices.toggleChannel", { number: index + 1 })}
                        aria-pressed={btn.value}
                        onClick={() => btn.onChange(!btn.value)}
                        onKeyDown={event => {
                            if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault()
                                btn.onChange(!btn.value)
                            }
                        }}
                    >
                        {/* Поверхность клавиши */}
                        <rect
                            x={x}
                            y={panelY}
                            width={keyWidth}
                            height={panelHeight}
                            fill={
                                btn.value
                                    ? "var(--Primary-color)"
                                    : "var(--Surface-container-color)"
                            }
                            fillOpacity={btn.value ? "0.18" : "0.001"}
                        />

                        {/* Индикатор состояния */}
                        <circle
                            cx={x + keyWidth / 2}
                            cy={panelY + panelHeight / 2}
                            r="4"
                            fill={
                                btn.value
                                    ? "var(--Primary-color)"
                                    : "var(--Outline-color)"
                            }
                        />
                    </g>
                )
            })}

            {/* Разделители между клавишами */}
            {btns.slice(1).map((btn, index) => {
                const x = panelX + (index + 1) * keyWidth

                return (
                    <line
                        key={btn.name}
                        x1={x}
                        y1={panelY + 5}
                        x2={x}
                        y2={panelY + panelHeight - 5}
                        stroke="var(--Outline-color)"
                        strokeWidth="1"
                        opacity="0.45"
                        pointerEvents="none"
                    />
                )
            })}

            {/* Контур общей панели поверх клавиш */}
            <rect
                x={panelX}
                y={panelY}
                width={panelWidth}
                height={panelHeight}
                rx="12"
                stroke="var(--Outline-color)"
                strokeOpacity="0.35"
                pointerEvents="none"
            />
        </svg>
    )
}



export const DetailDeviceSwitch: React.FC<DeviceDetailProps> = ({
    device,
    onEdit
}) => {

    const { t } = useTranslation()

    const {
        fieldValue: state1Value,
        updateFieldState: updateState1,
        field: state1
    } = useGetBinaryField(device, "state1")

    const {
        fieldValue: state2Value,
        updateFieldState: updateState2,
        field: state2
    } = useGetBinaryField(device, "state2")

    const {
        fieldValue: state3Value,
        updateFieldState: updateState3,
        field: state3
    } = useGetBinaryField(device, "state3")

    const {
        field: action,
        fieldValue: actionValue
    } = useGetEnumField(device, "action")

    const { history, loading } = useDeviceHistory(
        device.system_name,
        historyStartDate.toISOString()
    )

    const historyFields = useMemo<FieldHistory[]>(() => {
        if (loading) return []

        return [
            getFieldHistory(history, state1?.id ?? null),
            getFieldHistory(history, state2?.id ?? null),
            getFieldHistory(history, state3?.id ?? null),
            getFieldHistory(history, action?.id ?? null)
        ].filter((item): item is FieldHistory => !!item)
    }, [history, state1, state2, state3, action, loading])

    const usedField = useMemo(() => [
        state1?.id,
        state2?.id,
        state3?.id,
        action?.id
    ].filter(item => item != null), [state1, state2, state3, action])

    const btns = useMemo<SwitchBtnProps[]>(() => {
        const btnArr: SwitchBtnProps[] = []

        if (state1Value !== null && state1Value !== undefined) {
            btnArr.push({
                value: state1Value,
                onChange: updateState1,
                name: "state1"
            })
        }

        if (state2Value !== null && state2Value !== undefined) {
            btnArr.push({
                value: state2Value,
                onChange: updateState2,
                name: "state2"
            })
        }

        if (state3Value !== null && state3Value !== undefined) {
            btnArr.push({
                value: state3Value,
                onChange: updateState3,
                name: "state3"
            })
        }

        return btnArr
    }, [
        state1Value,
        updateState1,
        state2Value,
        updateState2,
        state3Value,
        updateState3
    ])

    const notUsedField = useMemo(
        () => device.fields?.filter(item => !usedField.includes(item.id)) ?? [],
        [device.fields, usedField]
    )

    const activeCount = useMemo(
        () => btns.filter(btn => btn.value).length,
        [btns]
    )

    return (
        <DetailDeviceTemplate
            device={device}
            onEdit={onEdit}
            diagrams={historyFields}
            imageControl={
                <div className="switch-visual">
                    <SwitchVisual btns={btns} />

                    <div className="switch-visual__value">
                        <span className="switch-visual__number">
                            {activeCount}
                        </span>
                        <span className="switch-visual__unit">
                            / {btns.length}
                        </span>
                    </div>

                    <span className="switch-visual__description">
                        {t("devices.activeChannels")}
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
                {actionValue != null && (
                    <ActionStatus value={actionValue} />
                )}
            </div>
        </DetailDeviceTemplate>
    )
}
