import { DeviceSchema, DeviceSerializeFieldSchema } from "@src/entites/devices"
import { useSendValue } from "@src/entites/devices/api/sendValue"
import { getOutData } from "@src/features/Device/helpers/fieldUtils"
import { useSnackbar } from "@src/shared/lib/hooks/snackbar.hook"
import { Card, ConditionerIcon, LampIcon, Slider, Switch, SwitchIcon, Typography } from "alex-evo-sh-ui-kit"
import { useCallback, useMemo } from "react"
import { useTranslation } from "react-i18next"

import i18n from "@src/shared/lib/i18n"

import { SelectField, useDebounce } from "../../../shared"

type DeviceField = {
    device: DeviceSchema
    field: DeviceSerializeFieldSchema
    name: string
}

interface DeviceTypeControlCardProps {
    type: string
    devices: DeviceSchema[]
}

const getFields = (devices: DeviceSchema[]): DeviceField[] => devices.flatMap(device =>
    (device.type_mask?.fields ?? []).flatMap(typeField => {
        const field = device.fields?.find(item => item.id === typeField.id_field_device)
        return field ? [{ device, field, name: typeField.name_field_type }] : []
    })
)

const readValue = ({ device, field }: DeviceField): string | undefined =>
    device.value?.[field.name] ?? field.value ?? undefined

const booleanValue = ({ field }: DeviceField, value: string | undefined): boolean | undefined => {
    if (value === undefined) return undefined
    if (field.high != null && value === field.high) return true
    if (field.low != null && value === field.low) return false
    if (value === "1" || value.toLowerCase() === "true") return true
    if (value === "0" || value.toLowerCase() === "false") return false
    return undefined
}

const getAggregateBoolean = (fields: DeviceField[]) => {
    const values = fields.map(field => booleanValue(field, readValue(field)))
    const onCount = values.filter(value => value === true).length
    const offCount = values.filter(value => value === false).length
    const status = onCount > 0 && offCount > 0
        ? "mixed"
        : onCount > 0 && offCount === 0 && values.every(value => value === true)
            ? "on"
            : offCount > 0 && onCount === 0 && values.every(value => value === false)
                ? "off"
                : "unknown"

    return {
        checked: status === "on",
        nextValue: status !== "on",
        label: status === "on"
            ? i18n.t("deviceStates.on")
            : status === "off"
                ? i18n.t("deviceStates.off")
                : status === "mixed"
                    ? i18n.t("deviceStates.mixed")
                    : i18n.t("deviceStates.unavailable"),
    }
}

const getAggregateNumber = (fields: DeviceField[]): number | undefined => {
    const values = fields
        .map(field => readValue(field))
        .filter((value): value is string => value !== undefined && value.trim() !== "")
        .map(Number)
        .filter(Number.isFinite)
    return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : undefined
}

const getLimit = (value: string | null | undefined, fallback: number) => {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : fallback
}

const fieldRange = (fields: DeviceField[]) => ({
    min: Math.max(...fields.map(({ field }) => getLimit(field.low, 0))),
    max: Math.min(...fields.map(({ field }) => getLimit(field.high, 100))),
})

const isTemperatureTarget = (name: string) =>
    name.toLowerCase() === "setpoint" ||
    /(target|setpoint|desired|set).*temp|temp.*(target|setpoint|desired|set)/i.test(name)
const isModeField = (name: string) => name.toLowerCase() === "mode" || name.toLowerCase().includes("mode")

const typeIcon: Record<string, React.ReactNode> = {
    LIGHT: <LampIcon />,
    LIGHT_DECO: <LampIcon />,
    SWITCH: <SwitchIcon />,
    CLIMATE: <ConditionerIcon />,
}

