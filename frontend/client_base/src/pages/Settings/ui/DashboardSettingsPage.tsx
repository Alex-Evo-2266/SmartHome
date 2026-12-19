import { Button, Plus } from "alex-evo-sh-ui-kit"
import { useTranslation } from "react-i18next"

import { SettingsSubheader } from "./SettingsSubheader"
import { DashboardsPage } from "../../Dashboards/ui/Dashboards"

export const DashboardSettingsPage = () => {

    const { t } = useTranslation()

    return(
        <div className="container-page" style={{display: "flex", flexDirection: "column", gap: "5px"}}>
            <DashboardsPage renderHeader={(actions) => (
                <SettingsSubheader
                    title={t("settings.dashboardSettings")}
                    actions={
                        <Button onClick={actions.onAdd}>
                            <Plus/> {t("dashboards.createTitle")}
                        </Button>
                    }
                />
            )}/>
        </div>
    )
}
