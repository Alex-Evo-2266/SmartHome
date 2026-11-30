import { useRoomAPI } from "@src/entites/rooms"
import { useAppSelector } from "@src/shared/lib/hooks/redux"
import { Loading } from "@src/shared/ui/Loading"
import { ArrowLeft, GridLayout, GridLayoutItem, IconButton, Panel, Typography } from "alex-evo-sh-ui-kit"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate, useParams } from "react-router-dom"

import { DeviceTypeControlCard } from "./DeviceTypeControlCard"
import "./RoomControlPage.scss"

export const RoomControlPage: React.FC = () => {
    const { name } = useParams<{ name: string }>()
    const navigate = useNavigate()
    const { t } = useTranslation()
    const { getRoom } = useRoomAPI()
    const { devicesData } = useAppSelector(state => state.devices)
    const [room, setRoom] = useState<Awaited<ReturnType<typeof getRoom>> | null>(null)
    const [loading, setLoading] = useState(true)

    const loadRoom = useCallback(async () => {
        if (!name) return
        setLoading(true)
        try {
            setRoom(await getRoom(name) ?? null)
        } finally {
            setLoading(false)
        }
    }, [getRoom, name])

    useEffect(() => {
        void loadRoom()
    }, [loadRoom])

    const groups = useMemo(() => {
        if (!room) return []
        const roomDeviceNames = new Set(room.devices.map(device => device.system_name))
        const grouped = new Map<string, typeof devicesData>()

        devicesData.forEach(device => {
            if (!roomDeviceNames.has(device.system_name)) return
            const type = device.type_mask?.name_type
            if (!type) return
            const devices = grouped.get(type) ?? []
            devices.push(device)
            grouped.set(type, devices)
        })

        return Array.from(grouped, ([type, devices]) => ({ type, devices }))
            .sort((a, b) => a.type.localeCompare(b.type))
    }, [devicesData, room])

    if (!name) {
        navigate("/room", { replace: true })
        return null
    }

    if (loading) return <Loading />

    if (!room) {
        return (
            <main className="room-control-page container-page">
                <Panel className="room-control-header" borderRadius={24}>
                    <IconButton
                        aria-label={t("rooms.backToList")}
                        icon={<ArrowLeft />}
                        onClick={() => navigate("/room")}
                        transparent
                    />
                    <Typography type="heading">{t("rooms.notFound")}</Typography>
                </Panel>
            </main>
        )
    }

    return (
        <main className="room-control-page container-page">
            <Panel className="room-control-header" borderRadius={24}>
                <IconButton
                    aria-label={t("rooms.backToList")}
                    icon={<ArrowLeft />}
                    onClick={() => navigate("/room")}
                    transparent
                />
                <Typography type="heading">{room.name_room}</Typography>
            </Panel>

            {groups.length > 0 ? (
                <GridLayout className="room-control-grid" itemMinWith="260px" itemMaxWith="420px">
                    {groups.map(group => (
                        <GridLayoutItem key={group.type}>
                            <DeviceTypeControlCard type={group.type} devices={group.devices} />
                        </GridLayoutItem>
                    ))}
                </GridLayout>
            ) : (
                <Panel className="room-control-empty" borderRadius={24}>
                    <Typography type="body">{t("rooms.empty")}</Typography>
                </Panel>
            )}
        </main>
    )
}
