import { ContentBox, Form, FormRef, FullScreenTemplateDialog, TextField } from "alex-evo-sh-ui-kit"
import { useCallback, useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import i18n from "@src/shared/lib/i18n"

import { EditType } from "./editType"
import { FieldList } from "./fieldList"
import { MODAL_ROOT_ID } from "../../../const"
import { ConnectionConfig, DeviceClassOptions, DeviceSchema, DeviceSerializeFieldSchema } from "../../../entites/devices"
import { ConnectionConfigFields, getInitConnectionConfig, validateConnectionConfig } from "../../../features/Device"
import { SelectRoom } from "../../../features/Room"
import { useEditDevice } from "../api/editDevice"
import { EditDeviceData, FieldData } from "../models/editDeviceSchema"

interface DeviceDataProps{
    data: DeviceSchema
    onHide: ()=>void
    option: DeviceClassOptions
    loadData: ()=>void
}

function serializeField(field:DeviceSerializeFieldSchema):FieldData{
    return {
        name: field.name,
        address: field.address ?? "",
        type: field.type,
        low: field.low ?? undefined,
        high: field.high ?? undefined,
        read_only: field.read_only,
        unit: field.unit ?? "",
        virtual_field: field.virtual_field,
        enum_values: field.enum_values ?? undefined,
        icon: field.icon ?? undefined
    }
}

function getInitData(data:DeviceSchema):EditDeviceData{
    return {
        name: data.name,
        system_name: data.system_name,
        address: data.address,
        type_get_data: data.type_get_data,
        fields: data.fields?.map(serializeField) ?? [],
        room: data.room
    }
}

const validDevice = (data:EditDeviceData, option:DeviceClassOptions) => {
    const errors:{[key:string]: string} = {}

    if(data.name.length === 1)
    {
        errors.name = 'short name'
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

export const DeviceEditDialog:React.FC<DeviceDataProps> = ({data, onHide, option, loadData}) => {
    const { t } = useTranslation()

    const [fields, setFields] = useState<FieldData[]>(getInitData(data).fields)
    const [connectionConfig, setConnectionConfig] = useState<ConnectionConfig>(
        getInitConnectionConfig(option.connection_fields, data.connection_config)
    )
    const [errors, setErrors] = useState<{[key:string]:string}>({})
    const [connectionErrors, setConnectionErrors] = useState<Record<string, string>>({})
    const {editDevice} = useEditDevice()
    const form = useRef<FormRef<EditDeviceData>>(null)

    useEffect(() => {
        const initData = getInitData(data)
        setFields(initData.fields)
        setConnectionConfig(getInitConnectionConfig(option.connection_fields, data.connection_config))
    }, [data, option])

    const changeRoom = (roomName: string) => {
        if(roomName == "")
            form.current?.setFieldValue("room", undefined)
        else
            form.current?.setFieldValue("room", roomName)
    }

    const finishHandler = useCallback(async(value: EditDeviceData)=>{
        const errors = validDevice({...value, fields}, option)
        const connectionError = validateConnectionConfig(
            option.connection_fields,
            connectionConfig,
            i18n.t("devices.validation.fillRequired"),
            i18n.t("devices.validation.invalidNumber")
        )
        setErrors(errors)
        setConnectionErrors(connectionError)
        if(Object.keys(errors).length === 0 && Object.keys(connectionError).length === 0)
        {
            const saved = await editDevice({...value, connection_config: connectionConfig, class_device: data.class_device, type: data.type, fields: fields}, data.system_name)
            if(!saved)
                return

            await loadData()
            onHide()
        }
    },[option, data, onHide, editDevice, fields, connectionConfig, loadData])

    const save = useCallback(() => {
        form.current?.submit()
    },[fields])

    return(
        <FullScreenTemplateDialog onHide={onHide} onSave={save}>
            <ContentBox label={t("devices.editMainData")}>
                <Form<EditDeviceData> ref={form} value={getInitData(data)} onFinish={finishHandler} errors={errors}>
                    <Form.TextInput name="name" border placeholder={t("devices.fieldName")}/>
                    <Form.TextInput name="system_name" border placeholder={t("devices.fieldSystemName")}/>
                    {option.address? <Form.TextInput name="address" border placeholder={t("devices.fieldAddress")}/>:<TextField readOnly border placeholder={t("devices.fieldAddress")} name="address" value={data.address}/>}
                    {option.type_get_data? <Form.SelectInput container={document.getElementById(MODAL_ROOT_ID)} items={['pull', 'push']} name="type_get_data" border placeholder={t("devices.fieldTypeGetData")}/>:<TextField readOnly border placeholder={t("devices.fieldTypeGetData")} name="type_get_data" value={data.type_get_data}/>}
                    <FieldList 
                        fields={fields} 
                        option={option} 
                        onChange={setFields}
                    />
                    <EditType option={option} data={data}/>
                    <SelectRoom value={form.current?.getValues().room ?? ""} onChange={changeRoom}/>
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
        </FullScreenTemplateDialog>
    )
}
