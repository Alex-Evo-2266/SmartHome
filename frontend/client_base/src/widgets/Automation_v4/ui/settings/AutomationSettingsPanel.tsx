import type {
  Automation,
  AutomationStep,
} from "@src/entites/automation_v4";

import { StartSettings } from "./StartSettings";
import { ActionStepEditor } from "./steps/ActionStepEditor/ActionStepEditor";
import { useActionCommands } from "./steps/ActionStepEditor/hooks/useActionCommands";
import { AwaitStepEditor } from "./steps/AwaitStepEditor";
import { ConditionStepEditor } from "./steps/ConditionStepEditor";
import { DelayStepEditor } from "./steps/DelayStepEditor";
import { ScriptActionStepEditor } from "./steps/ScriptActionStepEditor";
import { getStepEditorKind } from "../../../../entites/automation_v4/helpers/editorTypes";
import { useTranslation } from "react-i18next";
import type {
  EditorSelection,
} from "../../../../entites/automation_v4/helpers/editorTypes";

interface AutomationSettingsPanelProps {
  automation: Automation;
  selection: EditorSelection | null;
  onChange: (patch: Partial<Automation>) => void;
  onExpressionsChange: (
    update: (expressions: Automation["expressions"]) => Automation["expressions"],
  ) => void;
  onStepChange: (id: string, step: AutomationStep) => void;
  onStepDelete: (id: string) => void;
}

export function AutomationSettingsPanel({
  automation,
  selection,
  onChange,
  onExpressionsChange,
  onStepChange,
  onStepDelete,
}: AutomationSettingsPanelProps) {

    const { t } = useTranslation();

    const {
      capabilities,
    } = useActionCommands();

  if(selection === null) return null

  if (selection.type === "start") {
    return (
      <StartSettings
        capabilities={capabilities}
        automation={automation}
        onChange={onChange}
        expressions={automation.expressions}
        onExpressionsChange={onExpressionsChange}
      />
    );
  }

  const step = automation.steps[selection.id];

  if (!step) {
    return (
      <div className="automation-settings__empty">
        <span>{t("automation.errors.stepNotFound")}</span>
        <p>{t("automation.errors.selectAnotherStep")}</p>
      </div>
    );
  }

  const editorProps = {
    key: selection.id,
    step,
    parameters: automation.parameters,
    expressions: automation.expressions,
    onChange: (nextStep: AutomationStep) =>
      onStepChange(selection.id, nextStep),
    onDelete: () => onStepDelete(selection.id),
    onExpressionChange: onExpressionsChange,
  };
  switch (getStepEditorKind(step)) {
    case "action":
      return <ActionStepEditor {...editorProps} />;

    case "delay":
      return <DelayStepEditor {...editorProps} />;

    case "condition":
      if (step.type !== "condition") return null;
      return <ConditionStepEditor {...editorProps} step={step} />;

    case "await":
      if (step.type !== "await") return null;
      return (
        <AwaitStepEditor
          {...editorProps}
          step={step}
          capabilities={capabilities}
        />
      );

    case "script":
      return <ScriptActionStepEditor {...editorProps} automation={automation} />;
  }
}