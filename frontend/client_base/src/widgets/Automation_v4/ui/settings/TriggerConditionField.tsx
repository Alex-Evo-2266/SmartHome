
import type { ExpressionArgWithNull } from "@src/entites/automation_v4";
import { Typography } from "alex-evo-sh-ui-kit";
import { useTranslation } from "react-i18next";
import { getConditionLabel } from "../shared/expressionPreview";
import { usePathDisplayLabel } from "../shared/usePathDisplayLabel";
import "./TriggerConditionField.scss";

interface TriggerConditionFieldProps {
  value: ExpressionArgWithNull;
  onEdit: () => void;
  onRemove: () => void;
}

export function TriggerConditionField({
  value,
  onEdit,
  onRemove,
}: TriggerConditionFieldProps) {
  const { t } = useTranslation();
  const formatPath = usePathDisplayLabel();
  const preview = getConditionLabel(value, formatPath);

  return (
    <div className="trigger-condition">
      <div className="trigger-condition__header">
        <div className="trigger-condition__heading">
          <Typography type="small">
            {t("automation.condition.title")}
          </Typography>

          <span className="trigger-condition__type">BOOLEAN</span>
        </div>

        {value && (
          <span className="trigger-condition__status">
            {t("automation.condition.configured")}
          </span>
        )}
      </div>

      <div
        className={`trigger-condition__card ${
          value ? "trigger-condition__card--filled" : "trigger-condition__card--empty"
        }`}
      >
        <div className="trigger-condition__main" onClick={onEdit}>
          <div className="trigger-condition__icon">
            <span>{value ? "ƒ" : "+"}</span>
          </div>

          <div className="trigger-condition__content">
            <div className="trigger-condition__title">
              <Typography type="body">
                {preview.title}
              </Typography>

              {value && (
                <span className="trigger-condition__kind">
                  {preview.type}
                </span>
              )}
            </div>

            <Typography
              type="small"
              className="trigger-condition__description"
            >
              {preview.description}
            </Typography>
          </div>
        </div>

        <div className="trigger-condition__actions">
          {value && (
            <button
              type="button"
              className="trigger-condition__action trigger-condition__action--remove"
              onClick={onRemove}
              title={t("automation.condition.delete")}
            >
              ×
            </button>
          )}

          <button
            type="button"
            className="trigger-condition__action trigger-condition__action--edit"
            onClick={onEdit}
            title={value ? t("automation.condition.edit") : t("automation.condition.add")}
          >
            {value ? t("automation.condition.editShort") : t("automation.condition.configure")}
          </button>
        </div>
      </div>
    </div>
  );
}
