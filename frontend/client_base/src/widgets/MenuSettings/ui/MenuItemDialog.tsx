import { BaseActionCard, BasicTemplateDialog, Button, IconsSelect, TextField } from "alex-evo-sh-ui-kit"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { MenuItemConfig } from "../../../entites/menuConfig"
import { isValidMenuUrl } from "../lib/menuEdit"

interface MenuItemDialogProps {
  item?: MenuItemConfig
  onHide: () => void
  onSave: (data: { label: string, url: string, icon?: string }) => void
}

export const MenuItemDialog: React.FC<MenuItemDialogProps> = ({ item, onHide, onSave }) => {

  const { t } = useTranslation()

  const [label, setLabel] = useState(item?.label ?? "")
  const [url, setUrl] = useState(item?.url ?? "")
  const [icon, setIcon] = useState<string | undefined>(item?.icon)
  const [urlError, setUrlError] = useState(false)

  const handleSave = () => {
    if (!label.trim() || !isValidMenuUrl(url)) {
      setUrlError(!isValidMenuUrl(url))
      return
    }
    onSave({ label: label.trim(), url: url.trim(), icon })
  }

  return (
    <BasicTemplateDialog
      header={item ? t("settings.menu.editItem") : t("settings.menu.addItem")}
      action={
        <BaseActionCard>
          <Button styleType="text" onClick={onHide}>{t("common.cancel")}</Button>
          <Button styleType="text" onClick={handleSave}>{t("common.save")}</Button>
        </BaseActionCard>
      }
      onHide={onHide}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "10px", minWidth: "280px" }}>
        <TextField
          border
          placeholder={t("settings.menu.itemLabel")}
          value={label}
          onChange={(value: string) => setLabel(value)}
        />
        <TextField
          border
          placeholder={t("settings.menu.itemUrl")}
          value={url}
          error={urlError}
          errorText={t("settings.menu.itemUrlError")}
          onChange={(value: string) => { setUrl(value); setUrlError(false) }}
        />
        <IconsSelect
          placeholder={t("settings.menu.itemIcon")}
          value={icon}
          onChange={(id: string) => setIcon(id)}
        />
      </div>
    </BasicTemplateDialog>
  )
}
