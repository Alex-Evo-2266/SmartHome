import { usePrivilege } from "alex-evo-sh-auth"
import { ArrowRight, Card, Dashboard, GearIcon, MenuIcon, Typography } from "alex-evo-sh-ui-kit"
import { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"

import "./SettingsPage.scss"

interface SettingsCardData {
    path: string
    icon: ReactNode
    title: string
    description: string
}

export const SettingsPage = () => {

    const { t } = useTranslation()
    const isAdmin = usePrivilege("modules_manager")

    const userCards: SettingsCardData[] = [
        {
            path: "/settings/menu",
            icon: <MenuIcon/>,
            title: t("settings.menuSettings"),
            description: t("settings.menuSettingsDesc")
        },
        {
            path: "/settings/dashboard",
            icon: <Dashboard/>,
            title: t("settings.dashboardSettings"),
            description: t("settings.dashboardSettingsDesc")
        }
    ]

    const adminCards: SettingsCardData[] = [
        {
            path: "/settings/server",
            icon: <GearIcon/>,
            title: t("settings.serverSettings"),
            description: t("settings.serverSettingsDesc")
        }
    ]

    const renderCard = (card: SettingsCardData) => (
        <Link key={card.path} to={card.path} className="settings-card-link">
            <Card className="settings-card container_shadow-hover-2" elevation={2}>
                <div className="settings-card__content">
                    <div className="settings-card__icon">{card.icon}</div>
                    <div className="settings-card__text">
                        <Typography type="title">{card.title}</Typography>
                        <Typography type="small" className="settings-card__desc">{card.description}</Typography>
                    </div>
                    <div className="settings-card__arrow"><ArrowRight/></div>
                </div>
            </Card>
        </Link>
    )

    return(
        <div className="settings-page container-page">
            <section className="settings-section">
                <Typography type="heading">{t("settings.userSettings")}</Typography>
                <div className="settings-grid">
                    {userCards.map(renderCard)}
                </div>
            </section>
            {
                isAdmin &&
                <section className="settings-section">
                    <Typography type="heading">{t("settings.administration")}</Typography>
                    <div className="settings-grid">
                        {adminCards.map(renderCard)}
                    </div>
                </section>
            }
        </div>
    )
}
