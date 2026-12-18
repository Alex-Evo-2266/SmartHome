import { useTranslation } from "react-i18next"

import { MenuSettingsPanel } from "../../../widgets/MenuSettings"
import { SettingsEditor } from "../../../widgets/ServerConfig"

export const SettingsPage = () => {

    const { t } = useTranslation()

    return(
        <div className="settings-page container-page" style={{display: "flex", flexDirection: "column", gap: "5px"}}>
            <MenuSettingsPanel/>
            <SettingsEditor config_prefix="/api-devices" header={t("settings.serverSettings")}/>
            <SettingsEditor config_prefix="/api-modules-manager" header={t("settings.managerSettings")}/>
        </div>
    )
}