
import {
    useGetEnumField,
    useGetNumberField,
} from '@src/entites/devices'
import { splitEnum } from '@src/shared/lib/helpers/enumStrimg'
import {
    Card,
    RunningLine,
    ScreenSize,
    SegmentedButton,
    SizeContext,
    Typography,
} from 'alex-evo-sh-ui-kit'
import { useCallback, useContext, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'

import img1 from '../../../../../public/img/device/curtains.svg'
import { DeviceCardProps } from '../../models/props'
import { cardSizeStyle } from '../../models/sizeDeviceCard'

import './Curtains.scss'
import './DeviceCardTemplate.scss'

export const CurtainsDevice: React.FC<DeviceCardProps> = ({ device }) => {
    const navigate = useNavigate()
    const { t } = useTranslation()
    const { screen } = useContext<{ screen: ScreenSize }>(SizeContext)

    const {
        field: stateField,
        fieldValue: stateValue,
        updateFieldState: updateState,
    } = useGetEnumField(device, 'state')

    const { fieldValue: positionValue } = useGetNumberField(device, 'position')

    const {
        field: movingField,
        fieldValue: movingValue,
    } = useGetEnumField(device, 'moving')

    const openDetail = useCallback(() => {
        navigate(`/device/${device.system_name}`)
    }, [device.system_name, navigate])

    const handleHeaderKeyDown = useCallback(
        (event: React.KeyboardEvent<HTMLDivElement>) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                openDetail()
            }
        },
        [openDetail]
    )

    const isOnline = device.status === 'online'

    const enumValues = useMemo(
        () => splitEnum(stateField?.enum_values ?? '').filter(Boolean),
        [stateField?.enum_values]
    )

    const positionPercent = useMemo(() => {
        if (positionValue == null || !Number.isFinite(Number(positionValue)))
            return null
        return Math.min(100, Math.max(0, Math.round(Number(positionValue))))
    }, [positionValue])

    const isMoving = useMemo(() => {
        if (!movingField || movingValue == null) return false
        const value = String(movingValue).toLowerCase()
        return value !== '' && value !== 'stop' && value !== 'stopped'
    }, [movingField, movingValue])

    return (
        <Card
            className={`card-device curtains-card ${isMoving ? 'is-moving' : ''}`}
            rootApp="#root"
            style={cardSizeStyle(screen, 'light')}
        >
            {/* Шапка устройства */}
            <div
                className="curtains-card-header"
                onClick={openDetail}
                onKeyDown={handleHeaderKeyDown}
                role="button"
                tabIndex={0}
                aria-label={t("devices.openDevice", { name: device.name })}
            >
                <div className="curtains-card-title">
                    <RunningLine
                        className="header-text"
                        weight="bold"
                        type="title"
                        screensize={screen}
                        text={device.name}
                    />

                    <div className="curtains-card-status">
                        <span
                            className={`status-dot ${
                                isOnline ? 'online' : 'offline'
                            }`}
                        />

                        <span>
                            {isOnline ? t("devices.online") : t("devices.offline")}
                        </span>
                    </div>
                </div>

                <div className="curtains-card-image">
                    <img
                        className="card-device-img"
                        src={img1}
                        alt={t("deviceTypes.CURTAINS")}
                        loading="lazy"
                    />
                </div>
            </div>

            {/* Положение штор */}
            <div className="curtains-card-position" onClick={openDetail}>
                <div className="curtains-card-position-header">
                    <Typography type="small">
                        {t("devices.curtainPosition")}
                    </Typography>

                    <Typography type="small" weight="bold">
                        {positionPercent != null ? `${positionPercent}%` : '—'}
                    </Typography>
                </div>

                <div className="curtains-card-position-track">
                    <div
                        className="curtains-card-position-progress"
                        style={{ width: `${positionPercent ?? 0}%` }}
                    />
                </div>

                {isMoving && (
                    <div className="curtains-card-moving">
                        <Typography type="small">
                            {t("deviceFields.moving")}: {String(movingValue)}
                        </Typography>
                    </div>
                )}
            </div>

            {/* Управление состоянием */}
            {stateField && enumValues.length > 0 && (
                <div
                    className="curtains-card-controls"
                    onClick={(event) => event.stopPropagation()}
                >
                    <SegmentedButton
                        items={enumValues}
                        value={stateValue ?? undefined}
                        onChange={(values: string[]) => {
                            if (values.length > 0) {
                                updateState(values[0])
                            }
                        }}
                        size="small"
                        variant="primary"
                    />
                </div>
            )}
        </Card>
    )
}
