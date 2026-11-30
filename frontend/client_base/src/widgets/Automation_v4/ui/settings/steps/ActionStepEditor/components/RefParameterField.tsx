import type {
  Automation,
  ExpressionArg,
} from "@src/entites/automation_v4";

import { Button } from "alex-evo-sh-ui-kit";
import { useTranslation } from "react-i18next";

interface Props {
  value?: ExpressionArg;
  expressions: Automation["expressions"];
  onOpen: () => void;
}

export function RefParameterField({
  value,
  expressions,
  onOpen,
}: Props) {
  const { t } = useTranslation();
  const ref =
    value?.type === "ref"
      ? value.ref
      : null;

  const exists = ref
    ? Boolean(expressions[ref])
    : false;

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div>
        {exists
          ? t("automation.refField.link", { ref })
          : t("automation.refField.notCreated")}
      </div>

      <Button
        type="button"
        onClick={onOpen}
      >
        {exists
          ? t("automation.refField.edit")
          : t("automation.refField.create")}
      </Button>
    </div>
  );
}