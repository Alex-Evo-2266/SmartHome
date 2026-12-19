import { useUpdateDeviceData } from "@src/entites/devices/hooks/update_device_data"
import { AutomationEditorPage } from "@src/pages/AutomationEditor"
import { PreviewDashboardPage } from "@src/pages/Dashboards/ui/PreviewDashboardPage"
import { DockerModuleList, DockerExemplePage, DockerModule, CoreList } from "@src/pages/Manager"
import { ManagerPage } from "@src/pages/Manager/ui/Manager"
import { CoreModuleList } from "@src/pages/Manager/ui/ModuleCore/ModuleCoreList"
import { useSocket } from "@src/shared/lib/hooks/webSocket.hook"
import { CallbackPage, PrivilegeGate, ProtectGate, useAuth } from "alex-evo-sh-auth"
import { useEffect, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { Navigate, Route, Routes } from "react-router-dom"

import { AutomationPage } from "../pages/Automations"
import { DevicePage } from "../pages/Device"
import { DetailDevice } from "../pages/DeviceDetail/ui/DeviceDetail"
import { HomePage } from "../pages/Home"
import { ModulesPage } from "../pages/modules"
import { RoomPage, RoomsPage } from "../pages/Room"
import { RoomControlPage } from "../pages/Room/ui/RoomControlPage"
import { RootPage } from "../pages/Root"
import { DashboardSettingsPage, MenuSettingsPage, ServerSettingsPage, SettingsPage } from "../pages/Settings"

export const RoutesComponent = ()=>{

	const { user, loading } = useAuth();
	const { t } = useTranslation();

	const {updateDevicedata, patchDeviceState} = useUpdateDeviceData()
	const socketCallbacks = useMemo(() => [
		{messageType: "device-send", callback: updateDevicedata as (arg: unknown)=>void},
		{messageType: "device-send-patch", callback: patchDeviceState as (arg: unknown)=>void},
	], [updateDevicedata, patchDeviceState])
	const {listenSocket, closeSocket} = useSocket(socketCallbacks)

	const isAuthenticated = !!user

	useEffect(()=>{
		console.log(`auth data ${isAuthenticated} ${JSON.stringify(user)}`)
	},[isAuthenticated, user])

	useEffect(()=>{
		if (isAuthenticated)
		listenSocket()
		return ()=>closeSocket()
	},[listenSocket, closeSocket, isAuthenticated])

	if (loading) return <p>{t("common.loading")}</p>;

	return (
		<Routes>
			{
				<Route path="/" element={<RootPage/>}>
					<Route path="callback" element={<CallbackPage/>}/>
					<Route element={<ProtectGate loadingPage={<div>{t("common.loading")}</div>}/>}>
						<Route path="home" element={<HomePage/>}/>
						<Route path="device" element={<DevicePage/>}/>
						<Route path="device/:systemName" element={<DetailDevice/>}/>
						<Route path="automation" element={<AutomationPage/>}/>
						<Route path="automation/new" element={<AutomationEditorPage isCreateRoute/>}/>
						<Route path="automation/:id" element={<AutomationEditorPage/>}/>
						<Route path="module_pages/:moduleName/:pageName" element={<ModulesPage/>}/>
						<Route path="manager" element={<ManagerPage/>}>
							<Route index element={<Navigate to="docker" replace />} />
							<Route path="docker" element={<DockerModuleList/>}/>
							<Route path="docker/:module_name" element={<DockerModule/>}/>
							<Route path="docker/:module_name/:module_exempl" element={<DockerExemplePage/>}/>
							<Route path="core-module" element={<CoreModuleList/>}/>
							<Route path="core" element={<CoreList/>}/>
							<Route path="*" element={<Navigate replace to="/manager/docker" />} />
						</Route>
						<Route path="settings">
							<Route index element={<SettingsPage/>}/>
							<Route path="menu" element={<MenuSettingsPage/>}/>
							<Route path="dashboard" element={<DashboardSettingsPage/>}/>
							<Route element={<PrivilegeGate privilege="modules_manager" invalidPage={<Navigate replace to="/settings"/>} loadingPage={<div>{t("common.loading")}</div>}/>}>
								<Route path="server" element={<ServerSettingsPage/>}/>
							</Route>
						</Route>
						<Route path="room" element={<RoomsPage/>}/>
						<Route path="room/:name" element={<RoomControlPage/>}/>
						<Route path="room/:name/devices" element={<RoomPage/>}/>
						<Route path="dashboard" element={<Navigate replace to="/settings/dashboard"/>}/>
						<Route path="dashboard/:id" element={<PreviewDashboardPage/>}/>
					</Route>
					
					
					<Route path="/*" element={<Navigate replace to="/home" />} />
			</Route>
			}
		</Routes>
	)
}