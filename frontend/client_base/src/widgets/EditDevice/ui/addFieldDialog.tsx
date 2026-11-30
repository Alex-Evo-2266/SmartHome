import { Form, FormRef, FullScreenTemplateDialog, SegmentedButton } from "alex-evo-sh-ui-kit"
import { useCallback, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import i18n from "@src/shared/lib/i18n"

import { MODAL_ROOT_ID } from "../../../const"
import { TypeDeviceField } from "../../../entites/devices"
import { FieldData } from "../models/editDeviceSchema"

const BINARY_HIGH = '1'
const BINARY_LOW = '0'
const NUMBER_HIGH = '100'
const NUMBER_LOW = '0'

interface FieldDataProps{
    onHide: ()=>void
    onSave: (data: FieldData)=>void

}

function getInitData():FieldData{
    return {
        name: '',
        address: '',
        type: TypeDeviceField.BINARY,
        low: BINARY_LOW,
        high: BINARY_HIGH,
        read_only: false,
        unit: '',
        virtual_field: false
    }
}

function getOption() {
    const types = Object.values(TypeDeviceField)
    return types
}

export const AddField:React.FC<FieldDataProps> = ({onHide, onSave}) => {
    const { t } = useTranslation()

    const [errors, setErrors] = useState<{[key:string]:string}>({})
    const [fieldType, setFieldType] = useState(TypeDeviceField.BINARY)
    const [virtualField, setVirtualField] = useState(false)
    const form = useRef<FormRef<FieldData>>(null)

    const save = () => {
        form.current?.submit()
    }

    const change = <K extends keyof FieldData>(name: K, data: FieldData[K]) => {
        if(name === 'type'){
            setFieldType(data as TypeDeviceField)
        }
        if(name === 'type' && data === TypeDeviceField.BINARY)
        {
            form.current?.setFieldValue("low", BINARY_LOW)
            form.current?.setFieldValue("high", BINARY_HIGH)
            return
        }
        if(name === 'type' && data === TypeDeviceField.NUMBER)
        {
            form.current?.setFieldValue("low", NUMBER_LOW)
            form.current?.setFieldValue("high", NUMBER_HIGH)
            return
        }
        if(name === 'type')
        {
            form.current?.setFieldValue("low", undefined)
            form.current?.setFieldValue("high", undefined)
            return
        }
    }
    const segmentsChange = (value: string[]) => {
        const isVirtual = value.includes('virtual')
        setVirtualField(isVirtual)
        form.current?.setFieldValue("virtual_field", isVirtual)
        form.current?.setFieldValue("read_only", value.includes('read only'))
    }

    const validField = (field:FieldData) => {
        const errors:{[key:string]: string} = {}
        if(field.name.length === 1)
        {
            errors.name = 'short name'
        }
        if(field.name.length === 0)
        {
            errors.name = i18n.t("devices.validation.fillName")
        }
        if(field.address.length === 0 && !field.virtual_field)
        {
            errors.address = i18n.t("devices.validation.fillAddress")
        }

        return errors
    }

    const finishHandler = useCallback((data: FieldData)=>{
        const errors = validField(data)
        setErrors(errors)
        if(Object.keys(errors).length === 0)
        {
            onSave(data)
        }
    },[onSave])

    return(
        <FullScreenTemplateDialog header={t("devices.addField")} onHide={onHide} onSave={save}>
            <div style={{marginInline: '16px'}}>
                <Form<FieldData> ref={form} value={getInitData()} onChangeValue={change} onFinish={finishHandler} errors={errors}>
                    <Form.TextInput border name="name" placeholder={t("devices.fieldName")}/>
                    {virtualField?null:<Form.TextInput border name="address" placeholder={t("devices.fieldAddress")}/>}
                    
                    <Form.SelectInput container={document.getElementById(MODAL_ROOT_ID)} border name="type" items={getOption()} placeholder={t("devices.fieldType")}/>
                    {
                    (fieldType === TypeDeviceField.BINARY || fieldType === TypeDeviceField.NUMBER)?
                    <>
                        <Form.TextInput border name="low" placeholder={t("devices.fieldLow")}/>
                        <Form.TextInput border name="high" placeholder={t("devices.fieldHigh")}/>
                    </>
                    :null
                    }
                    {
                        fieldType === TypeDeviceField.ENUM?
                        <> 
                        <Form.MoreTextField border name="enum_values"/>
                        </>:
                        null
                    }
                    <Form.TextInput border name="unit" placeholder={t("devices.fieldUnit")}/>
                    <SegmentedButton items={['virtual', 'read only']} multiple onChange={segmentsChange}/>
                </Form>
            </div>
        </FullScreenTemplateDialog>
    )
}