export const DeviceTypeControlCard: React.FC<DeviceTypeControlCardProps> = ({ type, devices }) => {
    const { t } = useTranslation()
    const fields = useMemo(() => getFields(devices), [devices])
    const { sendValue } = useSendValue()
    const { showSnackbar } = useSnackbar()

    const setFieldValue = useCallback(async (targets: DeviceField[], valueFor: (target: DeviceField) => string) => {
        const writableTargets = targets.filter(({ field }) => !field.read_only)
        const results = await Promise.allSettled(writableTargets.map(target =>
            sendValue(target.device.system_name, target.field.id, valueFor(target), true)
        ))
        const failed = results.flatMap((result, index) =>
            result.status === "rejected" ? [writableTargets[index].device.name] : []
        )
        if (failed.length) {
            showSnackbar(t("rooms.controlDevicesError", { devices: failed.join(", ") }), {}, 10000)
        }
    }, [sendValue, showSnackbar, t])

    const commandBoolean = useCallback((targets: DeviceField[], value: boolean) => {
        void setFieldValue(targets, ({ field }) => getOutData(field.high, field.low, value))
    }, [setFieldValue])

    const commandNumber = useCallback((targets: DeviceField[], value: number) => {
        void setFieldValue(targets, ({ field }) => {
            const min = getLimit(field.low, Number.NEGATIVE_INFINITY)
            const max = getLimit(field.high, Number.POSITIVE_INFINITY)
            return String(Math.min(max, Math.max(min, value)))
        })
    }, [setFieldValue])

    const typeFallback = type.toLowerCase().replace(/_/g, " ").replace(/^\w/, firstLetter => firstLetter.toUpperCase())
    const typeName = t(`deviceTypes.${type}`, { defaultValue: typeFallback })
    const controls = type === "LIGHT" || type === "LIGHT_DECO"
        ? <LightControls fields={fields} commandBoolean={commandBoolean} commandNumber={commandNumber} />
        : type === "SWITCH"
            ? <SwitchControls fields={fields} commandBoolean={commandBoolean} />
            : type === "CLIMATE"
                ? <ClimateControls fields={fields} commandBoolean={commandBoolean} commandNumber={commandNumber} setFieldValue={setFieldValue} />
                : <GenericFields fields={fields} />

    return (
        <Card className={`room-type-card room-type-card--${type.toLowerCase()}`}>
            <div className="room-type-card__header">
                <span className="room-type-card__icon" aria-hidden="true">{typeIcon[type] ?? "•"}</span>
                <div>
                    <Typography type="title-2">{typeName}</Typography>
                    <Typography type="small">{t("rooms.devicesCount", { count: devices.length })}</Typography>
                </div>
            </div>
            {controls}
        </Card>
    )
}

interface GroupControlProps {
    fields: DeviceField[]
    commandBoolean: (targets: DeviceField[], value: boolean) => void
}

interface LightControlsProps extends GroupControlProps {
    commandNumber: (targets: DeviceField[], value: number) => void
}

const LightControls: React.FC<LightControlsProps> = ({ fields, commandBoolean, commandNumber }) => {
    const { t } = useTranslation()
    const powerFields = fields.filter(({ name }) => name === "power" && isBooleanField(fields, name))
    const brightnessFields = fields.filter(({ name }) => name === "brightness" && !isReadOnly(fields, name))
    const power = getAggregateBoolean(powerFields)
    const brightnessRange = fieldRange(brightnessFields)
    const brightnessValue = getAggregateNumber(brightnessFields)
    const sendBrightness = useDebounce((event: React.ChangeEvent<HTMLInputElement>) => {
        commandNumber(brightnessFields, Number(event.target.value))
    }, 300)

    return (
        <div className="room-type-card__controls">
            {powerFields.length > 0 && (
                <div className="room-type-card__control-row">
                    <div>
                        <Typography type="body">{t("deviceFields.power")}</Typography>
                        <Typography type="small">{power.label}</Typography>
                    </div>
                    <Switch checked={power.checked} onChange={() => commandBoolean(powerFields, power.nextValue)} />
                </div>
            )}
            {brightnessFields.length > 0 && brightnessRange.min <= brightnessRange.max && (
                <div className="room-type-card__slider">
                    <div className="room-type-card__control-row">
                        <Typography type="body">{t("deviceFields.brightness")}</Typography>
                        <Typography type="small">{brightnessValue == null ? "—" : `${Math.round(brightnessValue)}%`}</Typography>
                    </div>
                    <Slider min={brightnessRange.min} max={brightnessRange.max} value={brightnessValue} onChange={sendBrightness} />
                </div>
            )}
            {powerFields.length === 0 && brightnessFields.length === 0 && <UnsupportedControls />}
        </div>
    )
}

const SwitchControls: React.FC<GroupControlProps> = ({ fields, commandBoolean }) => {
    const { t } = useTranslation()
    const names = Array.from(new Set(fields
        .filter(({ field, name }) => field.type === "binary" && !field.read_only && name !== "action")
        .map(({ name }) => name)))

    if (!names.length) return <UnsupportedControls />
    return (
        <div className="room-type-card__controls">
            {names.map(name => {
                const targets = fields.filter(item => item.name === name && item.field.type === "binary" && !item.field.read_only)
                const aggregate = getAggregateBoolean(targets)
                return (
                    <div className="room-type-card__control-row" key={name}>
                        <div>
                            <Typography type="body">{name.startsWith("state") ? t("devices.channel", { number: name.slice(5) }) : t(`deviceFields.${name}`, { defaultValue: name })}</Typography>
                            <Typography type="small">{aggregate.label}</Typography>
                        </div>
                        <Switch checked={aggregate.checked} onChange={() => commandBoolean(targets, aggregate.nextValue)} />
                    </div>
                )
            })}
        </div>
    )
}

interface ClimateControlsProps extends LightControlsProps {
    setFieldValue: (targets: DeviceField[], valueFor: (target: DeviceField) => string) => Promise<void>
}

