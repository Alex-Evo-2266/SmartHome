import { ContentBox, Form, FormRef, FullScreenTemplateDialog } from "alex-evo-sh-ui-kit"
import { useCallback, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import i18n from "@src/shared/lib/i18n"

import { FieldList } from "./fieldList"
import { MODAL_ROOT_ID } from "../../../const"
import { DeviceClassOptions } from "../../../entites/devices"
import { AddDeviceData, FieldData } from "../models/deviceData"

interface DeviceDataProps{
    option: DeviceClassOptions
    onHide: ()=>void
    onSave: (data:AddDeviceData) => void
}

function getInitData(option: DeviceClassOptions):AddDeviceData{
    return {
        name: '',
        system_name: '',
        address: option.address? '': undefined,
        token: option.token? '': undefined,
        type_get_data: option.type_get_data? 'push': undefined,
        fields: []
    }
}

const validDevice = (data:AddDeviceData, option:DeviceClassOptions) => {
    const errors:{[key:string]: string} = {}

    if(data.name.length === 1)
    {
        errors.name = i18n.t("devices.validation.shortName")
    }
    if(data.name.length === 0)
    {
        errors.name = i18n.t("devices.validation.fillName")
    }
    if(option.address && data.address && data.address.length === 0)
    {
        errors.address = i18n.t("devices.validation.fillAddress")
    }
    if(option.token && data.token && data.token.length === 0)
    {
        errors.token = i18n.t("devices.validation.fillToken")
    }
    return errors
}

export const DeviceData:React.FC<DeviceDataProps> = ({option, onHide, onSave}) => {

    const { t } = useTranslation()
    const [fields, setFields] = useState<FieldData[]>([])
    const [errors, setErrors] = useState<{[key:string]:string}>({})
    const form = useRef<FormRef<AddDeviceData>>(null)

    const finishHandler = useCallback((data: AddDeviceData) => {
        const error = validDevice({...data, fields}, option)
        setErrors(error)
        if(Object.keys(error).length === 0)
        {
            onSave({...data, fields})
        }
    },[option, onSave, fields])

    const save = useCallback(()=>{
        form.current?.submit()
    },[])

    return(
        <FullScreenTemplateDialog onHide={onHide} onSave={save}>
            <ContentBox label={t("devices.mainData")}>
                <Form<AddDeviceData> ref={form} value={getInitData(option)} onFinish={finishHandler} errors={errors}>
                    <Form.TextInput name="name" border placeholder={t("devices.fieldName")}/>
                    <Form.TextInput name="system_name" border placeholder={t("devices.fieldSystemName")}/>
                    {option.address && <Form.TextInput name="address" border placeholder={t("devices.fieldAddress")}/>}
                    {option.token && <Form.TextInput name="token" border placeholder={t("devices.fieldToken")}/>}
                    {option.type_get_data && <Form.SelectInput container={document.getElementById(MODAL_ROOT_ID)} items={['pull', 'push']} name="type_get_data" border placeholder={t("devices.fieldTypeGetData")}/>}
                </Form>
            </ContentBox>
            <FieldList 
                fields={fields} 
                option={option} 
                onChange={setFields}
            />
        </FullScreenTemplateDialog>
    )
}
