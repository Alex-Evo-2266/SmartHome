import { DialogPortal } from "@src/shared"
import { BaseDialog, Form, FormRef } from "alex-evo-sh-ui-kit"
import { useCallback, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Automation } from "@src/entites/automation_v4";

type Parameters = Automation["parameters"];
type Parameter = Parameters[string];
type Definition = Parameter["definition"];
type DefinitionType = Exclude<Definition["type"], "enum" | "for_path">

export type FormDataAddArgument = {name: string, type:DefinitionType, discription: string}

export const AddArgument = ({onHide, onSuccess}:{onSuccess: (kind:FormDataAddArgument)=>void, onHide: ()=>void}) => {

    const { t } = useTranslation()
    const formRef = useRef<FormRef<FormDataAddArgument>>(null)

    const definitionTypes: {
      value: DefinitionType;
      title: string;
    }[] = [
      { value: "string", title: t("automation.argumentTypes.string") },
      { value: "number", title: t("automation.argumentTypes.number") },
      { value: "boolean", title: t("automation.argumentTypes.boolean") },
      { value: "time", title: t("automation.argumentTypes.time") },
      { value: "path", title: t("automation.argumentTypes.path") },
    ];

    const [data, setData] = useState<FormDataAddArgument>({
        name: "",
        type: "string",
        discription: ""
    })

    const addArgument = useCallback((data: FormDataAddArgument)=>{
        console.log(data)
        setData(data)
        onSuccess(data)
    },[])

    return (
        <DialogPortal>
            <BaseDialog header={t("automation.arguments.add")} onSuccess={()=>formRef.current?.submit()} onHide={onHide} onCancel={onHide}>
                <Form ref={formRef} onFinish={addArgument} value={data}>
                    <Form.TextInput placeholder={t("automation.arguments.name")} border name="name"/>
                    <Form.TextInput placeholder={t("automation.arguments.description")} border name="discription"/>
                    <Form.SelectInput placeholder={t("automation.arguments.type")} border name="type" items={definitionTypes}/>
                </Form>
            </BaseDialog>
        </DialogPortal>
    )
}
