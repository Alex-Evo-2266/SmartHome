import { ArrowLeft, IconButton, Panel, Typography } from "alex-evo-sh-ui-kit"
import { ReactNode } from "react"
import { useNavigate } from "react-router-dom"

import "./SettingsSubheader.scss"

interface SettingsSubheaderProps {
    title: string
    actions?: ReactNode
}

export const SettingsSubheader: React.FC<SettingsSubheaderProps> = ({ title, actions }) => {

    const navigate = useNavigate()

    return (
        <Panel className="settings-subheader">
            <IconButton
                transparent
                icon={<ArrowLeft/>}
                onClick={() => navigate("/settings")}
                aria-label="back"
            />
            <Typography type="heading" className="settings-subheader__title">{title}</Typography>
            {
                actions &&
                <div className="settings-subheader__actions">{actions}</div>
            }
        </Panel>
    )
}
