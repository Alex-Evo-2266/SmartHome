import { Dashboard, GearIcon, Home, LogoutIcon, Plug, Room } from 'alex-evo-sh-ui-kit'
import { NavigationButton as NB } from 'alex-evo-sh-ui-kit'
import { useTranslation } from 'react-i18next'

import { useAuth } from 'alex-evo-sh-auth'

export const useMainButtons = (): NB[] => {
  const { logout } = useAuth()
  const { t } = useTranslation()
  return [
    { text: t("navigation.home"), type: "link", to: "/home", icon: <Home/> },
    { text: t("navigation.devices"), type: "link", to: "/device", icon: <Plug/> },
    { text: t("navigation.rooms"), type: "link", to: "/room", icon: <Room/> },
    { text: t("navigation.automation"), type: "link", to: "/automation", icon: <Plug/> },
    { text: t("navigation.settings"), type: "link", to: "/settings", icon: <GearIcon/> },
    { text: t("navigation.dashboards"), type: "link", to: "/dashboard", icon: <Dashboard/>},
    { text: t("navigation.logout"), type: "button", icon: <LogoutIcon/>, onClick: logout }
  ]
}
