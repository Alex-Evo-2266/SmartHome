export type MenuItemType = 'system' | 'custom'

export type MenuGroup = 'main' | 'other'

export interface MenuItemConfig {
    id: string
    type: MenuItemType
    visible: boolean
    group: MenuGroup
    label?: string
    url?: string
    icon?: string
}

export interface MenuConfig {
    items: MenuItemConfig[]
    updated_at?: string | null
}

export const MENU_CONFIG_CHANGED_EVENT = 'smarthome:menu-config-changed'

export const notifyMenuConfigChanged = () => {
    window.dispatchEvent(new Event(MENU_CONFIG_CHANGED_EVENT))
}
