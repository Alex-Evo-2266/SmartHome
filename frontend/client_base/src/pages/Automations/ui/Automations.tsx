import { useScreenSize, ScreenSize } from "alex-evo-sh-ui-kit"

import './Automations.scss'
import { AutomationCard } from "@src/widgets/Automation_v4/ui/AutomationList"

export const AutomationPage = () => {

    const {screen} = useScreenSize()


    if(screen === ScreenSize.MOBILE)
    {
        return(
            <div className="automation-page-small container-page">
                <div style={{marginTop: '5px'}}>
                    <AutomationCard/>
                </div>
            </div>
        )
    }

    return(
        <>
            <div className="automation-page container-page">
                <AutomationCard/>
            </div>

        </>
        
    )
}
