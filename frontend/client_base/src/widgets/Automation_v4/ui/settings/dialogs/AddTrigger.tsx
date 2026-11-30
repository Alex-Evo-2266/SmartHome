import { DialogPortal } from "@src/shared"
import { SelectionDialog } from "alex-evo-sh-ui-kit"
import { useTranslation } from "react-i18next"

import { TriggerKind } from "../../../../../entites/automation_v4/helpers/editorTypes"

export const AddTrigger = ({onHide, onSuccess}:{onSuccess: (kind:TriggerKind)=>void, onHide: ()=>void}) => {

    const { t } = useTranslation()

    const kinds: {title: string, data: TriggerKind}[] = [{
        title: t("automation.triggers.kinds.device"),
        data: "device"
    },{
        title: t("automation.triggers.kinds.room"),
        data: "room"
    },{
        title: t("automation.triggers.kinds.time"),
        data: "time"
    }]

    return (
        <DialogPortal>
            <SelectionDialog header="" items={kinds} onSuccess={onSuccess} onHide={onHide}/>
        </DialogPortal>
    )
}