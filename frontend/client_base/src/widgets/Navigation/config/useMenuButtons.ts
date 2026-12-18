import { useAuth } from 'alex-evo-sh-auth'
import { NavigationButton as NB } from 'alex-evo-sh-ui-kit'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { applyMenuConfig, getSystemMenuDefs } from './menuItems'
import { MENU_CONFIG_CHANGED_EVENT, MenuConfig, useMenuConfigAPI } from '../../../entites/menuConfig'
import { useNavigationData } from '../../../entites/navigation'

/**
 * Собирает итоговое меню приложения:
 *
 * 1. стандартная структура меню (системные пункты + пункты модулей)
 * 2. пользовательская конфигурация из PageService
 * 3. применение видимости, порядка, группировки
 *    и пользовательских пунктов
 *
 * Конфигурация запрашивается заново при смене пользователя,
 * поэтому настройки одного пользователя не попадают к другому.
 */
export const useMenuButtons = (): { mainBtn: NB[], otherBtn: NB[] } => {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const { navigation } = useNavigationData()
  const { getMenuConfig } = useMenuConfigAPI()

  const [config, setConfig] = useState<MenuConfig | null>(null)

  const userId = user?.userId

  useEffect(() => {
    let active = true
    setConfig(null)
    const load = async () => {
      const data = await getMenuConfig()
      if (active && data) setConfig(data)
    }
    if (userId) load()
    window.addEventListener(MENU_CONFIG_CHANGED_EVENT, load)
    return () => {
      active = false
      window.removeEventListener(MENU_CONFIG_CHANGED_EVENT, load)
    }
  }, [getMenuConfig, userId])

  const defs = useMemo(
    () => getSystemMenuDefs(t, navigation),
    [t, navigation]
  )

  return useMemo(
    () => applyMenuConfig(defs, config, logout),
    [defs, config, logout]
  )
}