const ClimateControls: React.FC<ClimateControlsProps> = ({ fields, commandBoolean, commandNumber, setFieldValue }) => {
    const { t } = useTranslation()
    const currentTempFields = fields.filter(({ name }) => name === "temp")
    const targetTempFields = fields.filter(({ name, field }) => isTemperatureTarget(name) && field.type === "number" && !field.read_only)
    const booleanNames = Array.from(new Set(fields
        .filter(({ field, name }) => field.type === "binary" && !field.read_only && ["cool", "heat"].includes(name))
        .map(({ name }) => name)))
    const modeNames = Array.from(new Set(fields
        .filter(({ field, name }) => field.type === "enum" && !field.read_only && isModeField(name))
        .map(({ name }) => name)))
    const targetRange = fieldRange(targetTempFields)
    const targetValue = getAggregateNumber(targetTempFields)
    const sendTargetTemp = useDebounce((event: React.ChangeEvent<HTMLInputElement>) => {
        commandNumber(targetTempFields, Number(event.target.value))
    }, 300)

    return (
        <div className="room-type-card__controls">
            {currentTempFields.length > 0 && (
                <div className="room-type-card__metric">
                    <Typography type="small">{t("devices.currentTemperature")}</Typography>
                    <Typography type="title-2">{formatAverage(getAggregateNumber(currentTempFields), currentTempFields)} </Typography>
                </div>
            )}
            {targetTempFields.length > 0 && targetRange.min <= targetRange.max && (
                <div className="room-type-card__slider">
                    <div className="room-type-card__control-row">
                        <Typography type="body">{t("devices.targetTemperature")}</Typography>
                        <Typography type="small">{targetValue == null ? "—" : `${targetValue.toFixed(1)}${targetTempFields[0].field.unit ?? "°"}`}</Typography>
                    </div>
                    <Slider min={targetRange.min} max={targetRange.max} value={targetValue} onChange={sendTargetTemp} />
                </div>
            )}
            {booleanNames.map(name => {
                const targets = fields.filter(item => item.name === name && item.field.type === "binary" && !item.field.read_only)
                const aggregate = getAggregateBoolean(targets)
                return (
                    <div className="room-type-card__control-row" key={name}>
                        <div>
                            <Typography type="body">{t(`deviceFields.${name}`, { defaultValue: name })}</Typography>
                            <Typography type="small">{aggregate.label}</Typography>
                        </div>
                        <Switch checked={aggregate.checked} onChange={() => commandBoolean(targets, aggregate.nextValue)} />
                    </div>
                )
            })}
            {modeNames.map(name => {
                const targets = fields.filter(item => item.name === name && item.field.type === "enum" && !item.field.read_only)
                const commonOptions = targets.length
                    ? (targets[0].field.enum_values ?? "").split(",").map(value => value.trim()).filter(Boolean)
                        .filter(option => targets.every(({ field }) => (field.enum_values ?? "").split(",").map(value => value.trim()).includes(option)))
                    : []
                const value = targets.map(readValue).find((item): item is string => item !== undefined)
                return commonOptions.length > 0 && (
                    <div className="room-type-card__mode" key={name}>
                        <Typography type="body">{t("deviceFields.mode")}</Typography>
                        <SelectField
                            border
                            value={value}
                            items={commonOptions}
                            onChange={(next: string) => void setFieldValue(targets, () => next)}
                        />
                    </div>
                )
            })}
            {!currentTempFields.length && !targetTempFields.length && !booleanNames.length && !modeNames.length && <UnsupportedControls />}
        </div>
    )
}

const GenericFields: React.FC<{ fields: DeviceField[] }> = ({ fields }) => {
    const readableFields = fields.filter(({ field }) => field.type === "number" || field.type === "text" || field.type === "enum")
    if (!readableFields.length) return <UnsupportedControls />
    const values = Array.from(new Set(readableFields.map(({ name }) => name)))
    return (
        <div className="room-type-card__controls">
            {values.map(name => {
                const value = readableFields.find(item => item.name === name && readValue(item) !== undefined)
                return value ? (
                    <div className="room-type-card__control-row" key={name}>
                        <Typography type="body">{name}</Typography>
                        <Typography type="small">{readValue(value)}{value.field.unit ? ` ${value.field.unit}` : ""}</Typography>
                    </div>
                ) : null
            })}
        </div>
    )
}

const UnsupportedControls = () => {
    const { t } = useTranslation()
    return (
        <div className="room-type-card__controls">
            <Typography type="small">{t("rooms.noControls")}</Typography>
        </div>
    )
}

const isBooleanField = (fields: DeviceField[], name: string) =>
    fields.some(item => item.name === name && item.field.type === "binary" && !item.field.read_only)

const isReadOnly = (fields: DeviceField[], name: string) =>
    fields.every(item => item.name !== name || item.field.read_only)

const formatAverage = (value: number | undefined, fields: DeviceField[]) => {
    if (value === undefined) return "—"
    const unit = fields.find(({ field }) => field.unit)?.field.unit
    return `${value.toFixed(1)}${unit ? ` ${unit}` : "°"}`
}


