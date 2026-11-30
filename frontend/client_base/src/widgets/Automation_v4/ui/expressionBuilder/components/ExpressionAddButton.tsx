
import { useTranslation } from "react-i18next"

import styles from "./ExpressionAddButton.module.scss"

interface ExpressionAddButtonProps {
    onClick: () => void
    label?: string
}

export const ExpressionAddButton = ({
    onClick,
    label = "+"
}: ExpressionAddButtonProps) => {
    const { t } = useTranslation()
    return (
        <button
            type="button"
            className={styles.addButton}
            onClick={onClick}
            title={t("automation.expression.addElement")}
        >
            {label}
        </button>
    )
}
