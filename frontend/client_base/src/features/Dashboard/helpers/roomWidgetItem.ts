import {
    TypeFieldWidget,
    WidgetStoreItem,
} from '@src/entites/dashboard/types/typeData';
import i18n from "@src/shared/lib/i18n";

interface RoomWidgetItemOptions {
    id: string;
    component: WidgetStoreItem["component"];
    nameKey: string;
    descriptionKey: string;
    titleDefaultKey: string;
}

/**
 * Фабрика описания комнатного виджета для WidgetStore.
 * Настройки: заголовок + выбор комнаты.
 */
export function roomWidgetItem({
    id,
    component,
    nameKey,
    descriptionKey,
    titleDefaultKey,
}: RoomWidgetItemOptions): WidgetStoreItem {
    return {
        id,

        component,

        get name() { return i18n.t(nameKey) },

        get description() { return i18n.t(descriptionKey) },

        settings: [

            {
                data_name: "title",
                type: TypeFieldWidget.TEXT,
                sourse: "manula",
                readonly: true,
                get lable() { return i18n.t("dashboards.fields.title") },
                get default() { return i18n.t(titleDefaultKey) },
            },

            {
                data_name: "room",
                type: TypeFieldWidget.ROOM,
                sourse: "room",
                readonly: true,
                get lable() { return i18n.t("dashboards.fields.room") },
            },

        ],
    };
}
