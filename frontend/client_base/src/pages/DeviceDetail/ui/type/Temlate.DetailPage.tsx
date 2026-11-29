import { ArrowLeft, ContentBox, IconButton, ScreenSize, SizeContext, Typography } from "alex-evo-sh-ui-kit";
import { useContext } from "react";
import { useNavigate } from 'react-router-dom';

import { FieldHistory } from "../../../../entites/devices/models/history";
import { DeviceDetailProps } from "../../models/props";
import { Diagramm } from "../diagrams";
import { MenuDeviceCard } from "../MenuDeviceCard"

import './DetailTemplate.scss'

const classNamePostfix = {
    [ScreenSize.MOBILE]: "min",
    [ScreenSize.STANDART]: "base",
    [ScreenSize.BIG_SCREEN]: "big"
}

export interface DetailDeviceTemplateProps extends DeviceDetailProps{
    diagrams?: FieldHistory[]
    children: React.ReactNode
    imageControl?: React.ReactNode
    rightPanel?: React.ReactNode
}

export const DetailDeviceTemplate:React.FC<DetailDeviceTemplateProps> = ({device, onEdit, diagrams=[], children, imageControl, rightPanel}) => {

    const {screen} = useContext<{screen: ScreenSize}>(SizeContext)
    const navigate = useNavigate();

    return (
        <div className={`detail-page container-page detail-page--${classNamePostfix[screen]}`}>
            {diagrams.length !== 0 && 
            <div className={`detail-content ${diagrams.length !== 0 ? "detail-content--filled" : "detail-content--empty"}`}>
                {
                    diagrams.map((item, index)=>(
                        <Diagramm key={`diagram-${index}`} data={item}/>
                    ))
                }
            </div>
            }
            <div className="mobile-content detail-content detail-content-main">
                <IconButton style={{zIndex: 100}} onClick={()=>navigate("/device")} className="detail-back" icon={<ArrowLeft/>} transparent/>
                <div className="header-container">
                    <div className="image-container">
                        {imageControl}
                    </div>
                </div>
                <Typography className="detail-name" type='heading'>{device.name}</Typography>
                <Typography className="detail-name" type='body'>{device.system_name}</Typography>
                {children}
            </div>
            {
                rightPanel && 
                <div className={`detail-content ${rightPanel ? "detail-content--filled" : "detail-content--empty"}`}>
                    {rightPanel}
                </div>
            }
            
            <MenuDeviceCard status={device.status} system_name={device.system_name} name={device.name} onEdit={onEdit}/>
        </div>
    )
}
