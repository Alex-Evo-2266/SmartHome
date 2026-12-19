import { useTranslation } from 'react-i18next';

import '../style.scss'

export interface DeviceWidgetHeaderProps {
    icon: React.ReactNode;
    title: React.ReactNode;
    statusText?: React.ReactNode;
    active?: boolean;
    demo?: boolean;
    control?: React.ReactNode;
    className?: string;
}

/**
 * Общий заголовок виджета устройства: иконка, название,
 * строка состояния и опциональный элемент управления справа.
 */
export function DeviceWidgetHeader({
    icon,
    title,
    statusText,
    active = false,
    demo = false,
    control,
    className = "",
}: DeviceWidgetHeaderProps) {
    const { t } = useTranslation();

    return (
        <div className={`device-widget-header ${className}`}>
            <div className="device-widget-header__device">
                <div
                    className={
                        `device-widget-header__icon${
                            active ? " device-widget-header__icon_active" : ""
                        }`
                    }
                >
                    {icon}
                </div>
                <div className="device-widget-header__text">
                    <div className="device-widget-header__title">
                        {title}
                        {demo && (
                            <span className="device-widget-header__demo">
                                {t("dashboards.widgetsCommon.demo")}
                            </span>
                        )}
                    </div>
                    {statusText !== undefined && (
                        <div
                            className={
                                `device-widget-header__status${
                                    active
                                        ? " device-widget-header__status_active"
                                        : ""
                                }`
                            }
                        >
                            {statusText}
                        </div>
                    )}
                </div>
            </div>
            {control}
        </div>
    );
}
