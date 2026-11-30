import type {
  Automation,
  AutomationStep,
  DeviceCommandParameter,
  ExpressionArg,
  LiteralArg,
  ScriptParameter,
} from "@src/entites/automation_v4";
import { useAutomationAPI } from "@src/entites/automation_v4";
import { SelectField } from "@src/shared";
import { Button, Typography } from "alex-evo-sh-ui-kit";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import styles from "./StepSettingsHeader.module.scss";
import { ExpressionBuilderModal } from "../../expressionBuilder/StartBlock";
import { useAutomationVariables } from "../../shared/useAutomationVariables";
import { ActionParameter } from "./ActionStepEditor/components/ActionParameter";
import { useActionCommands } from "./ActionStepEditor/hooks/useActionCommands";
import { defaultParameterValue } from "./ActionStepEditor/utils/defaultParameterValue";

interface Props {
  automation: Automation;
  step: AutomationStep;
  parameters: Automation["parameters"];
  expressions: Automation["expressions"];
  onChange: (step: AutomationStep) => void;
  onDelete: () => void;
  onExpressionChange: (
    update: (
      expressions: Automation["expressions"],
    ) => Automation["expressions"],
  ) => void;
}

type ScriptStep = Extract<AutomationStep, { type: "script" }>;

function toCommandParameter(
  name: string,
  parameter: ScriptParameter,
): DeviceCommandParameter {
  const definition = parameter.definition;
  return {
    name,
    title: parameter.title || name,
    description: parameter.description,
    required: parameter.required,
    data_type: definition.type,
    ...(definition.type === "path"
      ? { path_res_type: definition.path_type }
      : {}),
  };
}

function isLiteralCompatible(
  argument: LiteralArg,
  parameter: ScriptParameter,
): boolean {
  if (argument.value === null || argument.value === undefined) return true;

  const expectedType = parameter.definition.type;
  if (expectedType === "path") return typeof argument.value === "string";
  if (argument.data_type && argument.data_type !== expectedType) return false;

  switch (expectedType) {
    case "number":
      return typeof argument.value === "number";
    case "boolean":
      return typeof argument.value === "boolean";
    case "string":
    case "time":
      return typeof argument.value === "string";
    default:
      return argument.data_type === expectedType;
  }
}

function isCompatible(
  argument: ExpressionArg,
  parameter: ScriptParameter,
): boolean {
  return argument.type !== "literal" || isLiteralCompatible(argument, parameter);
}

function defaultValue(parameter: DeviceCommandParameter): ExpressionArg {
  return defaultParameterValue(parameter);
}

function buildParams(
  target: Automation,
  previous: Record<string, ExpressionArg>,
): Record<string, ExpressionArg> {
  return Object.fromEntries(
    Object.entries(target.parameters).map(([name, parameter]) => {
      const commandParameter = toCommandParameter(name, parameter);
      const previousValue = previous[name];
      const definition = parameter.definition;

      if (previousValue && isCompatible(previousValue, parameter)) {
        return [name, previousValue];
      }
      if (definition.default !== null && definition.default !== undefined) {
        if (definition.type === "path") {
          return [name, { type: "path", path: definition.default }];
        }
        return [name, {
          type: "literal",
          value: definition.default,
          data_type: definition.type,
        }];
      }
      return [name, defaultValue(commandParameter)];
    }),
  );
}

function createsCycle(
  source: Automation,
  targetId: string,
  automations: Automation[],
): boolean {
  if (source.id === targetId) return true;

  const graph = new Map<string, string[]>();
  for (const automation of [...automations, source]) {
    graph.set(
      automation.id,
      Object.values(automation.steps)
        .filter((step): step is ScriptStep => step.type === "script")
        .map(step => step.script),
    );
  }

  const visited = new Set<string>();
  const reachesSource = (automationId: string): boolean => {
    if (automationId === source.id) return true;
    if (visited.has(automationId)) return false;
    visited.add(automationId);
    return (graph.get(automationId) ?? []).some(reachesSource);
  };

  return reachesSource(targetId);
}

