import { useCustomModuleAPI } from "@src/entites/moduleManager"
import { CustomRepoCheckResult } from "@src/entites/moduleManager/modules/modules"
import { BaseActionCard, BasicTemplateDialog, Button, TextField, Typography } from "alex-evo-sh-ui-kit"
import { useContext, useState } from "react"
import { useTranslation } from "react-i18next"

import { ManagerContext } from "../lib/context"

interface InstallFromGitDialogProps {
    onHide: () => void
}

const extractError = (e: unknown): string => {
    if(e instanceof Error){
        try{
            const parsed = JSON.parse(e.message)
            if(typeof parsed === "string")
                return parsed
        }catch{/* сообщение не в формате JSON */}
        return e.message
    }
    return String(e)
}

export const InstallFromGitDialog: React.FC<InstallFromGitDialogProps> = ({onHide}) => {

    const {t} = useTranslation()
    const {reload} = useContext(ManagerContext)
    const {checkRepo, installFromRepo, loading} = useCustomModuleAPI()
    const [url, setUrl] = useState("")
    const [checkResult, setCheckResult] = useState<CustomRepoCheckResult | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [installing, setInstalling] = useState(false)

    const changeUrl = (value: string) => {
        setUrl(value)
        setCheckResult(null)
        setError(null)
    }

    const check = async () => {
        setError(null)
        setCheckResult(null)
        try{
            const data = await checkRepo(url.trim())
            if(data)
                setCheckResult(data)
        }catch(e){
            setError(extractError(e))
        }
    }

    const install = async () => {
        if(!checkResult?.can_install)
            return
        setInstalling(true)
        setError(null)
        try{
            await installFromRepo(checkResult.url)
            setTimeout(reload, 100)
            onHide()
        }catch(e){
            setError(extractError(e))
        }finally{
            setInstalling(false)
        }
    }

    const moduleTypeLabel = (type?: string) => {
        if(type === "core")
            return t("manager.typeCore")
        if(type === "docker")
            return t("manager.typeDocker")
        return type ?? ""
    }

    return(
        <BasicTemplateDialog
            header={t("manager.installFromGit")}
            action={
                <BaseActionCard>
                    <Button styleType="text" onClick={onHide}>{t("common.cancel")}</Button>
                    <Button
                        styleType="text"
                        onClick={install}
                        disabled={!checkResult?.can_install || installing || loading}
                    >
                        {t("manager.installModule")}
                    </Button>
                </BaseActionCard>
            }
            onHide={onHide}
        >
            <div style={{display:"flex", flexDirection:"column", gap:"10px", minWidth:"320px"}}>
                <TextField
                    border
                    placeholder={t("manager.gitRepoUrl")}
                    value={url}
                    onChange={changeUrl}
                />
                <div>
                    <Button onClick={check} disabled={!url.trim() || loading || installing}>
                        {t("manager.checkRepo")}
                    </Button>
                </div>
                {error && <Typography type="body" style={{color:"var(--Error-color)"}}>{error}</Typography>}
                {
                    checkResult?.module &&
                    <div style={{display:"flex", flexDirection:"column", gap:"4px"}}>
                        <Typography type="body" weight="bold">{checkResult.module.name_module}</Typography>
                        <Typography type="body">{t("manager.moduleType")}: {moduleTypeLabel(checkResult.type)}</Typography>
                        <Typography type="body">{t("manager.moduleName")}: {checkResult.module.name}</Typography>
                        {
                            (checkResult.module.containers?.length ?? 0) > 0 &&
                            <Typography type="body">
                                {t("manager.moduleContainers")}: {checkResult.module.containers?.map(item=>item.name).join(", ")}
                            </Typography>
                        }
                        {
                            (checkResult.module.dependencies?.length ?? 0) > 0 &&
                            <Typography type="body">
                                {t("manager.moduleDependencies")}: {checkResult.module.dependencies?.join(", ")}
                            </Typography>
                        }
                        {
                            checkResult.installed &&
                            <Typography type="body" style={{color:"var(--Error-color)"}}>
                                {t("manager.alreadyInstalled")}: {checkResult.installed_instances.join(", ")}
                            </Typography>
                        }
                        {
                            checkResult.error &&
                            <Typography type="body" style={{color:"var(--Error-color)"}}>{checkResult.error}</Typography>
                        }
                    </div>
                }
            </div>
        </BasicTemplateDialog>
    )
}
