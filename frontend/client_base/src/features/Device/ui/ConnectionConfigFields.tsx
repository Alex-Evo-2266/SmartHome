import { NumberField, SelectField, Switch, TextField, Typography } from "alex-evo-sh-ui-kit"
import { useCallback } from "react"

import { ConnectionConfig, ConnectionConfigField } from "../../../entites/devices"

interface ConnectionConfigFieldsProps{
    fields?: ConnectionConfigField[]
    value: ConnectionConfig
    onChange: (value: ConnectionConfig)=>void
    errors?: Record<string, string>
    container?: HTMLElement | null
}

/**
 * Динамическая форма параметров подключения устройства.
 * Набор полей полностью определяется connection_fields из
 * device_config (ConfigSchema) выбранного класса устройства.
 */
export const ConnectionConfigFields:React.FC<ConnectionConfigFieldsProps> = ({fields, value, onChange, errors, container}) => {

    const changeField = useCallback((name: string, fieldValue: unknown) => {
        onChange({...value, [name]: fieldValue})
    },[value, onChange])

    if(!fields || fields.length === 0)
        return null

    return(
        <>
        {
            fields.map((field) => {
                const label = field.label || field.name
                const errorText = errors?.[field.name]
                if(field.type === 'boolean'){
                    return(
                        <div key={field.name} style={{display: "flex", alignItems: "center", gap: 8, margin: "8px 0"}}>
                            <Switch
                                name={field.name}
                                checked={Boolean(value[field.name])}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>)=>changeField(field.name, e.target.checked)}
                            />
                            <Typography type="body">{label}</Typography>
                            {errorText && <Typography type="small" style={{color: "var(--Error-color)"}}>{errorText}</Typography>}
                        </div>
                    )
                }
                if(field.type === 'number'){
                    const rawValue = value[field.name]
                    return(
                        <NumberField
                            key={field.name}
                            border
                            name={field.name}
                            placeholder={label}
                            helperText={field.description ?? undefined}
                            error={!!errorText}
                            errorText={errorText}
                            value={typeof rawValue === 'number'? rawValue: undefined}
                            onChange={(val: number | string)=>changeField(field.name, val === ''? undefined: Number(val))}
                        />
                    )
                }
                if(field.type === 'select'){
                    return(
                        <SelectField
                            key={field.name}
                            border
                            container={container ?? document.body}
                            items={field.options ?? []}
                            name={field.name}
                            placeholder={label}
                            helperText={field.description ?? undefined}
                            error={!!errorText}
                            errorText={errorText}
                            value={typeof value[field.name] === 'string'? value[field.name] as string: ""}
                            onChange={(val: string)=>changeField(field.name, val)}
                        />
                    )
                }
                return(
                    <TextField
                        key={field.name}
                        border
                        password={field.type === 'password'}
                        name={field.name}
                        placeholder={label}
                        helperText={field.description ?? undefined}
                        error={!!errorText}
                        errorText={errorText}
                        value={typeof value[field.name] === 'string'? value[field.name] as string: ""}
                        onChange={(val: string)=>changeField(field.name, val)}
                    />
                )
            })
        }
        </>
    )
}
