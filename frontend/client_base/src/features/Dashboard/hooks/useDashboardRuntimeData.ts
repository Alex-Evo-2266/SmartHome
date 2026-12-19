import { useRoom } from "@src/features/Room"
import { useAppSelector } from "@src/shared/lib/hooks/redux"
import { useMemo } from "react"

import { useDashboardRuntime } from "./useDashboardRuntime"
import { createRuntime, IcreateRuntime } from "../helpers/dashboardRegistary"
import { WidgetStore } from "../helpers/widgetsStore"


export const useDashboardRuntimeData = () =>{

    const { devicesData } = useAppSelector(
        (state) => state.devices,
    )

    const { rooms } = useRoom()

    const widgetsStore = useMemo(
        () => new WidgetStore(),
        [],
    )

    const runtime = useMemo<IcreateRuntime>(
        () => createRuntime(widgetsStore),
        [widgetsStore],
    )

    useDashboardRuntime(
        runtime,
        devicesData,
        rooms,
    )

    return{
        runtime,
        widgetsStore

    }
}