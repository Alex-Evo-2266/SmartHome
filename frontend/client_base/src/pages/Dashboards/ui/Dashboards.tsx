import { Dashboard, useDashboardAPI } from "@src/entites/dashboard"
import { DialogPortal } from "@src/shared"
import { ArrowUp, Card, Dashboard as DashboardIcon, FAB, IconButton, ListContainer, ListItem, Plus, Search, TextDialog, ToolsIcon, Trash, Typography } from "alex-evo-sh-ui-kit"
import { useCallback, useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid';

import "./Dashboards.scss"

export interface DashboardsPageActions {
    onAdd: () => void
}

interface DashboardsPageProps {
    /**
     * Позволяет вынести заголовок и кнопку создания из страницы,
     * например в верхнюю панель раздела настроек. При передаче
     * renderHeader плавающая кнопка создания не отображается.
     */
    renderHeader?: (actions: DashboardsPageActions) => React.ReactNode
}

function sortDeshboard(dashboards: Dashboard[], activeDashboards: {id:string, title: string}[]){
    const ids = activeDashboards.map(item=>item.id)
    return dashboards.reduce((acc, item)=>{
        if(ids.includes(item.id)){
            acc[0].push(item)
        }else{
            acc[1].push(item)
        }
        return acc
    },[[],[]] as [Dashboard[],Dashboard[]])
}

export const DashboardsPage: React.FC<DashboardsPageProps> = ({ renderHeader }) => {

    const { t } = useTranslation()
    const {getDashboardsAll, createDashboard, getActiveDashboardsCard, activateDashboardCard, deactivateDashboardsCard} = useDashboardAPI()
    const [search, setSearchQuery] = useState("")
    const [addDeviceDialogVisible, setAddDeviceDialogVisible] = useState(false)
    const [dashboards, setDashboards] = useState<Dashboard[]>([])
    const [activeDashboards, setActiveDashboards] = useState<{id:string, title: string}[]>([])

    const navigate = useNavigate()

    const loadDashboard = useCallback(async() => {
        const data2 = await getActiveDashboardsCard()
        if(data2)
        {
            setActiveDashboards(data2)
        }

        const data = await getDashboardsAll()
        if(data)
        {
            setDashboards(data)
        }
    },[getDashboardsAll])

    const addDashboard = useCallback(async(name: string) => {
        await createDashboard({
            title: name,
            id: uuidv4(),
            private: false,
            schema:{
                version: "1",
                layout: "base",
                blocks:{},
                rootWidgets:[]
            }
        })
        await loadDashboard()
    },[createDashboard, loadDashboard])

    useEffect(()=>{
        loadDashboard()
    },[loadDashboard])

    const showAddDeviceDialog = useCallback(() => {
        setAddDeviceDialogVisible(true)
    },[])

    const hideAddDeviceDialog = () => {
        setAddDeviceDialogVisible(false)
    }

    const openPreview = (id:string) => {
        navigate(`/dashboard/${id}`)
    }

    const addUserDashboards = useCallback(async(id: string) => {
        await activateDashboardCard(id)
        await loadDashboard()
    },[loadDashboard])

    const deleteUserDashboards = useCallback(async(id: string) => {
        await deactivateDashboardsCard(id)
        await loadDashboard()
    },[loadDashboard])

    const renderRow = (item: Dashboard, included: boolean) => (
        <ListItem
            key={item.id}
            className="dashboards-item"
            hovered={false}
            icon={<DashboardIcon/>}
            header={item.title}
            control={
                <div className="dashboards-item__control">
                    {
                        included?
                        <IconButton transparent size="small" icon={<Trash/>} onClick={()=>deleteUserDashboards(item.id)}/>:
                        <IconButton transparent size="small" icon={<ArrowUp/>} onClick={()=>addUserDashboards(item.id)}/>
                    }
                    <IconButton transparent size="small" icon={<ToolsIcon/>} onClick={()=>openPreview(item.id)}/>
                </div>
            }
        />
    )

    const dsortDashboards = sortDeshboard(dashboards, activeDashboards)
    const visibleActive = dsortDashboards[0].filter(item=>item.title.startsWith(search))
    const visibleOther = dsortDashboards[1].filter(item=>item.title.startsWith(search))

    return(
        <>
            { renderHeader?.({ onAdd: showAddDeviceDialog }) }
            <div className="dashboards-settings">
                <Card>
                    <Search
                        onSearch={data => setSearchQuery(data)}
                    />
                    <Typography type="title" className="dashboards-settings__group">{t("dashboards.active")}</Typography>
                    <ListContainer transparent>
                        {visibleActive.map(item=>renderRow(item, true))}
                    </ListContainer>
                    <Typography type="title" className="dashboards-settings__group">{t("dashboards.other")}</Typography>
                    <ListContainer transparent>
                        {visibleOther.map(item=>renderRow(item, false))}
                    </ListContainer>
                </Card>
            </div>
            {
                !renderHeader &&
                <FAB className="base-fab" onClick={showAddDeviceDialog} icon={<Plus/>}/>
            }
            {
                addDeviceDialogVisible &&
                <DialogPortal>
                    <TextDialog header={t("dashboards.createTitle")} onHide={hideAddDeviceDialog} onSuccess={addDashboard}/>
                </DialogPortal>
            }
        </>
    )
}
