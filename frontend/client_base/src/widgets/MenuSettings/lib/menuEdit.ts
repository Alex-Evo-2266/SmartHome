import { MenuConfig, MenuItemConfig } from '../../../entites/menuConfig'
import { MenuItemDef } from '../../Navigation'

/**
 * Формирует редактируемый список пунктов меню:
 * сохранённая конфигурация + системные пункты,
 * которых в ней ещё нет (например, новые модули).
 *
 * Системные пункты, которых больше нет среди defs
 * (удалённый модуль), исключаются.
 */
export const buildEditableItems = (
  defs: MenuItemDef[],
  config: MenuConfig | null | undefined
): MenuItemConfig[] => {
  const items: MenuItemConfig[] = config?.items?.length
    ? config.items
        .filter(item => item.type === 'custom' || defs.some(def => def.id === item.id))
        .map(item => ({ ...item }))
    : []

  for (const def of defs) {
    if (!items.some(item => item.id === def.id))
      items.push({ id: def.id, type: 'system', visible: true, group: def.group })
  }

  return items
}

/**
 * Внутренний маршрут (начинается с /, но не //)
 * или внешний http(s) URL.
 */
export const isValidMenuUrl = (url: string): boolean => {
  const value = url.trim()
  if (value.startsWith('/')) return !value.startsWith('//')
  return /^https?:\/\//i.test(value)
}
