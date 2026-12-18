import { TypeRequest } from "@src/shared/api/type"
import { useHttp } from "@src/shared/lib/hooks/http.hook"
import { useSnackbar } from "@src/shared/lib/hooks/snackbar.hook"
import { useCallback, useEffect } from "react"

import { MenuConfig } from "../models/menuConfig"


export const useMenuConfigAPI = () => {

    const {
        request,
        loading,
        error,
        clearError,
    } = useHttp()

    const { showSnackbar } = useSnackbar()


    /**
     * Получить конфигурацию меню текущего пользователя.
     *
     * Если пользователь ещё не настраивал меню,
     * backend возвращает {"items": [], "updated_at": null}.
     */
    const getMenuConfig = useCallback(async () => {

        const data: MenuConfig = await request(
            `/api-pages/menu`,
            TypeRequest.GET,
        )

        return data

    }, [request])


    /**
     * Сохранить конфигурацию меню текущего пользователя.
     *
     * Конфигурация полностью заменяет предыдущую.
     */
    const saveMenuConfig = useCallback(
        async (config: MenuConfig) => {

            const data: MenuConfig = await request(
                `/api-pages/menu`,
                TypeRequest.PUT,
                { items: config.items },
            )

            return data

        },
        [request],
    )


    /**
     * Сбросить конфигурацию меню к значениям по умолчанию.
     */
    const resetMenuConfig = useCallback(async () => {

        await request(
            `/api-pages/menu`,
            TypeRequest.DELETE,
        )

    }, [request])


    useEffect(() => {

        if (error) {
            showSnackbar(
                error,
                {},
                10000,
            )
        }

        return () => {
            clearError()
        }

    }, [
        error,
        clearError,
        showSnackbar,
    ])


    return {
        getMenuConfig,
        saveMenuConfig,
        resetMenuConfig,
        loading,
    }
}
