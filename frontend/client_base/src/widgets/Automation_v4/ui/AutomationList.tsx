import { Automation, useAutomationAPI } from "@src/entites/automation_v4"
import { BaseActionCard, Button, Card, FilterGroup, ListContainer, SearchAndFilter, SelectedFilters } from "alex-evo-sh-ui-kit"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router-dom"

import './style.scss'
import { AutomationEditor } from "./AutomationEditor"
import { AutomationItem } from "./AutomationItem"

function matchesFilterFromSelected(
  automation: Automation,
  filters: SelectedFilters
): boolean {
  for (const key in filters) {
    const filterValues = filters[key];

    // Пропустить группу, если она пустая (ничего не выбрано)
    if (!filterValues || filterValues.length === 0) {
      continue;
    }

    const value = automation[key as keyof Automation];

    if (value === undefined) return false;

    if (!filterValues.includes(String(value))) {
        return false;
    }
  }

  return true;
}

export const AutomationCard = () => {

    const {getAutomationAll} = useAutomationAPI()
    const navigate = useNavigate()
    const { t } = useTranslation()
    const [automation, setAutomation] = useState<Automation[]>([])
    const [selectAutomation, setSelectAutomation] = useState<Automation | null>(null)
    const [searchQuery, setSearchQuery] = useState("")
    const [selectedFilters, setSelectedFilters] = useState<SelectedFilters>({})

    const getData = useCallback(async()=>{
        const data = await getAutomationAll()
        setAutomation(data)
    },[getAutomationAll])

    const updateAutomation = useCallback((updated: Automation) => {
        setAutomation(current => current.map(item => (
            item.id === updated.id ? updated : item
        )))
    }, [])

    const filteredAutomation = useMemo(()=>automation
        .filter(item => item.name.toLowerCase().includes(searchQuery.toLowerCase()))
        .filter(item => matchesFilterFromSelected(item, selectedFilters))
        .sort((a, b) => a.name.localeCompare(b.name)),[automation, searchQuery, selectedFilters]) 

    useEffect(()=>{
        getData()
    },[getData])

    const filters:FilterGroup[] = useMemo(() => [{
        name: t("automation.filters.isEnabled"),
        options: [t("automation.filters.enabled"), t("automation.filters.disabled")],
    }], [t])

    const handleChangeFilter = useCallback((changed: SelectedFilters) => {
        const raw: SelectedFilters = {}
        const groupName = t("automation.filters.isEnabled")
        const enabledLabel = t("automation.filters.enabled")
        if (changed[groupName]) {
            raw["is_enabled"] = changed[groupName].map(value => value === enabledLabel ? "true" : "false")
        }
        setSelectedFilters(raw)
    }, [t])

    const displayedSelectedFilters = useMemo<SelectedFilters>(() => ({
        [t("automation.filters.isEnabled")]: (selectedFilters["is_enabled"] ?? []).map(value =>
            value === "true" ? t("automation.filters.enabled") : t("automation.filters.disabled")),
    }), [selectedFilters, t])

    return(
        <>
        <Card header={t("automation.title")} className="automation-card">
            <SearchAndFilter border onSearch={setSearchQuery} onChangeFilter={handleChangeFilter} filters={filters} selectedFilters={displayedSelectedFilters}/>
            <ListContainer transparent>
            {
                filteredAutomation && filteredAutomation.map((item)=>(
                    <AutomationItem
                        automation={item}
                        key={`automation-${item.id}`}
                        onAutomationChange={updateAutomation}
                    />
                ))
            }
            </ListContainer>
            
            <BaseActionCard>
                <Button onClick={()=>navigate("/automation/new")}>
                    {t("automation.create")}
                </Button>
            </BaseActionCard>
        </Card>
        {
            selectAutomation !== null &&
            <AutomationEditor
                automation={selectAutomation}
                onChange={setSelectAutomation}
                onSave={()=>{}}
            />
        }
        </>
    )
}