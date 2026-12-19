import { useTranslation } from "react-i18next"

import { SettingsSubheader } from "./SettingsSubheader"
import { SettingsEditor } from "../../../widgets/ServerConfig"

export const ServerSettingsPage = () => {

    const { t } = useTranslation()

    return(
        <div className="container-page" style={{display: "flex", flexDirection: "column", gap: "5px"}}>
            <SettingsSubheader title={t("settings.serverSettings")}/>
            <SettingsEditor config_prefix="/api-devices" header={t("settings.serverSettings")}/>
            <SettingsEditor config_prefix="/api-modules-manager" header={t("settings.managerSettings")}/>
        </div>
    )
}