export function ScriptActionStepEditor({
  automation,
  step,
  parameters,
  expressions,
  onChange,
  onDelete,
  onExpressionChange,
}: Props) {
  const { getAutomationAll } = useAutomationAPI();
  const { t } = useTranslation();
  const { capabilities } = useActionCommands();
  const [automations, setAutomations] = useState<Automation[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [expressionParameter, setExpressionParameter] =
    useState<DeviceCommandParameter | null>(null);

  const scriptStep = step.type === "script" ? step : null;
  const variables = useAutomationVariables(parameters);

  useEffect(() => {
    let current = true;
    setLoading(true);
    void getAutomationAll()
      .then(items => {
        if (!current) return;
        setAutomations(items);
        setLoadError(null);
      })
      .catch(() => {
        if (current) setLoadError(t("automation.scriptStep.loadError"));
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [getAutomationAll, t]);

  const selectedTarget = useMemo(
    () => automations.find(item => item.id === scriptStep?.script) ?? null,
    [automations, scriptStep?.script],
  );

  const availableTargets = useMemo(
    () => automations.filter(
      target => !createsCycle(automation, target.id, automations),
    ),
    [automation, automations],
  );

  useEffect(() => {
    if (!scriptStep || !selectedTarget) return;
    const params = buildParams(selectedTarget, scriptStep.params);
    if (JSON.stringify(params) !== JSON.stringify(scriptStep.params)) {
      onChange({ ...scriptStep, params });
    }
  }, [onChange, scriptStep, selectedTarget]);

  const selectTarget = useCallback((targetId: string) => {
    if (!scriptStep) return;
    const target = automations.find(item => item.id === targetId);
    if (!target || createsCycle(automation, targetId, automations)) return;
    onChange({
      ...scriptStep,
      script: target.id,
      label: t("automation.scriptStep.callLabel", { name: target.name }),
      params: buildParams(target, scriptStep.params),
    });
  }, [automation, automations, onChange, scriptStep]);

  if (!scriptStep) return null;

  const targetRestriction = scriptStep.script
    && createsCycle(automation, scriptStep.script, automations)
    ? t("automation.scriptStep.cycleError")
    : null;
  const missingTarget = scriptStep.script && !loading && !selectedTarget
    ? t("automation.scriptStep.missingTarget", { id: scriptStep.script })
    : null;

  const argumentParameters = Object.entries(selectedTarget?.parameters ?? {})
    .map(([name, parameter]) => toCommandParameter(name, parameter));
  const expressionValue = expressionParameter
    ? scriptStep.params[expressionParameter.name]
    : undefined;

  return (
    <>
      <header className={styles.header}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div>
            <Typography type="small" className={styles.eyebrow}>
              {t("automation.scriptStep.title")}
            </Typography>
            <Typography type="title-2">
              {selectedTarget?.name ?? t("automation.scriptStep.defaultName")}
            </Typography>
          </div>
          <Button type="button" onClick={onDelete}>{t("common.delete")}</Button>
        </div>
      </header>

      <div style={{ display: "grid", gap: 12, padding: "12px 0" }}>
        <SelectField
          border
          placeholder={t("automation.scriptStep.selectPlaceholder")}
          items={availableTargets.map(target => ({
            value: target.id,
            title: target.name,
          }))}
          value={scriptStep.script}
          onChange={selectTarget}
        />
        {loading && <div>{t("automation.scriptStep.loading")}</div>}
        {(loadError || missingTarget || targetRestriction) && (
          <div role="alert">
            {loadError || missingTarget || targetRestriction}
          </div>
        )}
        {selectedTarget?.description && <div>{selectedTarget.description}</div>}

        {selectedTarget && argumentParameters.length === 0 && (
          <div>{t("automation.scriptStep.noArguments")}</div>
        )}

        {argumentParameters.map(parameter => (
          <ActionParameter
            key={parameter.name}
            parameter={parameter}
            value={scriptStep.params[parameter.name]}
            expressions={expressions}
            onOpenExpression={() => setExpressionParameter(parameter)}
          />
        ))}
      </div>

      {expressionParameter && expressionValue && (
        <ExpressionBuilderModal
          type={expressionParameter.data_type}
          pathType={expressionParameter.path_res_type}
          value={expressionValue}
          expressions={expressions}
          capabilities={capabilities}
          variables={variables}
          onChange={(value: ExpressionArg) => {
            onChange({
              ...scriptStep,
              params: {
                ...scriptStep.params,
                [expressionParameter.name]: value,
              },
            });
          }}
          onExpressionsChange={onExpressionChange}
          onClose={() => setExpressionParameter(null)}
        />
      )}
    </>
  );
}
