import { Button } from 'alex-evo-sh-ui-kit';
import { useTranslation } from 'react-i18next';

import '../style.scss'

export interface CurtainsButtonsProps {
    canOpenClose: boolean;
    canStop: boolean;
    disabled?: boolean;
    onOpen: () => void;
    onClose: () => void;
    onStop: () => void;
}

/**
 * Кнопки управления шторами: открыть / стоп / закрыть.
 * Набор кнопок зависит от реально доступных полей устройства.
 */
export function CurtainsButtons({
    canOpenClose,
    canStop,
    disabled = false,
    onOpen,
    onClose,
    onStop,
}: CurtainsButtonsProps) {
    const { t } = useTranslation();

    return (
        <div className="curtains-buttons">
            {canOpenClose && (
                <Button
                    size="small"
                    styleType="outline"
                    disabled={disabled}
                    onClick={onOpen}
                >
                    {t("dashboards.widgetsCommon.open")}
                </Button>
            )}
            {canStop && (
                <Button
                    size="small"
                    styleType="outline"
                    disabled={disabled}
                    onClick={onStop}
                >
                    {t("dashboards.widgetsCommon.stop")}
                </Button>
            )}
            {canOpenClose && (
                <Button
                    size="small"
                    styleType="outline"
                    disabled={disabled}
                    onClick={onClose}
                >
                    {t("dashboards.widgetsCommon.close")}
                </Button>
            )}
        </div>
    );
}
