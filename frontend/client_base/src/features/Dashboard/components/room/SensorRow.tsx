
import {
    DeviceSchema,
} from '@src/entites/devices';
import { useGetBinaryField, useGetNumberField } from '@src/entites/devices';
import {
    Sensor2,
    Sensor3,
    SensorWarning,
} from 'alex-evo-sh-ui-kit';

import '../style.scss'

export type SensorKind = "motion" | "contact" | "value";

export interface SensorRowProps {
    icon: React.ReactNode;
    name: string;
    statusText: string;
    active?: boolean;
    kind?: SensorKind;
}

/**
 * Строка датчика в комнатном виджете.
 * Датчики информационные: элементы управления
 * отображаются только если поле устройства записываемое.
 */
export function SensorRow({
    icon,
    name,
    statusText,
    active = false,
    kind = "value",
}: SensorRowProps) {
    return (
        <div
            className={
                `room-sensor-row${
                    active ? ` room-sensor-row_active_${kind}` : ""
                }`
            }
        >
            <div className="room-sensor-row__icon">
                {icon}
            </div>
            <div className="room-sensor-row__text">
                <div className="room-sensor-row__title">
                    {name}
                </div>
            </div>
            <div className="room-sensor-row__badge">
                <span className="room-sensor-row__dot" />
                {statusText}
            </div>
        </div>
    );
}

const SENSOR_ICONS: Record<string, React.ReactNode> = {
    MOTION: <SensorWarning />,
    WINDOW: <Sensor2 />,
    DOOR: <Sensor3 />,
    WINDOW_ILLUMINANCE: <Sensor2 />,
    ILLUMINANCE: <Sensor2 />,
};

function motionStatus(
    t: (key: string) => string,
    value: boolean,
): string {
    return value
        ? t("dashboards.widgetsCommon.motionDetected")
        : t("dashboards.widgetsCommon.noMotion");
}

function contactStatus(
    t: (key: string) => string,
    value: boolean,
): string {
    return value
        ? t("deviceStates.open")
        : t("deviceStates.closed");
}

export interface RoomSensorRowConnectedProps {
    device: DeviceSchema;
    type: string;
    t: (key: string) => string;
}

/**
 * Строка датчика, подключённая к живым данным устройства.
 * Тип показания определяется типом устройства.
 */
export function RoomSensorRowConnected({
    device,
    type,
    t,
}: RoomSensorRowConnectedProps) {

    const binaryFieldName =
        type === "MOTION" ? "motion" :
        type === "WINDOW" || type === "DOOR" ? "state" :
        null;

    const numberFieldName =
        type === "ILLUMINANCE" || type === "WINDOW_ILLUMINANCE"
            ? "lum"
            : null;

    const binary = useGetBinaryField(
        binaryFieldName ? device : null,
        binaryFieldName ?? ""
    );
    const number = useGetNumberField(
        numberFieldName ? device : null,
        numberFieldName ?? ""
    );

    const kind: SensorKind =
        type === "MOTION" ? "motion" :
        type === "WINDOW" || type === "DOOR" ? "contact" :
        "value";

    const active =
        kind === "value" ? false : !!binary.fieldValue;

    const statusText =
        kind === "motion"
            ? motionStatus(t, !!binary.fieldValue)
            : kind === "contact"
                ? contactStatus(t, !!binary.fieldValue)
                : number.fieldValue !== null
                    ? `${number.fieldValue}${
                        number.field?.unit
                            ? ` ${number.field.unit}`
                            : ""
                    }`
                    : "—";

    return (
        <SensorRow
            icon={SENSOR_ICONS[type] ?? <Sensor2 />}
            name={device.name}
            statusText={statusText}
            active={active}
            kind={kind}
        />
    );
}
