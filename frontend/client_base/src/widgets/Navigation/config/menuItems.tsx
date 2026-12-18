import { NavigationItem } from '@src/entites/navigation'
import { Addons, Dashboard, GearIcon, Home, LinkIcon, LogoutIcon, Plug, Room, getIcons } from 'alex-evo-sh-ui-kit'
import { NavigationButton as NB } from 'alex-evo-sh-ui-kit'
import { IconName } from 'alex-evo-sh-ui-kit'
import { TFunction } from 'i18next'
import { ReactNode } from 'react'

import { MenuConfig, MenuGroup, MenuItemConfig } from '../../../entites/menuConfig'

export interface MenuItemDef {
  id: string
  group: MenuGroup
  text: string
  icon: ReactNode
}

export const LOGOUT_ITEM_ID = 'logout'
export const MANAGER_ITEM_ID = '/manager'

/**
 * Стандартные пункты меню со стабильными идентификаторами.
 *
 * id совпадает с маршрутом для ссылок,
 * logout — отдельный системный пункт-кнопка.
 */
export const getSystemMenuDefs = (t: TFunction, navigation: NavigationItem[]): MenuItemDef[] => [
  { id: '/home', group: 'main', text: t('navigation.home'), icon: <Home/> },
  { id: '/device', group: 'main', text: t('navigation.devices'), icon: <Plug/> },
  { id: '/room', group: 'main', text: t('navigation.rooms'), icon: <Room/> },
  { id: '/automation', group: 'main', text: t('navigation.automation'), icon: <Plug/> },
  { id: '/settings', group: 'main', text: t('navigation.settings'), icon: <GearIcon/> },
  { id: '/dashboard', group: 'main', text: t('navigation.dashboards'), icon: <Dashboard/> },
  { id: LOGOUT_ITEM_ID, group: 'main', text: t('navigation.logout'), icon: <LogoutIcon/> },
  { id: MANAGER_ITEM_ID, group: 'other', text: t('navigation.moduleManager'), icon: <Addons/> },
  ...navigation.map(item => ({
    id: `module:${item.service}${item.path}`,
    group: 'other' as MenuGroup,
    text: item.page_name,
    icon: <></>
  }))
]

export const getCustomItemIcon = (iconName?: string): ReactNode => {
  const IconComponent = iconName ? getIcons(iconName as IconName) : undefined
  return IconComponent ? <IconComponent/> : <LinkIcon/>
}

const defToButton = (def: MenuItemDef, logout: () => void): NB => {
  if (def.id === LOGOUT_ITEM_ID)
    return { type: 'button', text: def.text, icon: def.icon, onClick: logout }
  return { type: 'link', to: def.id, text: def.text, icon: def.icon }
}

const customToButton = (item: MenuItemConfig): NB => {
  const icon = getCustomItemIcon(item.icon)
  const text = item.label ?? ''
  const url = item.url ?? '/'
  if (url.startsWith('/'))
    return { type: 'link', to: url, text, icon }
  return {
    type: 'button',
    text,
    icon,
    onClick: () => window.open(url, '_blank', 'noopener,noreferrer')
  }
}

/**
 * Применяет пользовательскую конфигурацию поверх стандартного меню.
 *
 * - порядок следует порядку config.items
 * - скрытые пункты не отображаются и не возвращаются
 *   при повторной загрузке модулей
 * - пункты, которых нет в конфигурации (например, новые модули),
 *   добавляются в конец своей группы по умолчанию
 * - пустая конфигурация — стандартное меню без изменений
 */
export const applyMenuConfig = (
  defs: MenuItemDef[],
  config: MenuConfig | null | undefined,
  logout: () => void
): { mainBtn: NB[], otherBtn: NB[] } => {

  if (!config || config.items.length === 0)
    return {
      mainBtn: defs.filter(d => d.group === 'main').map(d => defToButton(d, logout)),
      otherBtn: defs.filter(d => d.group === 'other').map(d => defToButton(d, logout))
    }

  const byId = new Map(defs.map(d => [d.id, d]))
  const used = new Set<string>()
  const main: NB[] = []
  const other: NB[] = []

  for (const item of config.items) {
    used.add(item.id)
    if (!item.visible) continue
    const target = item.group === 'main' ? main : other
    if (item.type === 'custom') {
      target.push(customToButton(item))
      continue
    }
    const def = byId.get(item.id)
    if (def) target.push(defToButton(def, logout))
  }

  for (const def of defs) {
    if (used.has(def.id)) continue
    ;(def.group === 'main' ? main : other).push(defToButton(def, logout))
  }

  return { mainBtn: main, otherBtn: other }
}
