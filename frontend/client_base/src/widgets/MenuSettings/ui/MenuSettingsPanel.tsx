import {
  ArrowUp,
  BaseActionCard,
  BasicTemplateDialog,
  Button,
  Card,
  Check,
  CircleMinus,
  IconButton,
  IMenuItem,
  ListContainer,
  ListItem,
  MoreVertical,
  Pen,
  Plus,
  ScreenSize,
  Trash,
  Typography,
  useScreenSize,
} from "alex-evo-sh-ui-kit"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { v4 as uuidv4 } from "uuid"

import { MenuItemDialog } from "./MenuItemDialog"
import { MenuConfig, MenuGroup, MenuItemConfig, notifyMenuConfigChanged, useMenuConfigAPI } from "../../../entites/menuConfig"
import { useNavigationData } from "../../../entites/navigation"
import { IconButtonMenu, SelectField } from "../../../shared"
import { useSnackbar } from "../../../shared/lib/hooks/snackbar.hook"
import { Loading } from "../../../shared/ui/Loading"
import { getCustomItemIcon, getSystemMenuDefs } from "../../Navigation"
import { buildEditableItems } from "../lib/menuEdit"

import "./MenuSettingsPanel.scss"

interface ItemDialogState {
  open: boolean
  item?: MenuItemConfig
}

export interface MenuSettingsActions {
  onAdd: () => void
  onSave: () => void
  onReset: () => void
}

interface MenuSettingsPanelProps {
  /**
   * Позволяет вынести заголовок и кнопки управления из карточки,
   * например в верхнюю панель страницы. При передаче renderHeader
   * нижний блок кнопок не отображается.
   */
  renderHeader?: (actions: MenuSettingsActions) => React.ReactNode
}

