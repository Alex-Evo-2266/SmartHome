import { useModulesAPI } from '@src/entites/moduleManager';
import { Exemple, ModuleData } from '@src/entites/moduleManager/modules/modules';
import { Loading } from '@src/shared/ui/Loading';
import { Button, IColumn, Table, Typography } from 'alex-evo-sh-ui-kit';
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export const DockerExemplePage:React.FC = () => {

    const {stopModule, runModule, getModule, loading} = useModulesAPI()
    const [module, setModule] = useState<{module: ModuleData, exempl?: Exemple} | null>(null)
    const { module_name, module_exempl } = useParams<{module_name: string, module_exempl: string}>();
    const { t } = useTranslation();

    const load = useCallback(async()=>{
        if(!module_name) return
        const data = await getModule(module_name)
        if(data){
            const exempl = data.load_module_name.find(item=>item.name === module_exempl)
            setModule({module: data, exempl: exempl})
        }
    },[getModule, module_name, module_exempl])


    const click = useCallback((f: (...arg: string[]) => void, ...arg: string[]) => {
    return (e: React.MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation()
        f(...arg)
        setTimeout(load, 100)
    }
}, [load])

    const tableCol: IColumn[] = [
            {
                title: t("manager.containerName"),
                field: "name"
            },
            {
                title: t("manager.status"),
                field: "status"
            },
            {
                title: t("manager.actions"),
                field: "active",
                template(_, data) {
                    if(!module_exempl)
                        return(<></>)
                    if(["exited", "dead"].includes(data.status as string))
                    {
                        return(
                            <>
                            <Button onClick={click(runModule, module_exempl, data.name as string)}>{t("manager.start")}</Button>
                            </>
                        )
                    }
                    else{
                        return(
                            <>
                            <Button onClick={click(stopModule, module_exempl, data.name as string)}>{t("manager.stopAction")}</Button>
                            </>
                        )
                    }
                },
            }
        ]
    
    useEffect(()=>{
        load()
    },[load])

    if(loading)
        return(
            <Loading></Loading>
        )

    if(!module || !module.exempl)
    {
        return(
            <>
            <Typography type="title">{module_name}</Typography>
            <Typography type="body">{t("manager.moduleNotFound")}</Typography>
            </>
        )
    }

    return(
        <>
            <Typography type="title">{module_name}</Typography>
            <Typography type="title-2">{module_exempl}</Typography>
            {
                module.exempl.status &&
                <Table columns={tableCol} data={module.exempl.status.containers.map(item=>({name: item.name, status: item.state}))}/>
            }
        </>
                
    )
}