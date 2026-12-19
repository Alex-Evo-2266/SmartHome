import '../style.scss'

export interface SliderRowProps {
    label: React.ReactNode;
    valueText: React.ReactNode;
    min?: number;
    max?: number;
    step?: number;
    value: number;
    disabled?: boolean;
    accentColor?: string;
    onChange: (value: number) => void;
    className?: string;
}

/**
 * Строка регулировки числового значения:
 * подпись, текущее значение и ползунок.
 */
export function SliderRow({
    label,
    valueText,
    min = 0,
    max = 100,
    step = 1,
    value,
    disabled = false,
    accentColor,
    onChange,
    className = "",
}: SliderRowProps) {
    return (
        <div className={`slider-row ${className}`}>
            <div className="slider-row__header">
                <span>{label}</span>
                <b>{valueText}</b>
            </div>
            <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={value}
                disabled={disabled}
                style={
                    accentColor
                        ? { accentColor }
                        : undefined
                }
                onChange={e => onChange(Number(e.target.value))}
            />
        </div>
    );
}
