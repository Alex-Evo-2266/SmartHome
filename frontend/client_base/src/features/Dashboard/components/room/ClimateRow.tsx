
import {
    DeviceSchema,
} from '@src/entites/devices';
import {
    ConditionerIcon,
    Switch,
} from 'alex-evo-sh-ui-kit';
import { useTranslation } from 'react-i18next';

import { useClimateDeviceData } from '../../hooks/useDeviceWidgetsData';
import { BatteryIndicator } from '../shared/BatteryIndicator';
import '../style.scss'

export interface ClimateModeControl {
    value: boolean;
    disabled?: boolean;
    onChange: (value: boolean) => void;
}

export interface ClimateRowProps {
    name: string;
    tempValue: number | null;
    batteryValue: number | null;
    heat?: ClimateModeControl | null;
    cool?: ClimateModeControl | null;
}

/**
 * Строка климатического устройства в комнатном виджете.
 * Презентационный компонент: данные получает через props.
 */
export function ClimateRow({
    name,
    tempValue,
    batteryValue,
    heat = null,
    cool = null,
}: ClimateRowProps) {
    const { t } = useTranslation();

    return (
        <div className="room-climate-row">
            <div className="room-climate-row__main">
                <div className="room-climate-row__icon">
                    <ConditionerIcon />
                </div>
                <div className="room-climate-row__text">
                    <div className="room-climate-row__title">
                        {name}
                    </div>
                    <div className="room-climate-row__status">
                        {tempValue !== null
                            ? `${tempValue.toFixed(1)}°`
                            : "—"
                        }
                    </div>
                </div>
                <BatteryIndicator value={batteryValue} />
            </div>
            {(heat || cool) && (
                <div className="room-climate-row__modes">
                    {heat && (
                        <div
                            className={
                                `climate-control__mode${
                                    heat.value
                                        ? " climate-control__mode_heat"
                                        : ""
                                }`
                            }
                        >
                            <span>{t("deviceFields.heat")}</span>
                            <Switch
                                checked={heat.value}
                                disabled={heat.disabled}
                                onChange={(
                                    e: React.ChangeEvent<HTMLInputElement>
                                ) => heat.onChange(e.target.checked)}
                            />
                        </div>
                    )}
                    {cool && (
                        <div
                            className={
                                `climate-control__mode${
                                    cool.value
                                        ? " climate-control__mode_cool"
                                        : ""
                                }`
                            }
                        >
                            <span>{t("deviceFields.cool")}</span>
                            <Switch
                                checked={cool.value}
                                disabled={cool.disabled}
                                onChange={(
                                    e: React.ChangeEvent<HTMLInputElement>
                                ) => cool.onChange(e.target.checked)}
                            />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

/**
 * Строка климатического устройства,
 * подключённая к живым данным.
 */
export function RoomClimateRowConnected({
    device,
}: { device: DeviceSchema }) {

    const {
        tempValue,
        batteryValue,
        heatValue,
        heatField,
        updateHeat,
        coolValue,
        coolField,
        updateCool,
    } = useClimateDeviceData(device);

    return (
        <ClimateRow
            name={device.name}
            tempValue={tempValue}
            batteryValue={batteryValue}
            heat={
                heatField
                    ? {
                        value: heatValue,
                        disabled: heatField.read_only,
                        onChange: updateHeat,
                    }
                    : null
            }
            cool={
                coolField
                    ? {
                        value: coolValue,
                        disabled: coolField.read_only,
                        onChange: updateCool,
                    }
                    : null
            }
        />
    );
}
