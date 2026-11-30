import { MODAL_ROOT_ID } from "@src/const";
import type { Automation, LiteralArg } from "@src/entites/automation_v4";
import { useAutomationAPI } from "@src/entites/automation_v4";
import { SelectField, TimeField } from "@src/shared";
import {
  Button,
  ContentBox,
  DangerButton,
  NumberField,
  TextField,
} from "alex-evo-sh-ui-kit";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import i18n from "@src/shared/lib/i18n";

import { AddArgument, FormDataAddArgument } from "./dialogs/AddArgument";


// ─── Типы ──────────────────────────────────────────────────

type Parameters = Automation["parameters"];
type Parameter = Parameters[string];
type Definition = Parameter["definition"]
type DefinitionType = Exclude<Definition["type"], "enum" | "for_path">
type PathType = "string" | "number" | "boolean" | "any"

interface FunctionArgumentsEditorProps {
  automationId: string;
  parameters: Parameters;
  onChange: (parameters: Parameters) => void;
}

// ─── Константы ─────────────────────────────────────────────

const getDefinitionTypes = (): {
  value: DefinitionType;
  title: string;
}[] => [
  { value: "string", title: i18n.t("automation.argumentTypes.string") },
  { value: "number", title: i18n.t("automation.argumentTypes.number") },
  { value: "boolean", title: i18n.t("automation.argumentTypes.boolean") },
  { value: "time", title: i18n.t("automation.argumentTypes.time") },
  { value: "path", title: i18n.t("automation.argumentTypes.path") },
];

const getPathTypes = (): {
  value: PathType;
  title: string;
}[] => [
  { value: "any", title: "" },
  { value: "string", title: i18n.t("automation.argumentTypes.string") },
  { value: "number", title: i18n.t("automation.argumentTypes.number") },
  { value: "boolean", title: i18n.t("automation.argumentTypes.boolean") },
];

// ─── Создание определения ──────────────────────────────────

function createDefinition(type: DefinitionType): Definition {
  switch (type) {
    case "string":
      return {
        type: "string",
        default: "",
      };

    case "number":
      return {
        type: "number",
        default: 0,
      };

    case "boolean":
      return {
        type: "boolean",
        default: false,
      };

    case "time":
      return {
        type: "time",
        default: "08:00",
      };

    case "path":
      return {
        type: "path",
        path_type: "any",
        default: "",
      };
  }
}

function createParameter(name: string, type: DefinitionType, description: string = ""): Parameter {
  return {
    title: name,
    description: description,
    required: false,
    definition: createDefinition(type),
  };
}

function literalMatchesParameter(
  argument: LiteralArg,
  parameter: Parameter,
): boolean {
  if (argument.value === null || argument.value === undefined) return true;
  const expected = parameter.definition.type;
  if (expected === "path") return typeof argument.value === "string";
  if (argument.data_type && argument.data_type !== expected) return false;
  if (expected === "number") return typeof argument.value === "number";
  if (expected === "boolean") return typeof argument.value === "boolean";
  return typeof argument.value === "string";
}

function getIncomingCallErrors(
  automationId: string,
  parameters: Parameters,
  automations: Automation[],
): string[] {
  const errors: string[] = [];
  for (const caller of automations) {
    if (caller.id === automationId) continue;
    for (const [stepId, step] of Object.entries(caller.steps)) {
      if (step.type !== "script" || step.script !== automationId) continue;
      for (const name of Object.keys(step.params)) {
        if (!parameters[name]) {
          errors.push(i18n.t("automation.errors.argWillBeRemoved", { name: caller.name, step: stepId, arg: name }));
        }
      }
      for (const [name, parameter] of Object.entries(parameters)) {
        const argument = step.params[name];
        if (parameter.required && parameter.definition.default == null && !argument) {
          errors.push(i18n.t("automation.errors.requiredArgMissing", { name: caller.name, step: stepId, arg: name }));
        } else if (argument?.type === "literal" && !literalMatchesParameter(argument, parameter)) {
          errors.push(i18n.t("automation.errors.argTypeMismatch", { name: caller.name, step: stepId, arg: name }));
        }
      }
    }
  }
  return errors;
}

