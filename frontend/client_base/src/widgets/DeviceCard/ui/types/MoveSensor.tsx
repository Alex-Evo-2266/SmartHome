
import { useGetBinaryField, useGetNumberField } from '@src/entites/devices'
import {
    Card,
    RunningLine,
    ScreenSize,
    SizeContext,
    Typography,
} from 'alex-evo-sh-ui-kit'
import { useCallback, useContext } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'

import sensorImg from '../../../../../public/img/device/motion-sensor.svg'
import { DeviceCardProps } from '../../models/props'
import { cardSizeStyle } from '../../models/sizeDeviceCard'

import './MoveSensor.scss'
import './DeviceCardTemplate.scss'

const RADAR_RINGS = [0, 1, 2]

export const MoveSensorDevice: React.FC<DeviceCardProps> = ({ device }) => {
    const navigate = useNavigate()
    const { t } = useTranslation()
    const { screen } = useContext<{ screen: ScreenSize }>(SizeContext)

    const { fieldValue: moveValue } = useGetBinaryField(device, 'motion')
    const { fieldValue: batteryValue } = useGetNumberField(device, 'battery')

    const isOnline = device.status === 'online'
    const hasData = moveValue != null
    const isActive = !!moveValue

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

    const batteryPercent = batteryValue != null
        ? Math.min(100, Math.max(0, batteryValue))
        : null

    return (
        <Card
            className={`card-device motion-card ${
                isActive ? 'is-active' : 'is-idle'
            }`}
            rootApp="#root"
            style={cardSizeStyle(screen, 'light')}
        >
            {/* Шапка устройства */}
            <div
                className="motion-card-header"
                onClick={openDetail}
                onKeyDown={handleHeaderKeyDown}
                role="button"
                tabIndex={0}
                aria-label={t('devices.openDevice', { name: device.name })}
            >
                <div className="motion-card-title">
                    <RunningLine
                        className="header-text"
                        weight="bold"
                        type="title"
                        screensize={screen}
                        text={device.name}
                    />

                    <div className="motion-card-status">
                        <span
                            className={`status-dot ${
                                isOnline ? 'online' : 'offline'
                            }`}
                        />

                        <span>
                            {isOnline
                                ? t('devices.online')
                                : t('devices.offline')}
                        </span>
                    </div>
                </div>

                {/* Радар: расходящиеся волны при обнаружении движения */}
                <div
                    className={`motion-card-radar ${
                        isActive ? 'is-scanning' : ''
                    }`}
                    aria-hidden="true"
                >
                    <img
                        className="motion-card-radar-img"
                        src={sensorImg}
                        alt={t('deviceTypes.MOTION')}
                        loading="lazy"
                    />

                    {RADAR_RINGS.map((ring) => (
                        <span
                            key={ring}
                            className="motion-card-radar-ring"
                            style={{ animationDelay: `${ring * 0.7}s` }}
                        />
                    ))}
                </div>
            </div>

            {/* Состояние датчика */}
            <div className="motion-card-body" onClick={openDetail}>
                <div
                    className={`motion-card-state ${
                        isActive ? 'detected' : 'clear'
                    } ${!hasData ? 'unknown' : ''}`}
                >
                    <span className="motion-card-state-indicator" />

                    <div className="motion-card-state-info">
                        <span className="motion-card-state-label">
                            {t('deviceFields.moving')}
                        </span>

                        <Typography
                            type="body"
                            weight="bold"
                            className="motion-card-state-value ellipsis"
                        >
                            {!hasData
                                ? '—'
                                : isActive
                                    ? t('devices.motionDetected')
                                    : t('devices.noMotion')}
                        </Typography>
                    </div>
                </div>

                {batteryPercent != null && (
                    <div className="motion-card-battery">
                        <div className="motion-card-battery-header">
                            <Typography type="small">
                                {t('devices.batteryLevel')}
                            </Typography>

                            <Typography type="small" weight="bold">
                                {batteryPercent}%
                            </Typography>
                        </div>

                        <div className="motion-card-battery-track">
                            <div
                                className={`motion-card-battery-progress ${
                                    batteryPercent <= 20 ? 'low' : ''
                                }`}
                                style={{ width: `${batteryPercent}%` }}
                            />
                        </div>
                    </div>
                )}
            </div>
        </Card>
    )
}
