import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { AutomationStep } from "@src/entites/automation_v4";
import { JsonContainer } from "alex-evo-sh-ui-kit";

interface StepJsonEditorProps {
  title: string;
  step: AutomationStep;
  onChange: (step: AutomationStep) => void;
  onDelete: () => void;
}

export function StepJsonEditor({
  title,
  step,
  onChange,
  onDelete,
}: StepJsonEditorProps) {
  const { t } = useTranslation();
  const [draft] = useState(() =>
    JSON.stringify(step, null, 2),
  );
  const [error, setError] = useState<string | null>(null);

  function applyChanges() {
    try {
      const value: unknown = JSON.parse(draft);

      if (
        typeof value !== "object" ||
        value === null ||
        Array.isArray(value)
      ) {
        throw new Error(t("automation.jsonEditor.expectedObject"));
      }

      const candidate = value as AutomationStep;

      if (candidate.type !== step.type) {
        throw new Error(
          t("automation.jsonEditor.typeChangeForbidden"),
        );
      }

      onChange(candidate);
      setError(null);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : t("automation.jsonEditor.parseError"),
      );
    }
  }

  return (
    <div className="automation-settings">
      <div className="automation-settings__header">
        <span className="automation-editor__eyebrow">
          {t("automation.stepSettings")}
        </span>

        <h2>{title}</h2>

        <p>
          {t("automation.jsonEditor.temporaryForm")}
        </p>
      </div>

      <section className="automation-settings__section">



        <JsonContainer name="step" data={JSON.parse(draft)} readonly/>

        {error && (
          <p className="automation-settings__error">{error}</p>
        )}

        <button
          type="button"
          className="automation-button automation-button--primary"
          onClick={applyChanges}
        >
          {t("automation.jsonEditor.apply")}
        </button>
      </section>

      <div className="automation-settings__footer">
        <button
          type="button"
          className="automation-button automation-button--danger"
          onClick={onDelete}
        >
          {t("automation.deleteStep")}
        </button>
      </div>
    </div>
  );
}