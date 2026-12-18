import { ChevronDown, Divider, IconButton, Panel, Trash, Typography, X } from 'alex-evo-sh-ui-kit'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { ManagerContainerState } from '../model/types'
import { useManagerLogs } from '../model/useManagerLogs'
import './ManagerLogsPanel.scss'

const NEAR_BOTTOM_PX = 60

const formatTime = (value: string): string => {
    // docker возвращает наносекунды, обрезаем до миллисекунд для Date.parse
    const normalized = value.replace(/(\.\d{3})\d+/, '$1')
    const date = new Date(normalized)
    if (Number.isNaN(date.getTime()))
        return value
    return date.toLocaleTimeString()
}

const formatDateTime = (value: string | null): string => {
    if (!value)
        return '—'
    const normalized = value.replace(/(\.\d{3})\d+/, '$1')
    const date = new Date(normalized)
    if (Number.isNaN(date.getTime()))
        return value
    return date.toLocaleString()
}

export interface ManagerLogsPanelProps {
    visible: boolean
    onHide: () => void
}

export const ManagerLogsPanel = ({ visible, onHide }: ManagerLogsPanelProps) => {

    const { t } = useTranslation()
    const { logs, status, connected, clear } = useManagerLogs(visible)
    const scrollRef = useRef<HTMLDivElement | null>(null)
    const followRef = useRef(true)
    const [follow, setFollow] = useState(true)
    const [hasNew, setHasNew] = useState(false)
    const prevCountRef = useRef(0)

    const scrollToBottom = useCallback(() => {
        const container = scrollRef.current
        if (container)
            container.scrollTop = container.scrollHeight
    }, [])

    const onScroll = useCallback(() => {
        const container = scrollRef.current
        if (!container)
            return
        const nearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < NEAR_BOTTOM_PX
        followRef.current = nearBottom
        setFollow(nearBottom)
        if (nearBottom)
            setHasNew(false)
    }, [])

    useEffect(() => {
        const prevCount = prevCountRef.current
        prevCountRef.current = logs.length
        if (logs.length < prevCount) {
            // логи были очищены или произошло переподключение — прокручиваем вниз
            scrollToBottom()
            return
        }
        if (followRef.current)
            scrollToBottom()
        else if (logs.length > prevCount)
            setHasNew(true)
    }, [logs, scrollToBottom])

    const jumpToLatest = useCallback(() => {
        followRef.current = true
        setFollow(true)
        setHasNew(false)
        scrollToBottom()
    }, [scrollToBottom])

    const state: ManagerContainerState = !connected && visible ? 'unavailable' : (status?.state ?? 'unknown')

    const stateText: Record<ManagerContainerState, string> = {
        running: t('manager.logsStateRunning'),
        stopped: t('manager.logsStateStopped'),
        unavailable: t('manager.logsStateUnavailable'),
        unknown: t('manager.logsStateUnknown'),
    }

    return (
        <Panel className={`manager-logs-panel ${visible ? 'open' : ''}`}>
            <div className="manager-logs-panel__header">
                <Typography type="title-2" className="manager-logs-panel__title">
                    {t('manager.logsTitle')}
                </Typography>
                <div className="manager-logs-panel__actions">
                    <IconButton
                        transparent
                        title={t('manager.logsClear')}
                        icon={<Trash/>}
                        onClick={clear}
                    />
                    <IconButton
                        transparent
                        title={t('manager.logsClose')}
                        icon={<X/>}
                        onClick={onHide}
                    />
                </div>
            </div>
            <Divider/>
            <div className="manager-logs-panel__status">
                <span className={`manager-logs-panel__state manager-logs-panel__state--${state}`}>
                    <span className="manager-logs-panel__state-dot"/>
                    {stateText[state]}
                </span>
                <span className="manager-logs-panel__last-activity">
                    {t('manager.logsLastActivity')}: {formatDateTime(status?.last_activity ?? null)}
                </span>
            </div>
            <div className="manager-logs-panel__body">
                <div className="manager-logs-panel__scroll" ref={scrollRef} onScroll={onScroll}>
                    {logs.length === 0 && (
                        <div className="manager-logs-panel__empty">
                            {t('manager.logsEmpty')}
                        </div>
                    )}
                    {logs.map(entry => (
                        <div key={entry.seq} className={`manager-logs-panel__line manager-logs-panel__line--${entry.level.toLowerCase()}`}>
                            <span className="manager-logs-panel__time">{formatTime(entry.time)}</span>
                            <span className="manager-logs-panel__level">{entry.level}</span>
                            <span className="manager-logs-panel__message">{entry.message}</span>
                        </div>
                    ))}
                </div>
                <button
                    type="button"
                    className={`manager-logs-panel__to-latest ${(!follow || hasNew) ? 'visible' : ''}`}
                    onClick={jumpToLatest}
                >
                    <ChevronDown/>
                    {hasNew ? t('manager.logsNewMessages') : t('manager.logsToLatest')}
                </button>
            </div>
        </Panel>
    )
}
