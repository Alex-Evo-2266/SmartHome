import { Button, Plus } from "alex-evo-sh-ui-kit"
import { useTranslation } from "react-i18next"

import { SettingsSubheader } from "./SettingsSubheader"
import { MenuSettingsPanel } from "../../../widgets/MenuSettings"

export const MenuSettingsPage = () => {

    const { t } = useTranslation()

    return(
        <div className="container-page" style={{display: "flex", flexDirection: "column", gap: "5px"}}>
            <MenuSettingsPanel renderHeader={(actions) => (
                <SettingsSubheader
                    title={t("settings.menuSettings")}
                    actions={
                        <>
                            <Button onClick={actions.onAdd}>
                                <Plus style={{top: "5px"}}/> {t("settings.menu.addItem")}
                            </Button>
                            <Button onClick={actions.onSave}>{t("common.save")}</Button>
                            <Button styleType="outline" onClick={actions.onReset}>
                                {t("settings.menu.reset")}
                            </Button>
                        </>
                    }
                />
            )}/>
        </div>
    )
}