export const MenuSettingsPanel: React.FC<MenuSettingsPanelProps> = ({ renderHeader }) => {

  const { t } = useTranslation()
  const { showSnackbar } = useSnackbar()
  const { navigation } = useNavigationData()
  const { getMenuConfig, saveMenuConfig, resetMenuConfig, loading } = useMenuConfigAPI()
  const { screen } = useScreenSize()

  const [items, setItems] = useState<MenuItemConfig[]>([])
  const [dialog, setDialog] = useState<ItemDialogState>({ open: false })
  const [resetDialog, setResetDialog] = useState(false)

  const isMobile = screen === ScreenSize.MOBILE

  const defs = useMemo(
    () => getSystemMenuDefs(t, navigation),
    [t, navigation]
  )

  const defsById = useMemo(
    () => new Map(defs.map(def => [def.id, def])),
    [defs]
  )

  const loadConfig = useCallback(async () => {
    const config = await getMenuConfig()
    if (config !== undefined)
      setItems(buildEditableItems(defs, config))
  }, [getMenuConfig, defs])

  useEffect(() => {
    loadConfig()
  }, [loadConfig])

  const updateItem = useCallback((id: string, patch: Partial<MenuItemConfig>) => {
    setItems(prev => prev.map(item => item.id === id ? { ...item, ...patch } : item))
  }, [])

  const moveItem = useCallback((index: number, offset: number) => {
    setItems(prev => {
      const target = index + offset
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return next
    })
  }, [])

  const deleteItem = useCallback((id: string) => {
    setItems(prev => prev.filter(item => item.id !== id))
  }, [])

  const saveDialogItem = useCallback((data: { label: string, url: string, icon?: string }) => {
    setItems(prev => {
      if (dialog.item)
        return prev.map(item => item.id === dialog.item?.id ? { ...item, ...data } : item)
      return [...prev, {
        id: `custom:${uuidv4()}`,
        type: "custom",
        visible: true,
        group: "main",
        ...data
      }]
    })
    setDialog({ open: false })
  }, [dialog.item])

  const handleSave = useCallback(async () => {
    const result = await saveMenuConfig({ items } as MenuConfig)
    if (result === undefined) return
    notifyMenuConfigChanged()
    showSnackbar(t("settings.menu.saved"), {}, 5000)
  }, [items, saveMenuConfig, showSnackbar, t])

  const handleReset = useCallback(async () => {
    await resetMenuConfig()
    setResetDialog(false)
    setItems(buildEditableItems(defs, null))
    notifyMenuConfigChanged()
    showSnackbar(t("settings.menu.restored"), {}, 5000)
  }, [resetMenuConfig, defs, showSnackbar, t])

  const headerActions = useMemo<MenuSettingsActions>(() => ({
    onAdd: () => setDialog({ open: true }),
    onSave: handleSave,
    onReset: () => setResetDialog(true)
  }), [handleSave])

  const groupOptions = useMemo(() => [
    { title: t("settings.menu.groupMain"), value: "main" },
    { title: t("settings.menu.groupOther"), value: "other" },
  ], [t])

  const downArrow = useMemo(() => (
    <span style={{ display: "inline-flex", transform: "rotate(180deg)" }}><ArrowUp/></span>
  ), [])

  const getItemMenu = useCallback((item: MenuItemConfig, index: number): IMenuItem[] => {
    const menuItems: IMenuItem[] = [
      item.visible
        ? {
            title: t("settings.menu.disable"),
            icon: <CircleMinus/>,
            onClick: () => updateItem(item.id, { visible: false })
          }
        : {
            title: t("settings.menu.enable"),
            icon: <Check/>,
            onClick: () => updateItem(item.id, { visible: true })
          }
    ]
    if (isMobile) {
      menuItems.push(
        {
          title: t("settings.menu.moveUp"),
          icon: <ArrowUp/>,
          disabled: index === 0,
          onClick: () => moveItem(index, -1)
        },
        {
          title: t("settings.menu.moveDown"),
          icon: downArrow,
          disabled: index === items.length - 1,
          onClick: () => moveItem(index, 1)
        },
        {
          title: item.group === "main"
            ? t("settings.menu.moveToOther")
            : t("settings.menu.moveToMain"),
          onClick: () => updateItem(item.id, { group: item.group === "main" ? "other" : "main" })
        }
      )
    }
    if (item.type === "custom") {
      menuItems.push(
        {
          title: t("common.edit"),
          icon: <Pen/>,
          onClick: () => setDialog({ open: true, item })
        },
        {
          title: t("common.delete"),
          icon: <Trash/>,
          onClick: () => deleteItem(item.id)
        }
      )
    }
    return menuItems
  }, [t, isMobile, items.length, updateItem, moveItem, deleteItem, downArrow])

  const renderRow = (item: MenuItemConfig, index: number) => {
    const def = item.type === "system" ? defsById.get(item.id) : undefined
    const icon = item.type === "custom" ? getCustomItemIcon(item.icon) : def?.icon
    const text = item.type === "custom" ? item.label ?? item.id : def?.text ?? item.id

    const control = isMobile ? (
      <IconButtonMenu
        transparent
        icon={<MoreVertical/>}
        autoHide
        blocks={[{ items: getItemMenu(item, index) }]}
      />
    ) : (
      <div className="menu-settings-item__control">
        <IconButton
          transparent
          size="small"
          icon={<ArrowUp/>}
          disabled={index === 0}
          onClick={() => moveItem(index, -1)}
        />
        <IconButton
          transparent
          size="small"
          icon={downArrow}
          disabled={index === items.length - 1}
          onClick={() => moveItem(index, 1)}
        />
        <SelectField
          border
          className="menu-settings-item__group"
          value={item.group}
          items={groupOptions}
          onChange={(value: string) => updateItem(item.id, { group: value as MenuGroup })}
        />
        <IconButtonMenu
          transparent
          icon={<MoreVertical/>}
          autoHide
          blocks={[{ items: getItemMenu(item, index) }]}
        />
      </div>
    )

    return (
      <ListItem
        key={item.id}
        className={`menu-settings-item${item.visible ? "" : " menu-settings-item_hidden"}${isMobile ? " menu-settings-item_mobile" : ""}`}
        hovered={false}
        icon={icon}
        header={text}
        text={item.type === "custom" ? item.url : undefined}
        control={control}
      />
    )
  }

  return (
    <>
      { renderHeader?.(headerActions) }
      <Card header={renderHeader ? undefined : t("settings.menu.title")}>
        { loading ? <Loading/> : null }
        <ListContainer transparent className="menu-settings-list">
          {items.map(renderRow)}
        </ListContainer>
        {
          !renderHeader &&
          <div className="menu-settings-actions">
            <Button onClick={() => setDialog({ open: true })}>
              <Plus/> {t("settings.menu.addItem")}
            </Button>
            <Button onClick={handleSave}>{t("common.save")}</Button>
            <Button styleType="outline" onClick={() => setResetDialog(true)}>
              {t("settings.menu.reset")}
            </Button>
          </div>
        }
      </Card>
      {
        dialog.open &&
        <MenuItemDialog
          item={dialog.item}
          onHide={() => setDialog({ open: false })}
          onSave={saveDialogItem}
        />
      }
      {
        resetDialog &&
        <BasicTemplateDialog
          header={t("settings.menu.reset")}
          action={
            <BaseActionCard>
              <Button styleType="text" onClick={() => setResetDialog(false)}>{t("common.cancel")}</Button>
              <Button styleType="text" onClick={handleReset}>{t("common.ok")}</Button>
            </BaseActionCard>
          }
          onHide={() => setResetDialog(false)}
        >
          <Typography type="body">{t("settings.menu.resetConfirm")}</Typography>
        </BasicTemplateDialog>
      }
    </>
  )
}
