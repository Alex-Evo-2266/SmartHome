import type { AutomationStep } from "@src/entites/automation_v4";
import i18n from "@src/shared/lib/i18n";

export type EditorSelection =
  | { type: "start" }
  | { type: "step"; id: string };

export type StepEditorKind =
  | "action"
  | "delay"
  | "condition"
  | "await"
  | "script";

export const STEP_TITLE_KEYS: Record<StepEditorKind, string> = {
  action: "automation.steps.action",
  delay: "automation.steps.delay",
  condition: "automation.steps.condition",
  await: "automation.steps.await",
  script: "automation.steps.script",
};

export const getStepTypeTitle = (kind: StepEditorKind): string =>
  i18n.t(STEP_TITLE_KEYS[kind]);

export const STEP_ICONS: Record<StepEditorKind, string> = {
  action: "⚡",
  delay: "◷",
  condition: "⑂",
  await: "◉",
  script: "ƒ",
};

export function getStepEditorKind(
  step: AutomationStep,
): StepEditorKind {
  switch (step.type) {
    case "action":
      return "action";
    case "delay":
      return "delay";
    case "condition":
      return "condition";
    case "await":
      return "await";
    case "script":
      return "script";
  }
}

export function getStepTitle(step: AutomationStep): string {
  return step.label || getStepTypeTitle(getStepEditorKind(step));
}


export type TriggerKind = "device" | "room" | "time";

export type StepInsertTarget =
  | { type: "start" }
  | { type: "next"; stepId: string }
  | {
      type: "condition-branch";
      stepId: string;
      branch: "true" | "false";
    };