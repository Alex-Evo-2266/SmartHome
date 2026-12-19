
import {
    useGetEnumField,
    useGetNumberField,
} from '@src/entites/devices'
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

import img1 from '../../../../../public/img/device/button.svg'
import { DeviceCardProps } from '../../models/props'
import { cardSizeStyle } from '../../models/sizeDeviceCard'

import './Button.scss'
import './DeviceCardTemplate.scss'

export const ButtonDevice: React.FC<DeviceCardProps> = ({ device }) => {
    const navigate = useNavigate()
    const { t } = useTranslation()
    const { screen } = useContext<{ screen: ScreenSize }>(SizeContext)

    const { fieldValue: actionValue } = useGetEnumField(device, 'action')
    const { fieldValue: batteryValue } = useGetNumberField(device, 'battery')
    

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

    const batteryPercent = batteryValue != null
        ? Math.min(100, Math.max(0, batteryValue))
        : null

    return (
        <Card
            className="card-device button-card"
            rootApp="#root"
            style={cardSizeStyle(screen, 'light')}
        >
            <div
                className="button-card-header"
                onClick={openDetail}
                onKeyDown={handleHeaderKeyDown}
                role="button"
                tabIndex={0}
                aria-label={t("devices.openDevice", { name: device.name })}
            >
                <div className="button-card-title">
                    <RunningLine
                        className="header-text"
                        weight="bold"
                        type="title"
                        screensize={screen}
                        text={device.name}
                    />

                    <div className="button-card-status">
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

                <div className="button-card-image">
                    <img
                        className="card-device-img"
                        src={img1}
                        alt={t("deviceTypes.BUTTON")}
                        loading="lazy"
                    />
                </div>
            </div>

            <div className="button-card-content" onClick={openDetail}>
                <div className="button-card-action">
                    <span className="button-card-action-label">
                        {t("devices.lastAction")}
                    </span>

                    <Typography type="small" className="button-card-action-value">
                        {actionValue != null ? String(actionValue) : '—'}
                    </Typography>
                </div>
                </div>
            {batteryValue != null && (
                    <div className='button-card-battery'>
                        <div className='button-card-battery-header'>
                            <Typography type='small'>
                                {t("devices.batteryLevel")}
                            </Typography>

                            <Typography type='small' weight='bold'>
                                {batteryValue}%
                            </Typography>
                        </div>

                        <div className='button-card-battery-track'>
                            <div
                                className='button-card-battery-progress'
                                style={{ width: `${batteryPercent}%` }}
                            />
                        </div>
                    </div>
                )}
        </Card>
    )
}
