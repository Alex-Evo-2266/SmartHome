import { useCoreAPI, useCoreModulesAPI, useModulesAPI } from "@src/entites/moduleManager";
import { CoreContainerId, ModuleData } from "@src/entites/moduleManager/modules/modules";
import { Loading } from "@src/shared/ui/Loading"
import { ManagerLogsPanel } from "@src/widgets/ManagerLogs"
import { Button, FAB, IconButton, MenuIcon, Panel, Plus, Tabs } from "alex-evo-sh-ui-kit"
import { useCallback, useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import './Manager.scss'

import { ManagerContext } from "../lib/context";
import { InstallFromGitDialog } from "./InstallFromGitDialog";

const TabsItems = [
    {
        label: "docker module",
        path: "docker"
    },
    {
        label: "core module",
        path: "core-module"
    },
    {
        label: "core",
        path: "core"
    }
]

export const ManagerPage = () => {

    const {getModulesAll, loading} = useModulesAPI()
    const location = useLocation();
    const {getModulesAll:getModulesCoreAll, loading:loadingCoreModule} = useCoreModulesAPI()
    const {getModulesAll:getCoreAll, loading:loadingCore} = useCoreAPI()
    const [allModules, setModules] = useState<ModuleData[]>([])
    const [allCoreModules, setCoreModules] = useState<ModuleData[]>([])
    const [allCore, setCore] = useState<CoreContainerId[]>([])
    const navigate = useNavigate()
    const { t } = useTranslation()
    const [logsVisible, setLogsVisible] = useState(false)
    const [gitDialogVisible, setGitDialogVisible] = useState(false)
    const pathParts = location.pathname.split('/'); // разобьет путь на части
    const subRoute = pathParts[2];

    const load = useCallback(async(no_cash:boolean = false)=>{
        const data = await getModulesAll(no_cash)
        const dataCoreModule = await getModulesCoreAll(no_cash)
        const dataCore = await getCoreAll()
        if(data)
            setModules(data.data)
        if(dataCoreModule)
            setCoreModules(dataCoreModule.data)
        if(dataCore)
            setCore(dataCore.data)
    },[getModulesAll, getCoreAll, getModulesCoreAll])

    useEffect(()=>{
        load()
    },[load])

    const clickModule = (index:number) => {
        navigate(`/manager/${TabsItems[index].path}`)
    }

    const getIndex = (route: string) => {
        const index = TabsItems.findIndex(item=>item.path === route)
        if(index < 0)
            return 0
        return index
    }

    if(loading || loadingCore || loadingCoreModule)
        return(
            <Loading></Loading>
    )

    return (
        <div className="manager-page">
            <ManagerContext.Provider value={{dockerModules:allModules, coreModuler:allCoreModules, core:allCore, reload: load}}>
                <Panel>
                    <div className="manager-page__header">
                        <Tabs
                            activeTabIndex={getIndex(subRoute)}
                            onTabClick={clickModule}
                            tabs={TabsItems.map(item=>({label:item.label, content:<div/>}))}
                        />
                        <Button onClick={()=>setGitDialogVisible(true)}>{t("manager.installFromGit")}</Button>
                        <IconButton
                            transparent
                            title={t("manager.logsTitle")}
                            icon={<MenuIcon/>}
                            onClick={()=>setLogsVisible(true)}
                        />
                    </div>
                    <Outlet/>
                </Panel>
                <ManagerLogsPanel visible={logsVisible} onHide={()=>setLogsVisible(false)}/>
                {gitDialogVisible && <InstallFromGitDialog onHide={()=>setGitDialogVisible(false)}/>}
            </ManagerContext.Provider>
            
            <FAB onClick={()=>load(true)} icon={<Plus primaryColor="var(--On-primary-container-color)"/>}>reload</FAB>
        </div>
    )
}