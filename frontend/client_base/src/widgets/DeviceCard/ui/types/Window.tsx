
import { useGetBinaryField } from '@src/entites/devices'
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

import img1 from '../../../../../public/img/device/window-sensor.svg'
import { DeviceCardProps } from '../../models/props'
import { cardSizeStyle } from '../../models/sizeDeviceCard'

import './ContactSensor.scss'
import './DeviceCardTemplate.scss'

export const WindowDevice: React.FC<DeviceCardProps> = ({ device }) => {
    const navigate = useNavigate()
    const { t } = useTranslation()
    const { screen } = useContext<{ screen: ScreenSize }>(SizeContext)

    const { fieldValue: stateValue } = useGetBinaryField(device, 'state')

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
    const isOpen = !!stateValue

    return (
        <Card
            className={`card-device contact-sensor-card ${isOpen ? 'is-open' : 'is-closed'}`}
            rootApp="#root"
            style={cardSizeStyle(screen, 'light')}
        >
            <div
                className="contact-sensor-card-header"
                onClick={openDetail}
                onKeyDown={handleHeaderKeyDown}
                role="button"
                tabIndex={0}
                aria-label={t("devices.openDevice", { name: device.name })}
            >
                <div className="contact-sensor-card-title">
                    <RunningLine
                        className="header-text"
                        weight="bold"
                        type="title"
                        screensize={screen}
                        text={device.name}
                    />

                    <div className="contact-sensor-card-status">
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

                <div className="contact-sensor-card-image">
                    <img
                        className="card-device-img"
                        src={img1}
                        alt={t("deviceTypes.WINDOW")}
                        loading="lazy"
                    />
                </div>
            </div>

            <div className="contact-sensor-card-content" onClick={openDetail}>
                <div className={`contact-sensor-card-state ${isOpen ? 'open' : 'closed'}`}>
                    <span className="contact-sensor-card-state-icon" />

                    <Typography type="body" weight="bold">
                        {stateValue == null
                            ? t("deviceStates.unavailable")
                            : isOpen
                                ? t("deviceStates.open")
                                : t("deviceStates.closed")}
                    </Typography>
                </div>
            </div>
        </Card>
    )
}
