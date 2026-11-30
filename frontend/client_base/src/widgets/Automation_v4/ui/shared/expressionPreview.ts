import i18n from "@src/shared/lib/i18n";

import type {
  Automation,
  ExpressionArgWithNull,
  ExpressionCapabilitiesResponse,
} from "@src/entites/automation_v4";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function formatLiteralValue(value: unknown): string {
  if (value === null || value === undefined) return i18n.t("automation.preview.notSet");
  if (typeof value === "boolean") return value ? i18n.t("common.yes") : i18n.t("common.no");
  if (typeof value === "string") return value || i18n.t("automation.preview.emptyString");
  if (typeof value === "number") return String(value);

  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function getOperatorLabel(
  capabilities: ExpressionCapabilitiesResponse | null,
  type: "binary" | "unary" | "group",
  op: unknown,
): string {
  if (typeof op !== "string") return i18n.t("automation.preview.operation");

  const operators = capabilities?.operators[type];
  const operator = operators?.find((item) => item.id === op);

  return operator?.symbol ?? operator?.name ?? op;
}

function getFunctionLabel(
  capabilities: ExpressionCapabilitiesResponse | null,
  fn: unknown,
): string {
  if (typeof fn !== "string") return i18n.t("automation.preview.function");

  const func = capabilities?.functions.find((item) => item.id === fn);

  return func?.name ?? fn;
}

export type PathDisplayFormatter = (path: string) => string;

export function getExpressionPreview(
  value: ExpressionArgWithNull | unknown,
  expressions: Automation["expressions"],
  capabilities: ExpressionCapabilitiesResponse | null,
  formatPath?: PathDisplayFormatter,
): string {
  return renderExpressionPreview(
    value,
    expressions,
    capabilities,
    formatPath,
    0,
  );
}

function renderExpressionPreview(
  value: ExpressionArgWithNull | unknown,
  expressions: Automation["expressions"],
  capabilities: ExpressionCapabilitiesResponse | null,
  formatPath: PathDisplayFormatter | undefined,
  depth: number,
): string {
  if (!value) return i18n.t("automation.preview.notSet");

  if (!isRecord(value) || depth > 5) {
    return i18n.t("automation.preview.expression");
  }

  const nested = (item: unknown) =>
    renderExpressionPreview(
      item,
      expressions,
      capabilities,
      formatPath,
      depth + 1,
    );

  switch (value.type) {
    case "literal":
      return formatLiteralValue(value.value);

    case "path":
      return typeof value.path === "string"
        ? formatPath?.(value.path) ?? value.path
        : i18n.t("automation.preview.pathNotSelected");

    case "ref": {
      if (typeof value.ref !== "string") {
        return i18n.t("automation.preview.expressionNotFound");
      }

      const expression: unknown = expressions[value.ref];

      if (!isRecord(expression)) {
        return i18n.t("automation.preview.expressionNotFound");
      }

      switch (expression.type) {
        case "binary": {
          const left = nested(expression.left);
          const right = nested(expression.right);
          const operator = getOperatorLabel(
            capabilities,
            "binary",
            expression.op,
          );

          return `${left} ${operator} ${right}`;
        }

        case "unary": {
          const operator = getOperatorLabel(
            capabilities,
            "unary",
            expression.op,
          );

          const argument = nested(expression.arg);

          return `${operator}${operator.length > 1 ? " " : ""}${argument}`;
        }

        case "group": {
          const items = Array.isArray(expression.items)
            ? expression.items
            : [];

          const operator = getOperatorLabel(
            capabilities,
            "group",
            expression.op,
          );

          return items.length
            ? items.map(nested).join(` ${operator} `)
            : i18n.t("automation.preview.emptyGroup");
        }

        case "call": {
          const fn = getFunctionLabel(capabilities, expression.fn);
          const args = Array.isArray(expression.args)
            ? expression.args
            : [];

          return `${fn}(${args.map(nested).join(", ")})`;
        }

        default:
          return i18n.t("automation.preview.expression");
      }
    }

    default:
      return i18n.t("automation.preview.expression");
  }
}

export function getConditionLabel(
  value: ExpressionArgWithNull,
  formatPath?: PathDisplayFormatter,
): {
  type: string;
  title: string;
  description: string;
} {
  if (!value) {
    return {
      type: i18n.t("automation.preview.notSet"),
      title: i18n.t("automation.preview.conditionMissing"),
      description: i18n.t("automation.preview.conditionMissingHint"),
    };
  }

  switch (value.type) {
    case "literal":
      return {
        type: i18n.t("automation.preview.constant"),
        title: String(value.value ?? "null"),
        description: i18n.t("automation.preview.constantDescription"),
      };

    case "path":
      return {
        type: i18n.t("automation.preview.path"),
        title: formatPath?.(value.path) ?? value.path,
        description: i18n.t("automation.preview.pathDescription"),
      };

    case "ref":
      return {
        type: i18n.t("automation.preview.expression"),
        title: value.ref
          ? i18n.t("automation.preview.compoundExpression")
          : i18n.t("automation.preview.expressionNotSelected"),
        description: value.ref
          ? `ID: ${value.ref}`
          : i18n.t("automation.preview.selectExpressionHint"),
      };

    default:
      return {
        type: i18n.t("automation.preview.expression"),
        title: i18n.t("automation.preview.unknownValue"),
        description: i18n.t("automation.preview.configureConditionHint"),
      };
  }
}