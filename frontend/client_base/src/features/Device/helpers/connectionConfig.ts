import { ConnectionConfig, ConnectionConfigField } from "../../../entites/devices"

const isEmptyValue = (value: unknown): boolean =>
    value === undefined || value === null || value === ""

/**
 * Формирует начальную конфигурацию подключения по описанию полей
 * из ConfigSchema класса устройства. Существующие значения (при
 * редактировании) имеют приоритет над значениями по умолчанию.
 * Значения полей, отсутствующих в схеме, отбрасываются.
 */
export const getInitConnectionConfig = (
    fields?: ConnectionConfigField[],
    current?: ConnectionConfig | null
): ConnectionConfig => {
    const result: ConnectionConfig = {}
    if(!fields)
        return result
    for(const field of fields){
        const currentValue = current?.[field.name]
        if(currentValue !== undefined && currentValue !== null){
            result[field.name] = currentValue
        }
        else if(field.default !== undefined && field.default !== null){
            result[field.name] = field.default
        }
        else if(field.type === 'boolean'){
            result[field.name] = false
        }
    }
    return result
}

/**
 * Проверяет обязательность и типы значений конфигурации.
 * Возвращает объект ошибок, ключ — имя поля.
 */
export const validateConnectionConfig = (
    fields: ConnectionConfigField[] | undefined,
    config: ConnectionConfig,
    requiredMessage: string,
    numberMessage: string
): Record<string, string> => {
    const errors: Record<string, string> = {}
    if(!fields)
        return errors
    for(const field of fields){
        const value = config[field.name]
        if(field.required && isEmptyValue(value)){
            errors[field.name] = requiredMessage
            continue
        }
        if(field.type === 'number' && !isEmptyValue(value)){
            const num = typeof value === 'number'? value : Number(value)
            if(typeof value === 'boolean' || Number.isNaN(num)){
                errors[field.name] = numberMessage
            }
        }
    }
    return errors
}
