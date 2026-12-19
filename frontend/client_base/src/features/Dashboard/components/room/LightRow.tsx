
import {
    DeviceSchema,
} from '@src/entites/devices';
import ColorWheel from '@src/shared/ui/Color/Palitra';
import {
    ChevronDown,
    IconButton,
    LampIcon,
    Switch,
} from 'alex-evo-sh-ui-kit';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { getFieldRange } from '../../helpers/fieldRange';
import { useLightDeviceData } from '../../hooks/useLightData';
import { SliderRow } from '../shared/SliderRow';
import '../style.scss'

export interface LightRowExtended {
    brightness?: {
        value: number;
        min: number;
        max: number;
        disabled?: boolean;
        onChange: (value: number) => void;
    };
    temperature?: {
        value: number;
        min: number;
        max: number;
        unit: string;
        disabled?: boolean;
        onChange: (value: number) => void;
    };
    color?: {
        colorValue: number;
        satValue: number;
        onChange: (color: string, sat: string) => void;
    };
}

export interface LightRowProps {
    name: string;
    on: boolean;
    disabled?: boolean;
    onToggle: (value: boolean) => void;
    /** Расширенные элементы управления (раскрываются по кнопке). */
    extended?: LightRowExtended | null;
}

/**
 * Строка светильника в комнатном виджете.
 * Презентационный компонент: данные получает через props.
 */
export function LightRow({
    name,
    on,
    disabled = false,
    onToggle,
    extended = null,
}: LightRowProps) {
    const { t } = useTranslation();
    const [expanded, setExpanded] = useState(false);

    const hasExtended =
        !!extended &&
        (!!extended.brightness || !!extended.temperature || !!extended.color);

    return (
        <div className="room-light-row">
            <div className="room-light-row__main">
                <div
                    className={
                        `room-light-row__icon${
                            on ? " room-light-row__icon_active" : ""
                        }`
                    }
                >
                    <LampIcon />
                </div>
                <div className="room-light-row__text">
                    <div className="room-light-row__title">
                        {name}
                    </div>
                    <div
                        className={
                            `room-light-row__status${
                                on
                                    ? " room-light-row__status_active"
                                    : ""
                            }`
                        }
                    >
                        {on
                            ? t("deviceStates.on")
                            : t("deviceStates.off")
                        }
                    </div>
                </div>
                {hasExtended && (
                    <IconButton
                        transparent
                        size="small"
                        aria-label={t("dashboards.widgetsCommon.more")}
                        className={
                            `room-light-row__expand${
                                expanded
                                    ? " room-light-row__expand_open"
                                    : ""
                            }`
                        }
                        icon={<ChevronDown />}
                        onClick={() => setExpanded(prev => !prev)}
                    />
                )}
                <Switch
                    checked={on}
                    disabled={disabled}
                    onChange={(
                        e: React.ChangeEvent<HTMLInputElement>
                    ) => onToggle(e.target.checked)}
                />
            </div>
            {hasExtended && expanded && extended && (
                <div className="room-light-row__extended">
                    {extended.brightness && (
                        <SliderRow
                            label={t("deviceFields.brightness")}
                            valueText={`${Math.round(extended.brightness.value)}%`}
                            min={extended.brightness.min}
                            max={extended.brightness.max}
                            value={extended.brightness.value}
                            disabled={
                                disabled ||
                                !on ||
                                extended.brightness.disabled
                            }
                            accentColor="#ffb52e"
                            onChange={extended.brightness.onChange}
                        />
                    )}
                    {extended.temperature && (
                        <SliderRow
                            label={t("deviceFields.colorTemp")}
                            valueText={`${Math.round(extended.temperature.value)}${extended.temperature.unit}`}
                            min={extended.temperature.min}
                            max={extended.temperature.max}
                            value={extended.temperature.value}
                            disabled={
                                disabled ||
                                !on ||
                                extended.temperature.disabled
                            }
                            accentColor="#e8a33d"
                            onChange={extended.temperature.onChange}
                        />
                    )}
                    {extended.color && (
                        <div className="room-light-row__color">
                            <ColorWheel
                                color={extended.color.colorValue.toString()}
                                sat={extended.color.satValue.toString()}
                                onChange={extended.color.onChange}
                            />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export interface RoomLightRowConnectedProps {
    device: DeviceSchema;
    /** Показывать ли расширенные элементы управления. */
    extended?: boolean;
}

/**
 * Строка светильника, подключённая к живым данным устройства.
 */
export function RoomLightRowConnected({
    device,
    extended = false,
}: RoomLightRowConnectedProps) {

    const {
        powerValue,
        updateFieldPower,
        powerField,
        brightnessValue,
        updateBrightness,
        brightnessField,
        hasBrightness,
        temperatureValue,
        updateTemperature,
        temperatureField,
        hasTemperature,
        colorValue,
        satValue,
        updateColor,
        updateSat,
        hasColor,
    } = useLightDeviceData(device);

    const setColor = useCallback((color: string, sat: string) => {
        updateColor(Number(color));
        updateSat(Number(sat));
    }, [updateColor, updateSat]);

    const brightnessRange = getFieldRange(brightnessField);
    const temperatureRange = getFieldRange(temperatureField);

    return (
        <LightRow
            name={device.name}
            on={powerValue}
            disabled={powerField?.read_only ?? false}
            onToggle={updateFieldPower}
            extended={
                extended
                    ? {
                        brightness: hasBrightness
                            ? {
                                value: brightnessValue,
                                min: brightnessRange.min,
                                max: brightnessRange.max,
                                disabled: brightnessField?.read_only ?? false,
                                onChange: updateBrightness,
                            }
                            : undefined,
                        temperature: hasTemperature
                            ? {
                                value: temperatureValue,
                                min: temperatureRange.min,
                                max: temperatureRange.max,
                                unit: temperatureField?.unit ?? "K",
                                disabled: temperatureField?.read_only ?? false,
                                onChange: updateTemperature,
                            }
                            : undefined,
                        color: hasColor
                            ? {
                                colorValue,
                                satValue,
                                onChange: setColor,
                            }
                            : undefined,
                    }
                    : null
            }
        />
    );
}
