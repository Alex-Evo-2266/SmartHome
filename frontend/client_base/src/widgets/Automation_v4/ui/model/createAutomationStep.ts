import i18n from "@src/shared/lib/i18n";
import type {
  AutomationStep,
} from "@src/entites/automation_v4";

import type { StepEditorKind } from "../../../../entites/automation_v4/helpers/editorTypes";

export function createAutomationStep(
  kind: StepEditorKind,
  _id: string,
): AutomationStep {
  switch (kind) {
    case "action":
      return {
        type: "action",
        command: "",
        params: {},
        label: i18n.t("automation.steps.newAction"),
        next: null,
      };

    case "delay":
      return {
        type: "delay",
        duration: {
          type: "literal",
          value: 1,
          data_type: "number",
        },
        label: i18n.t("automation.steps.delay"),
        next: null,
      };

    case "condition":
      return {
        type: "condition",
        condition: {
          type: "literal",
          value: false,
          data_type: "boolean",
        },
        label: i18n.t("automation.steps.condition"),
        on_true: null,
        on_false: null,
        next: null,
      };

    case "await":
      return {
        type: "await",
        trigger: {
          type: "device",
          device: "",
          field: "",
          condition: null,
        },
        label: i18n.t("automation.steps.await"),
        timeout: null,
        on_timeout: null,
        next: null,
      };

    case "script":
      return {
        type: "script",
        script: "",
        params: {},
        label: i18n.t("automation.steps.script"),
        next: null,
      };
  }
}