
import { useTranslation } from "react-i18next"
import "./BatteryLevel.scss"

interface BatteryLevelProps {
    value: number | null | undefined
}

export const BatteryLevel: React.FC<BatteryLevelProps> = ({ value }) => {
    const { t } = useTranslation()

    if (value === null || value === undefined || !Number.isFinite(Number(value))) {
        return null
    }

    const percentage = Math.min(100, Math.max(0, Math.round(value)))

    const levelClass =
        percentage <= 15
            ? "battery-level--low"
            : percentage <= 30
                ? "battery-level--medium"
                : "battery-level--normal"

    return (
        <div className="battery-level">
            <div className="battery-level__header">
                <div className="battery-level__title">
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <rect x="2" y="7" width="18" height="10" rx="2" />
                        <path d="M22 10v4" />
                        <path d="M6 10v4" />
                    </svg>

                    <span>{t("devices.batteryLevel")}</span>
                </div>

                <span className="battery-level__value">
                    {percentage}%
                </span>
            </div>

            <div
                className={`battery-level__track ${levelClass}`}
                role="progressbar"
                aria-valuenow={percentage}
                aria-valuemin={0}
                aria-valuemax={100}
            >
                <div
                    className="battery-level__progress"
                    style={{ width: `${percentage}%` }}
                />
            </div>
        </div>
    )
}
