import { useCallback, useEffect, useRef, useState } from 'react'
import { useHttp } from '@src/shared/lib/hooks/http.hook'

import type { ManagerLogEntry, ManagerStatus } from './types'

const MAX_ENTRIES = 2000
const RECONNECT_DELAY_MS = 3000

export const useManagerLogs = (active: boolean) => {
    const [logs, setLogs] = useState<ManagerLogEntry[]>([])
    const [status, setStatus] = useState<ManagerStatus | null>(null)
    const [connected, setConnected] = useState(false)
    const socketRef = useRef<WebSocket | null>(null)
    const lastSeqRef = useRef(0)
    const reconnectTimerRef = useRef<number | undefined>(undefined)
    const {request} = useHttp()

    const clear = useCallback(() => setLogs([]), [])

    useEffect(() => {
        if (!active)
            return

        let closed = false

        const connect = async () => {
            try {
                // одноразовый тикет: браузерный WebSocket не может передать
                // заголовки авторизации, поэтому тикет получаем через авторизованный HTTP-запрос
                const data: {ticket?: string} | undefined = await request('/api-modules-manager/manager/ws-ticket')
                if (closed)
                    return
                if (!data?.ticket)
                    throw new Error('ws ticket unavailable')

                const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
                const socket = new WebSocket(`${protocol}://${window.location.host}/api-modules-manager/ws/logs?ticket=${encodeURIComponent(data.ticket)}`)
                socketRef.current = socket

                socket.onopen = () => {
                    lastSeqRef.current = 0
                    setLogs([])
                    setConnected(true)
                }
                socket.onmessage = (event) => {
                    try {
                        const message = JSON.parse(event.data)
                        if (message.type === 'status') {
                            setStatus(message.data)
                        }
                        else if (message.type === 'log') {
                            const entry = message.data as ManagerLogEntry
                            if (entry.seq <= lastSeqRef.current)
                                return
                            lastSeqRef.current = entry.seq
                            setLogs(prev => {
                                const next = [...prev, entry]
                                return next.length > MAX_ENTRIES ? next.slice(next.length - MAX_ENTRIES) : next
                            })
                        }
                    }
                    catch {
                        // пропускаем повреждённое сообщение
                    }
                }
                socket.onerror = () => {
                    socket.close()
                }
                socket.onclose = () => {
                    setConnected(false)
                    setStatus(prev => prev ? {...prev, state: 'unavailable'} : prev)
                    socketRef.current = null
                    if (!closed)
                        reconnectTimerRef.current = window.setTimeout(() => void connect(), RECONNECT_DELAY_MS)
                }
            }
            catch (e) {
                console.error(e)
                if (!closed)
                    reconnectTimerRef.current = window.setTimeout(() => void connect(), RECONNECT_DELAY_MS)
            }
        }

        void connect()

        return () => {
            closed = true
            window.clearTimeout(reconnectTimerRef.current)
            if (socketRef.current) {
                socketRef.current.onclose = null
                socketRef.current.close()
                socketRef.current = null
            }
        }
    }, [active, request])

    return { logs, status, connected, clear }
}
