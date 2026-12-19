import '../style.scss'

export interface BatteryIndicatorProps {
    value: number | null;
}

/**
 * Компактный индикатор заряда батареи устройства.
 */
export function BatteryIndicator({ value }: BatteryIndicatorProps) {
    if (value === null || Number.isNaN(value)) {
        return null;
    }

    const level =
        value > 60 ? "high" :
        value > 25 ? "medium" :
        "low";

    return (
        <div
            className={`battery-indicator battery-indicator_${level}`}
            title={`${Math.round(value)}%`}
        >
            <span className="battery-indicator__icon">🔋</span>
            <span>{Math.round(value)}%</span>
        </div>
    );
}
