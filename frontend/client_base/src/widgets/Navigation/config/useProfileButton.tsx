import { useAuth } from 'alex-evo-sh-auth'
import { NavigationBtn } from 'alex-evo-sh-ui-kit'
import { useTranslation } from 'react-i18next'

import { AUTH_SERVICE_PREFIX } from '../../../const'
import { UserAvatar } from '../../../shared'

/** Страница личных настроек пользователя в AuthService (единая сессия, тот же origin). */
export const PROFILE_URL = `${AUTH_SERVICE_PREFIX}/settings`

export const useProfileButton = (): NavigationBtn | undefined => {
  const { user } = useAuth()
  const { t } = useTranslation()

  if (!user) return undefined

  const goProfile = () => window.location.assign(PROFILE_URL)

  return {
    type: 'button',
    text: user.userName?.trim() || t('navigation.myProfile'),
    icon: (
      <UserAvatar
        name={user.userName}
        size={32}
        title={t('navigation.myProfile')}
        onClick={goProfile}
      />
    ),
    onClick: goProfile
  }
}
