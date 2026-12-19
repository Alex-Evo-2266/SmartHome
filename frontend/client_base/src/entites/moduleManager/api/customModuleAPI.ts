import { TypeRequest } from "@src/shared/api/type"
import { useHttp } from "@src/shared/lib/hooks/http.hook"
import { useCallback } from "react"

import { CustomRepoCheckResult } from "../modules/modules"

export const useCustomModuleAPI = () => {

    const {request, loading} = useHttp()

    const checkRepo = useCallback(async (url: string): Promise<CustomRepoCheckResult | undefined> => {
        return await request(`/api-modules-manager/custom/check?url=${encodeURIComponent(url)}`, TypeRequest.GET, undefined, {}, false, true)
    },[request])

    const installFromRepo = useCallback(async (url: string): Promise<string | undefined> => {
        return await request(`/api-modules-manager/custom/install?url=${encodeURIComponent(url)}`, TypeRequest.GET, undefined, {}, false, true)
    },[request])

    return{
        loading,
        checkRepo,
        installFromRepo
    }
}
