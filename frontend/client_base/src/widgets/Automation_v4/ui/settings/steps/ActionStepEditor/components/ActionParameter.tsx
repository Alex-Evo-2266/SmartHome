
import type {
  Automation,
  DeviceCommandParameter,
  ExpressionArg,
} from "@src/entites/automation_v4";

import { useTranslation } from "react-i18next";

import styles from "./ActionParameter.module.scss";
import { getExpressionPreview } from "../../../../shared/expressionPreview";
import { usePathDisplayLabel } from "../../../../shared/usePathDisplayLabel";
import { useActionCommands } from "../hooks/useActionCommands";

interface Props {
  parameter: DeviceCommandParameter;
  value?: ExpressionArg;
  expressions: Automation["expressions"];
  onOpenExpression: () => void;
}



export function ActionParameter({
  parameter,
  value,
  expressions,
  onOpenExpression,
}: Props) {
  const { t } = useTranslation();
  const hasValue = value !== undefined && value !== null;
    const { capabilities } = useActionCommands();
    const formatPath = usePathDisplayLabel();
  const preview = hasValue
    ? getExpressionPreview(value, expressions, capabilities, formatPath)
    : t("automation.valueNotSet");

  return (
    <section className={styles.parameter}>
      <div className={styles.header}>
        <div className={styles.titleWrapper}>
          <span className={styles.title}>
            {parameter.title || parameter.name}
          </span>

          <span className={styles.type}>
            {t(`automation.valueTypes.${parameter.data_type}`, { defaultValue: parameter.data_type })}
          </span>
        </div>
      </div>

      {parameter.description && (
        <p className={styles.description}>
          {parameter.description}
        </p>
      )}

      <button
        type="button"
        className={`${styles.expressionButton} ${
          hasValue ? styles.hasValue : styles.empty
        }`}
        onClick={onOpenExpression}
      >
        <span className={styles.expressionContent}>
          <span className={styles.expressionLabel}>
            {hasValue ? t("automation.expression.label") : t("automation.expression.configure")}
          </span>

          <span className={styles.expressionPreview}>
            {preview}
          </span>
        </span>

        <span className={styles.editIcon} aria-hidden="true">
          ✎
        </span>
      </button>
    </section>
  );
}
