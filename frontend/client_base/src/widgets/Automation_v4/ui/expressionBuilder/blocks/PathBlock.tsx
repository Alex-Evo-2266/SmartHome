
import type {
    ExpressionValueType,
    PathArg
} from "@src/entites/automation_v4"

import { DialogPortal } from "@src/shared"

import {
    useContext,
    useMemo,
    useState
} from "react"

import {
    PathParameterField
} from "../../settings/steps/ActionStepEditor/components/PathParameterField"

import { contextAutomation } from "../StartBlock"

import { usePathDisplayLabel } from "../../shared/usePathDisplayLabel"

import styles from "./PathBlock.module.scss"
import { BaseDialog } from "alex-evo-sh-ui-kit"
import { useTranslation } from "react-i18next"

type PathBlockProps = {
    value?: PathArg
    allowedValueTypes?: readonly ExpressionValueType[]
    onChange: (value: PathArg) => void
}

export const PathBlock = ({
    value,
    allowedValueTypes,
    onChange
}: PathBlockProps) => {

    const [dialogVisible, setDialogVisible] = useState(false)

    const { t } = useTranslation()
    const getDisplayLabel = usePathDisplayLabel()

    const displayPath = value?.path
        ? getDisplayLabel(value.path)
        : ""

    return (
        <>
            <button
                type="button"
                className={`${styles.pathButton} ${
                    value?.path ? styles.selected : styles.empty
                }`}
                onClick={() => setDialogVisible(true)}
                title={displayPath || t("automation.expression.selectPath")}
            >
                <span className={styles.pathLabel}>
                    PATH
                </span>

                <span className={styles.pathValue}>
                    {displayPath || t("automation.expression.selectValue")}
                </span>

                <span className={styles.editIcon}>
                    ✎
                </span>
            </button>

            {dialogVisible && (
                <PathDialog
                    value={value}
                    allowedValueTypes={allowedValueTypes}
                    onChange={onChange}
                    onClose={() => setDialogVisible(false)}
                />
            )}
        </>
    )
}

type PathDialogProps = {
    value?: PathArg
    allowedValueTypes?: readonly ExpressionValueType[]
    onChange: (value: PathArg) => void
    onClose: () => void
}

export const PathDialog = ({
    value,
    allowedValueTypes,
    onChange,
    onClose
}: PathDialogProps) => {

    const { variables } = useContext(contextAutomation)

    console.log(allowedValueTypes)

    const allowedTypes = useMemo(()=>{
        const types = allowedValueTypes?.filter(i=>i!=="path") ?? []
        return types.length > 0? types : undefined
    },[allowedValueTypes])

    return (
        <DialogPortal>
            <BaseDialog onHide={onClose}>
                <PathParameterField
                    variables={variables}
                    value={value}
                    allowedValueTypes={allowedTypes}
                    onChange={onChange}
                />
            </BaseDialog>
        </DialogPortal>
    )
}