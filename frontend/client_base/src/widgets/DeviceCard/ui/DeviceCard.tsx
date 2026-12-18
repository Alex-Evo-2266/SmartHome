import { DeviceCardProps } from "../models/props"
import { ButtonDevice } from "./types/Button"
import { ClimateDevice } from "./types/Climate"
import { CurtainsDevice } from "./types/Curtains"
import { DeviceBaseCard } from "./types/DeviceBaseCard"
import { DoorDevice } from "./types/Door"
import { IlluminanceDevice } from "./types/IlluminanceDevice"
import { LightDevice } from "./types/Light"
import { MoveSensorDevice } from "./types/MoveSensor"
import { SwitchDevice } from "./types/Switch"
import { WindowDevice } from "./types/Window"


export const DeviceCard: React.FC<DeviceCardProps> = (props) => {

    const Cards:{[key:string]:React.FC<DeviceCardProps>} = {
        LIGHT: LightDevice,
        SWITCH: SwitchDevice,
        CLIMATE: ClimateDevice,
        MOTION: MoveSensorDevice,
        LIGHT_DECO: LightDevice,
        WINDOW_ILLUMINANCE: IlluminanceDevice,
        ILLUMINANCE: IlluminanceDevice,
        CURTAINS: CurtainsDevice,
        WINDOW: WindowDevice,
        DOOR: DoorDevice,
        BUTTON: ButtonDevice
    } as const

    const type = props.device.type_mask?.name_type
    const Card = type? Cards[type] ?? DeviceBaseCard: DeviceBaseCard

    return <Card {...props}/>
}