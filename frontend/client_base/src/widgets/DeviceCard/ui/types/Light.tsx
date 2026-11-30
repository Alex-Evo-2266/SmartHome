
import { useGetBinaryField, useGetNumberField } from '@src/entites/devices'
import {
    Card,
    RunningLine,
    ScreenSize,
    SizeContext,
    Switch,
} from 'alex-evo-sh-ui-kit'
import { useCallback, useContext } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'

import './Light.scss'
import './DeviceCardTemplate.scss'

import img1 from '../../../../../public/img/device/lamp1.png'
import img2 from '../../../../../public/img/device/lamp2.png'
import { DeviceCardProps } from '../../models/props'
import { cardSizeStyle } from '../../models/sizeDeviceCard'

export const LightDevice: React.FC<DeviceCardProps> = ({ device }) => {
    const navigate = useNavigate()
    const { t } = useTranslation()
    const { screen } = useContext<{ screen: ScreenSize }>(SizeContext)

    const {
        field: power,
        fieldValue: powerValue,
        changeField: changePower,
    } = useGetBinaryField(device, 'power')

    const { fieldValue: brightnessValue } =
        useGetNumberField(device, 'brightness')

    const { fieldValue: tempValue } =
        useGetNumberField(device, 'temp')

    const openDetail = useCallback(() => {
        navigate(`/device/${device.system_name}`)
    }, [device.system_name, navigate])

    const isOnline = device.status === 'online'
    const isOn = !!powerValue

    const handleHeaderKeyDown = useCallback(
        (event: React.KeyboardEvent<HTMLDivElement>) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                openDetail()
            }
        },
        [openDetail]
    )

    return (
        <Card
            className={`card-device light-card ${isOn ? 'is-on' : 'is-off'}`}
            rootApp="#root"
            style={cardSizeStyle(screen, 'light')}
        >
            {/* Кликабельная шапка */}
            <div
                className="light-card-header"
                onClick={openDetail}
                onKeyDown={handleHeaderKeyDown}
                role="button"
                tabIndex={0}
                aria-label={t("devices.openDevice", { name: device.name })}
            >
                <div className="light-card-title">
                    <RunningLine
                        className="header-text"
                        weight="bold"
                        type="title"
                        screensize={screen}
                        text={device.name}
                    />

                    <div className="light-card-status">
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

                <div className="light-card-image">
                    <img
                        src={isOn ? img2 : img1}
                        alt={t("deviceTypes.LIGHT")}
                        loading="lazy"
                    />
                </div>
            </div>

            {/* Управление устройством */}
            <div className="light-card-controls">
                <div
                    className="light-card-power"
                    onClick={(event) => event.stopPropagation()}
                >
                    <div className="light-card-power-info">
                        <span className="power-label">
                            {t("deviceFields.power")}
                        </span>

                        <span className="power-value">
                            {isOn ? t("deviceStates.on") : t("deviceStates.off")}
                        </span>
                    </div>

                    {power && (
                        <Switch
                            className="lamp-control-switch-state"
                            size="small"
                            onChange={changePower}
                            checked={isOn}
                        />
                    )}
                </div>

                <div className="light-card-divider" />

                {/* Параметры устройства */}
                {(brightnessValue != null || tempValue != null) && (
                    <div className="light-card-metrics">
                        {brightnessValue != null && (
                            <div className="light-metric">
                                <div className="light-metric-icon">
                                    <span>☀</span>
                                </div>

                                <div className="light-metric-info">
                                    <span className="light-metric-label">
                                        {t("deviceFields.brightness")}
                                    </span>

                                    <span className="light-metric-value">
                                        {brightnessValue}%
                                    </span>
                                </div>
                            </div>
                        )}

                        {tempValue != null && (
                            <div className="light-metric">
                                <div className="light-metric-icon">
                                    <span>🌡</span>
                                </div>

                                <div className="light-metric-info">
                                    <span className="light-metric-label">
                                        {t("deviceFields.temperature")}
                                    </span>

                                    <span className="light-metric-value">
                                        {tempValue} K
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </Card>
    )
}
