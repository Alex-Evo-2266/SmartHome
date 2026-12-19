import { useTranslation } from 'react-i18next';

import '../style.scss'

/**
 * Заглушка комнатного виджета: в комнате
 * нет устройств нужной категории.
 */
export function RoomEmpty() {
    const { t } = useTranslation();

    return (
        <div className="room-widget-empty">
            {t("dashboards.widgetsCommon.noRoomDevices")}
        </div>
    );
}
