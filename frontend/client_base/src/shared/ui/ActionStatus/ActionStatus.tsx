
import { useTranslation } from "react-i18next"
import "./ActionStatus.scss"

interface ActionStatusProps {
    value: string | number | null | undefined
}

export const ActionStatus: React.FC<ActionStatusProps> = ({ value }) => {
    const { t } = useTranslation()

    if (value === undefined) {
        return null
    }

    return (
        <div className="action-status">
            <div className="action-status__icon">
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <path d="M12 3v4" />
                    <path d="M8 5.5a8 8 0 1 0 8 0" />
                    <path d="M12 12v4" />
                </svg>
            </div>

            <div className="action-status__content">
                <span className="action-status__label">
                    {t("devices.lastAction")}
                </span>

                <span className="action-status__value">
                    {String(value)}
                </span>
            </div>

            <span className="action-status__indicator" />
        </div>
    )
}