// ─── Компонент ─────────────────────────────────────────────

export function FunctionArgumentsEditor({
  automationId,
  parameters,
  onChange,
}: FunctionArgumentsEditorProps) {
  const { t } = useTranslation();
  const [addDialogVisible, setAddDialogVisible] = useState(false);
  const [parameterError, setParameterError] = useState<string | null>(null);
  const [automations, setAutomations] = useState<Automation[]>([]);
  const { getAutomationAll } = useAutomationAPI();

  useEffect(() => {
    let current = true;
    void getAutomationAll().then(items => {
      if (current) setAutomations(items);
    }).catch(() => undefined);
    return () => {
      current = false;
    };
  }, [getAutomationAll]);

  const entries = Object.entries(parameters ?? {});
  const callErrors = useMemo(
    () => getIncomingCallErrors(automationId, parameters, automations),
    [automationId, automations, parameters],
  );

  // Обновление параметра целиком.
  function updateParameter(
    key: string,
    parameter: Parameter,
  ) {
    onChange({
      ...parameters,
      [key]: parameter,
    });
  }

  // Обновление только определения параметра.
  function updateDefinition(
    key: string,
    definition: Definition,
  ) {
    const parameter = parameters[key];

    if (!parameter) return;

    updateParameter(key, {
      ...parameter,
      definition,
    });
  }

  // Добавление аргумента.
  const addParameter = useCallback((kind: FormDataAddArgument) => {
    const name = kind.name.trim();
    if (!name || Object.prototype.hasOwnProperty.call(parameters, name)) {
      setParameterError(t("automation.errors.argIdInvalid"));
      return;
    }
    setParameterError(null);
    onChange({
      ...parameters,
      [name]: createParameter(name, kind.type, kind.discription),
    });
  }, [onChange, parameters, t]);

  // Удаление аргумента.
  function removeParameter(key: string) {
    const updated = { ...parameters };

    delete updated[key];

    onChange(updated);
  }

  // Переименование ключа аргумента.
  function renameParameter(oldKey: string, newName: string) {
    const key = newName.trim();

    if (
      !key ||
      key === oldKey ||
      Object.prototype.hasOwnProperty.call(parameters, key)
    ) {
      return;
    }

    const updated: Parameters = {};

    for (const [currentKey, parameter] of Object.entries(parameters)) {
      updated[currentKey === oldKey ? key : currentKey] = parameter;
    }

    onChange(updated);
  }

  return (
    <section className="automation-settings__section">
      <div className="automation-settings__row">
        <label>{t("automation.arguments.title")}</label>

        <span className="automation-editor__step-count">
          {entries.length}
        </span>
      </div>

      {entries.length === 0 && (
        <div className="automation-settings__empty">
          <span>{t("automation.arguments.empty")}</span>
          <p>
            {t("automation.arguments.emptyHint")}
          </p>
        </div>
      )}

      {parameterError && <div role="alert">{parameterError}</div>}

      {callErrors.length > 0 && (
        <div role="alert" className="automation-settings__empty">
          <span>{t("automation.arguments.callErrorsTitle")}</span>
          {callErrors.map(error => <p key={error}>{error}</p>)}
          <p>{t("automation.arguments.callErrorsHint")}</p>
        </div>
      )}

      <div className="automation-trigger-list">
        {entries.map(([key, parameter]) => {
          const definition = parameter.definition;

          return (
            <div
              className="automation-trigger-item"
              key={key}
            >
              <ContentBox
                label={t("automation.arguments.argument", { name: parameter.title || key })}
                border
                collapsible
                defaultVisible
              >
                <TextField
                  border
                  disabled
                  placeholder="name"
                  value={key}
                  onChange={(data: string) => {
                    renameParameter(key, data);
                  }}
                />


                <TextField
                  border
                  placeholder={t("automation.arguments.name")}
                  value={parameter.title}
                  onChange={(title: string) => {
                    updateParameter(key, { ...parameter, title });
                  }}
                />

                <TextField
                  border
                  placeholder={t("automation.arguments.description")}
                  value={parameter.description ?? ""}
                  onChange={(description: string) => {
                    updateParameter(key, { ...parameter, description });
                  }}
                />

                <SelectField
                  border
                  placeholder={t("automation.arguments.required")}
                  items={[
                    { value: "true", title: t("automation.arguments.requiredYes") },
                    { value: "false", title: t("automation.arguments.requiredNo") },
                  ]}
                  value={String(parameter.required)}
                  onChange={(value: string) => {
                    updateParameter(key, {
                      ...parameter,
                      required: value === "true",
                    });
                  }}
                />

                <SelectField
                  border
                  placeholder="type"
                  items={getDefinitionTypes().map((item) => ({
                    value: item.value,
                    title: item.title,
                  }))}
                  value={definition.type}
                  onChange={(value) => {
                    updateDefinition(
                      key,
                      createDefinition(value as DefinitionType),
                    );
                  }}
                />

                {definition.type === "string" && (
                  <TextField
                    border
                    placeholder="default"
                    value={definition.default}
                    onChange={(value: string) => {
                        updateDefinition(key, {
                          type: "string",
                          default: value,
                        });
                      }}
                  />
                )}

                {definition.type === "number" && (
                  <NumberField
                    border
                    placeholder="default"
                    value={definition.default}
                    onChange={(value: number | string) => {
                        updateDefinition(key, {
                          type: "number",
                          default: typeof value === "number" ? value : Number(value),
                        });
                      }}
                  />
                )}

                {definition.type === "boolean" && (
                    <SelectField items={[{
                      title: "true",
                      value: "true"
                    },{
                      title: "false",
                      value: "false"
                    }]}
                    border
                    placeholder="default"
                    value={String(Boolean(definition.default))}
                    onChange={(value: string) => {
                        updateDefinition(key, {
                          type: "boolean",
                          default:
                            value === ""
                              ? null
                              : value === "true",
                        });
                      }}
                    />
                )}

                {definition.type === "time" && (
                    <TimeField
                      border
                      value={
                        typeof definition.default === "string"
                          ? definition.default
                          : ""
                      }
                      onChange={(value) =>
                        updateDefinition(key, {
                          type: "time",
                          default: value,
                        })
                      }
                    />
                )}

                {definition.type === "path" && (
                  <>
                  <SelectField border items={getPathTypes()} value={definition.path_type} onChange={(value) =>
                        updateDefinition(key, {
                          type: "path",
                          path_type: value as PathType,
                          default: null,
                        })
                      }/>
                  </>
                  
                )}
                <DangerButton
                // @ts-expect-error -- UI Kit DangerButton поддерживает style во время выполнения.
                  style={{
                    background: "var(--Error-color)",
                    color: "var(--On-primary-color)",
                    border: "none",
                    borderRadius: 8,
                    padding: "10px 12px",
                    fontSize: 14,
                    lineHeight: "14px",
                    cursor: "pointer",
                  }}
                  container={document.getElementById(MODAL_ROOT_ID)}
                  type="button"
                  size="small"
                  text={t("automation.arguments.deleteConfirm")}
                  header={t("automation.arguments.deleteTitle")}
                  onClick={() => removeParameter(key)}
                >
                  {t("automation.arguments.deleteTitle")}
                </DangerButton>
              </ContentBox>
            </div>
          );
        })}
      </div>

      {/* Добавление аргумента */}

      <div className="automation-add-step">
        <Button
          onClick={()=>setAddDialogVisible(true)}
        >
          {t("automation.arguments.add")}
        </Button>
      </div>
      {
        addDialogVisible && <AddArgument onHide={()=>setAddDialogVisible(false)} onSuccess={addParameter}/>
      }
    </section>
  );
}