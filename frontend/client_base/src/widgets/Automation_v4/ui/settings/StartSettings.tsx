import type { Automation } from "@src/entites/automation_v4";
import { Typography } from "alex-evo-sh-ui-kit";
import { useTranslation } from "react-i18next";

import { FunctionArgumentsEditor } from "./FunctionArgumentsEditor";
import styles from "./StartSettings.module.scss";
import { TriggerEditor } from "./TriggerEditor";
import type { ExpressionBuilderModalProps } from "../expressionBuilder/StartBlock";
import { useAutomationVariables } from "../shared/useAutomationVariables";

interface StartSettingsProps {
  automation: Automation;
  onChange: (patch: Partial<Automation>) => void;

    expressions: Automation["expressions"];
    onExpressionsChange: ExpressionBuilderModalProps["onExpressionsChange"];
    // variables: ExpressionBuilderModalProps["variables"];
    capabilities: ExpressionBuilderModalProps["capabilities"];
}



export function StartSettings({
  automation,
  onChange,
  ...props
}: StartSettingsProps) {
  const { t } = useTranslation();
  const variables = useAutomationVariables(automation.parameters);

  return (
    <div className={styles.settings}>
      <header className={styles.header}>
        <Typography type="small" className={styles.eyebrow}>
          {t("automation.start.title")}
        </Typography>
        <Typography type="title-2">{t("automation.scenarioStart")}</Typography>
        <Typography type="small" className={styles.description}>
          {t("automation.start.description")}
        </Typography>
      </header>

      <div className={styles.groups}>
        <TriggerEditor
        {...{...props}}
        variables={variables}
          triggers={automation.trigger}
          onChange={(trigger) => onChange({ trigger })}
        />

        <FunctionArgumentsEditor
          automationId={automation.id}
          parameters={automation.parameters}
          onChange={(parameters) => onChange({ parameters })}
        />
      </div>
    </div>
  );
}
