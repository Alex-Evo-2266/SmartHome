
import { useGetNumberField } from '@src/entites/devices'
import {
    Card,
    Divider,
    RunningLine,
    ScreenSize,
    SizeContext,
    Typography,
} from 'alex-evo-sh-ui-kit'
import { useCallback, useContext } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'

import { DeviceCardProps } from '../../models/props'
import { cardSizeStyle } from '../../models/sizeDeviceCard'

import illuminanceImg from '../../../../../public/img/device/sensor2.png'

import './Illuminance.scss'
import './DeviceCardTemplate.scss'

export const IlluminanceDevice: React.FC<DeviceCardProps> = ({ device }) => {
    const navigate = useNavigate()
    const { t } = useTranslation()
    const { screen } = useContext<{ screen: ScreenSize }>(SizeContext)

    const { fieldValue: luxValue } = useGetNumberField(device, 'lum')
    const { fieldValue: batteryValue } = useGetNumberField(device, 'battery')

    const isOnline = device.status === 'online'

    const openDetail = useCallback(() => {
        navigate(`/device/${device.system_name}`)
    }, [device.system_name, navigate])

    const handleHeaderKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            openDetail()
        }
    }

    const batteryPercent = batteryValue != null
        ? Math.min(100, Math.max(0, batteryValue))
        : null

    return (
        <Card
            className='card-device illuminance-card'
            rootApp='#root'
            style={cardSizeStyle(screen, 'light')}
        >
            <div
                className='illuminance-card-header'
                onClick={openDetail}
                onKeyDown={handleHeaderKeyDown}
                role='button'
                tabIndex={0}
                aria-label={t("devices.openDevice", { name: device.name })}
            >
                <div className='illuminance-card-title'>
                    <RunningLine
                        className='header-text'
                        weight='bold'
                        type='title'
                        screensize={screen}
                        text={device.name}
                    />
                    <div className={`illuminance-card-status ${isOnline ? 'online' : 'offline'}`}>
                        <Typography type='small'>
                            {isOnline ? t("devices.online") : t("devices.offline")}
                        </Typography>
                    </div>
                </div>

                <img
                    className='illuminance-card-image'
                    src={illuminanceImg}
                    alt={t("deviceTypes.ILLUMINANCE")}
                    loading='lazy'
                />
            </div>

            <div className='illuminance-card-content'>
                <Divider />

                <div className='illuminance-card-lux'>
                    <Typography type='small' className='illuminance-card-label'>
                        {t("deviceFields.illuminance")}
                    </Typography>

                    <div className='illuminance-card-lux-value'>
                        <span>
                            {luxValue != null ? luxValue.toLocaleString() : '—'}
                        </span>
                        <span className='illuminance-card-unit'>lum</span>
                    </div>
                </div>

                {batteryValue != null && (
                    <div className='illuminance-card-battery'>
                        <div className='illuminance-card-battery-header'>
                            <Typography type='small'>
                                {t("devices.batteryLevel")}
                            </Typography>

                            <Typography type='small' weight='bold'>
                                {batteryValue}%
                            </Typography>
                        </div>

                        <div className='illuminance-card-battery-track'>
                            <div
                                className='illuminance-card-battery-progress'
                                style={{ width: `${batteryPercent}%` }}
                            />
                        </div>
                    </div>
                )}
            </div>
        </Card>
    )
}
