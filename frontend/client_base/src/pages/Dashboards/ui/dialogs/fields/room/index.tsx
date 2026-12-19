import { WidgetStoreItemSettingsRoom } from "@src/entites/dashboard/types/typeData"
import { useRoom } from "@src/features/Room"
import { SelectField } from "@src/shared"
import { ContentBox } from "alex-evo-sh-ui-kit"
import { useCallback, useState } from "react"

export interface RoomFieldProps{
    onChange:(value: unknown, name?: string | undefined)=>void,
    value: unknown
    settings: WidgetStoreItemSettingsRoom
}

function parseRoomBinding(template: unknown): string | null {
    if (!template || typeof template !== 'object' || !("binding" in template)) {
        return null;
    }

    const bindingStr = template.binding;

    if (typeof bindingStr !== 'string') {
        return null;
    }

    const match = bindingStr.match(/^rooms\.([^}]+)$/);

    return match ? match[1].trim() : null;
}

/**
 * Поле настройки виджета: выбор комнаты из списка
 * существующих комнат SmartHome. Сохраняет привязку
 * в формате `{ binding: "rooms.<name_room>" }`.
 */
export const SettingsFieldRoom = (props: RoomFieldProps) => {

    const { onChange, settings } = props

    const { rooms } = useRoom()
    const [selectRoom, setSelectRoom] = useState<string | null>(parseRoomBinding(props.value))

    const roomHandler = useCallback((value: string)=>{
        setSelectRoom(value)
        onChange({binding: `rooms.${value}`}, settings.data_name)
    },[onChange, settings.data_name])

    return(
        <ContentBox label={props.settings.lable}>
            <SelectField
                border
                placeholder="room"
                items={rooms.map(item=>({title:item.name_room, value:item.name_room}))}
                onChange={roomHandler}
                value={selectRoom ?? ""}
            />
        </ContentBox>
    )
}
