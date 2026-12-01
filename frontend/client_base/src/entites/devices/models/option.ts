

export type ConnectionConfigFieldType = 'text' | 'password' | 'number' | 'boolean' | 'select'

export type ConnectionConfigField = {
    name: string
    type: ConnectionConfigFieldType
    label?: string | null
    description?: string | null
    required: boolean
    default?: unknown
    options?: string[] | null
}

export type ConnectionConfig = Record<string, unknown>

export type ChangeField = {
    creation:boolean
    deleted: boolean
	edit:boolean
    name: boolean
    address:boolean
	control:boolean
	high:boolean
	low:boolean
	icon:boolean
	type:boolean
	unit:boolean
	enum_values:boolean
	value:boolean
    type_visible: boolean
    virtual_field: boolean
    read_only: boolean
}

export type OptionSchema = {
    address: boolean
	connection_fields?: ConnectionConfigField[]
	type_get_data: boolean
	fields_creation: boolean
	fields_change: ChangeField
	fields_creation_data: ChangeField
	creation_url?: string
	change_url?: string
	class_img?: string
	init_field: boolean
	virtual: boolean
	type: boolean
	available_types?: string[]
}

export type DeviceClassOptions = OptionSchema & {
    class_name: string
}
