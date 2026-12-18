export type ManagerContainerState = 'running' | 'stopped' | 'unavailable' | 'unknown'

export interface ManagerLogEntry {
    seq: number
    time: string
    level: string
    message: string
}

export interface ManagerStatus {
    state: ManagerContainerState
    container: string | null
    started_at: string | null
    last_activity: string | null
}

export interface ManagerLogsWsMessage {
    type: 'log' | 'status'
    data: ManagerLogEntry & ManagerStatus
}
