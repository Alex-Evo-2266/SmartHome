import { Automation } from "@src/entites/automation_v4";
import { ListItem } from "alex-evo-sh-ui-kit";
import { useTranslation } from "react-i18next";

interface AutomationStartNodeProps {
  automation: Automation;
  selected: boolean;
  onSelect: () => void;
}

const modeLabes = (automation: Automation, t: (key: string)=>string)=>{
  if(automation.trigger.length > 0 && Object.keys(automation.parameters).length > 0){
    return t("automation.startModes.template")
  }
  else if(automation.trigger.length > 0){
    return t("automation.startModes.triggers")
  }
  else if(Object.keys(automation.parameters).length > 0){
    return t("automation.startModes.functionWithArgs")
  }
  else{
    return t("automation.startModes.functionNoArgs")
  }
};

export function AutomationStartNode({
  selected,
  onSelect,
  automation
}: AutomationStartNodeProps) {
  const { t } = useTranslation();
  return (
    <ListItem 
        active={selected}
        className="automation-editor_step"
        header={t("automation.scenarioStart")}
        icon={
            "▶"
        }
        title={modeLabes(automation, t)}
        onClick={onSelect}
    />
  );
}