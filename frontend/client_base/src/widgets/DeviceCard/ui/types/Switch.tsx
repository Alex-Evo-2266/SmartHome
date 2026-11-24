
import {
    useGetBinaryField,
    useGetEnumField,
} from '@src/entites/devices'

import {
    Card,
    RunningLine,
    SizeContext,
    Switch,
    Typography,
    ScreenSize,
} from 'alex-evo-sh-ui-kit'

import { useCallback, useContext } from 'react'
import { useNavigate } from 'react-router-dom'

import img1 from '../../../../../public/img/device/switch2.png'

import { DeviceCardProps } from '../../models/props'
import { cardSizeStyle } from '../../models/sizeDeviceCard'

import './Switch.scss'
import './DeviceCardTemplate.scss'

export const SwitchDevice: React.FC<DeviceCardProps> = ({ device }) => {
    const navigate = useNavigate()
    const { screen } = useContext<{ screen: ScreenSize }>(SizeContext)

    const {
        fieldValue: state1Value,
        changeField: updateState1,
        field: state1,
    } = useGetBinaryField(device, 'state1')

    const {
        fieldValue: state2Value,
        changeField: updateState2,
        field: state2,
    } = useGetBinaryField(device, 'state2')

    const {
        fieldValue: state3Value,
        changeField: updateState3,
        field: state3,
    } = useGetBinaryField(device, 'state3')

    const { fieldValue: actionValue } = useGetEnumField(device, 'action')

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

    const channels = [
        {
            name: 'Канал 1',
            field: state1,
            value: state1Value,
            change: updateState1,
        },
        {
            name: 'Канал 2',
            field: state2,
            value: state2Value,
            change: updateState2,
        },
        {
            name: 'Канал 3',
            field: state3,
            value: state3Value,
            change: updateState3,
        },
    ]

    const activeChannels = channels.filter((channel) => channel.field)

    return (
        <Card
            className="card-device switch-card"
            rootApp="#root"
            style={cardSizeStyle(screen, 'light')}
        >
            {/* Шапка устройства */}
            <div
                className="switch-card-header"
                onClick={openDetail}
                onKeyDown={handleHeaderKeyDown}
                role="button"
                tabIndex={0}
                aria-label={`Открыть устройство ${device.name}`}
            >
                <div className="switch-card-title">
                    <RunningLine
                        className="header-text"
                        weight="bold"
                        type="title"
                        screensize={screen}
                        text={device.name}
                    />

                    <div className="switch-card-status">
                        <span
                            className={`status-dot ${
                                isOnline ? 'online' : 'offline'
                            }`}
                        />

                        <span>
                            {isOnline ? 'В сети' : 'Не в сети'}
                        </span>
                    </div>
                </div>

                <div className="switch-card-image">
                    <img
                        className="card-device-img"
                        src={img1}
                        alt="Выключатель"
                        loading="lazy"
                    />
                </div>
            </div>

            {/* Управление каналами */}
            <div className="switch-card-controls">
                {activeChannels.length > 0 && (
                    <div className="switch-card-channels">
                        {activeChannels.map((channel) => (
                            <div
                                className="switch-card-channel"
                                key={channel.name}
                            >
                                <div className="switch-card-channel-info">
                                    <span className="channel-name">
                                        {channel.name}
                                    </span>

                                    <span className="channel-value">
                                        {channel.value ? 'Включен' : 'Выключен'}
                                    </span>
                                </div>

                                <div
                                    onClick={(event) => event.stopPropagation()}
                                >
                                    <Switch
                                        className="control-switch-state"
                                        size="small"
                                        onChange={channel.change}
                                        checked={!!channel.value}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Текущее действие */}
                {actionValue != null && (
                    <>
                        <div className="switch-card-divider" />

                        <div className="switch-card-action">
                            <span className="action-label">
                                Последнее действие
                            </span>

                            <Typography
                                type="small"
                                className="action-value"
                            >
                                {String(actionValue)}
                            </Typography>
                        </div>
                    </>
                )}
            </div>
        </Card>
    )
}
