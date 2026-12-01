import { ContentBox, Form, FormRef, FullScreenTemplateDialog } from "alex-evo-sh-ui-kit"
import { useCallback, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import i18n from "@src/shared/lib/i18n"

import { FieldList } from "./fieldList"
import { MODAL_ROOT_ID } from "../../../const"
import { ConnectionConfig, DeviceClassOptions } from "../../../entites/devices"
import { ConnectionConfigFields, getInitConnectionConfig, validateConnectionConfig } from "../../../features/Device"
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
        connection_config: getInitConnectionConfig(option.connection_fields),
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
    return errors
}

export const DeviceData:React.FC<DeviceDataProps> = ({option, onHide, onSave}) => {

    const { t } = useTranslation()
    const [fields, setFields] = useState<FieldData[]>([])
    const [connectionConfig, setConnectionConfig] = useState<ConnectionConfig>(getInitConnectionConfig(option.connection_fields))
    const [errors, setErrors] = useState<{[key:string]:string}>({})
    const [connectionErrors, setConnectionErrors] = useState<Record<string, string>>({})
    const form = useRef<FormRef<AddDeviceData>>(null)

    const finishHandler = useCallback((data: AddDeviceData) => {
        const error = validDevice({...data, fields}, option)
        const connectionError = validateConnectionConfig(
            option.connection_fields,
            connectionConfig,
            i18n.t("devices.validation.fillRequired"),
            i18n.t("devices.validation.invalidNumber")
        )
        setErrors(error)
        setConnectionErrors(connectionError)
        if(Object.keys(error).length === 0 && Object.keys(connectionError).length === 0)
        {
            onSave({...data, connection_config: connectionConfig, fields})
        }
    },[option, onSave, fields, connectionConfig])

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
                    {option.type_get_data && <Form.SelectInput container={document.getElementById(MODAL_ROOT_ID)} items={['pull', 'push']} name="type_get_data" border placeholder={t("devices.fieldTypeGetData")}/>}
                </Form>
            </ContentBox>
            {
                option.connection_fields && option.connection_fields.length > 0 &&
                <ContentBox label={t("devices.connectionConfig")}>
                    <ConnectionConfigFields
                        fields={option.connection_fields}
                        value={connectionConfig}
                        onChange={setConnectionConfig}
                        errors={connectionErrors}
                        container={document.getElementById(MODAL_ROOT_ID)}
                    />
                </ContentBox>
            }
            <FieldList 
                fields={fields} 
                option={option} 
                onChange={setFields}
            />
        </FullScreenTemplateDialog>
    )
}
