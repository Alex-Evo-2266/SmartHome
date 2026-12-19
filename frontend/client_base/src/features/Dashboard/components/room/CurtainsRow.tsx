
import {
    DeviceSchema,
} from '@src/entites/devices';
import {
    Curtains as CurtainsIcon,
} from 'alex-evo-sh-ui-kit';
import { useTranslation } from 'react-i18next';

import { useCurtainsDeviceControl } from '../../hooks/useCurtainsControl';
import { CurtainsButtons } from '../shared/CurtainsButtons';
import { SliderRow } from '../shared/SliderRow';
import '../style.scss'

export interface CurtainsRowProps {
    name: string;
    statusText: string;
    moving: boolean;
    positionValue: number | null;
    positionMin: number;
    positionMax: number;
    showPositionSlider: boolean;
    canOpenClose: boolean;
    canStop: boolean;
    disabled?: boolean;
    onPositionChange: (value: number) => void;
    onOpen: () => void;
    onClose: () => void;
    onStop: () => void;
}

/**
 * Строка штор в комнатном виджете.
 * Презентационный компонент: данные получает через props.
 */
export function CurtainsRow({
    name,
    statusText,
    moving,
    positionValue,
    positionMin,
    positionMax,
    showPositionSlider,
    canOpenClose,
    canStop,
    disabled = false,
    onPositionChange,
    onOpen,
    onClose,
    onStop,
}: CurtainsRowProps) {
    const { t } = useTranslation();

    return (
        <div className="room-curtains-row">
            <div className="room-curtains-row__main">
                <div
                    className={
                        `room-curtains-row__icon${
                            moving
                                ? " room-curtains-row__icon_active"
                                : ""
                        }`
                    }
                >
                    <CurtainsIcon />
                </div>
                <div className="room-curtains-row__text">
                    <div className="room-curtains-row__title">
                        {name}
                    </div>
                    <div
                        className={
                            `room-curtains-row__status${
                                moving
                                    ? " room-curtains-row__status_active"
                                    : ""
                            }`
                        }
                    >
                        {statusText}
                    </div>
                </div>
            </div>
            {showPositionSlider && (
                <SliderRow
                    label={t("deviceFields.position")}
                    valueText={
                        positionValue !== null
                            ? `${Math.round(positionValue)}%`
                            : "—"
                    }
                    min={positionMin}
                    max={positionMax}
                    value={positionValue ?? positionMin}
                    disabled={disabled}
                    onChange={onPositionChange}
                />
            )}
            <CurtainsButtons
                canOpenClose={canOpenClose}
                canStop={canStop}
                disabled={disabled}
                onOpen={onOpen}
                onClose={onClose}
                onStop={onStop}
            />
        </div>
    );
}

/**
 * Строка штор, подключённая к живым данным устройства.
 */
export function RoomCurtainsRowConnected({
    device,
}: { device: DeviceSchema }) {
    const { t } = useTranslation();

    const {
        positionValue,
        positionWritable,
        positionRange,
        updatePosition,
        movingValue,
        canOpenClose,
        canStop,
        onOpen,
        onClose,
        onStop,
    } = useCurtainsDeviceControl(device);

    const moving =
        movingValue !== null &&
        !["stop", "stopped", ""].includes(movingValue.toLowerCase());

    return (
        <CurtainsRow
            name={device.name}
            statusText={
                moving
                    ? t("dashboards.widgetsCommon.moving")
                    : positionValue !== null
                        ? t("dashboards.widgetsCommon.positionValue", { value: Math.round(positionValue) })
                        : t("deviceStates.unknown")
            }
            moving={moving}
            positionValue={positionValue}
            positionMin={positionRange.min}
            positionMax={positionRange.max}
            showPositionSlider={positionWritable}
            canOpenClose={canOpenClose}
            canStop={canStop}
            onPositionChange={updatePosition}
            onOpen={onOpen}
            onClose={onClose}
            onStop={onStop}
        />
    );
}
