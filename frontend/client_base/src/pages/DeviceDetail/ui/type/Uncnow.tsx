import { ContentBox } from "alex-evo-sh-ui-kit"
import { useTranslation } from "react-i18next"

import { DetailDeviceTemplate } from "./Temlate.DetailPage"
import { DeviceField } from "../../../../widgets/DeviceCard/ui/fields"
import { DeviceDetailProps } from "../../models/props"

import './SwitchDetail.scss'

export const DetailDeviceUncnow:React.FC<DeviceDetailProps> = ({device, onEdit}) => {

    const { t } = useTranslation()

    return(
        <DetailDeviceTemplate 
            device={device} 
            onEdit={onEdit} 
        >
            <div className={`main-control`}>
            </div>
            {
                device.fields && device.fields.length > 0 && 
                <ContentBox label={t("devices.other")} collapsible defaultVisible>
                    {
                        device.fields.map((item, index)=>(
                            <DeviceField deviceName={device.system_name} field={item} key={`${device.system_name}-field-${index}`}/>
                        ))
                    }
                </ContentBox>
            }
        </DetailDeviceTemplate>
    )
}

