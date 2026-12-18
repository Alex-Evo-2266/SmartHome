
import { useDeviceAPI } from '@src/entites/devices/api/getDevice';
import { getDeviceInStore } from '@src/entites/devices/helpers/getDeviceInStore';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';

import { ClimateDetail } from './type/ClimateDetail';
import { CurtainsDetail } from './type/CurtainsDetail';
import { DetailDeviceScenarioButton } from './type/DetailDeviceScenarioButton';
import { DoorDetail } from './type/DoorDetail';
import { DetailDeviceIlluminance } from './type/IlluminanceDetail';
import { DetailDeviceLight } from './type/LightDetail';
import { MotionDetail } from './type/MotionDetail';
import { WindowDetail } from './type/WindowDetail';
import { DeviceSchema } from '../../../entites/devices';
import { DialogPortal } from '../../../shared';
import { Loading } from '../../../shared/ui/Loading';
import { DeviceDetailProps } from '../models/props';
import { DetailDeviceSwitch } from './type/SwitchDetail';
import { DetailDeviceUncnow } from './type/Uncnow';
import { useAppSelector } from '../../../shared/lib/hooks/redux';
import { DeviceEdit } from '../../../widgets/EditDevice';


export const DetailDevice = () => {
    const { systemName } = useParams<{systemName: string}>();
    const navigate = useNavigate();
    const { t } = useTranslation();
    const {devicesData} = useAppSelector(state=>state.devices)
    const deviceInStore = useMemo(()=>getDeviceInStore(devicesData, systemName),[devicesData, systemName])
    const {getDevice} = useDeviceAPI()
    const [editVisible, setEditVisible] = useState<boolean>(false)
    const [aktualData, setAktualData] = useState<DeviceSchema | undefined>(deviceInStore)

    if(!systemName){
        navigate('/device')
        return null
    } 

    const loadDevice = useCallback(async(systemName:string)=>{
        const device = await getDevice(systemName)
        const vals = deviceInStore?.value
        if(vals){
            device.value = vals
            device.fields?.map((item)=>{
                return{...item, value: vals[item.name]}
            })
        }
        setAktualData(device)

    },[getDevice, deviceInStore])

    const loadThisDevice = useCallback(async()=>{
        loadDevice(systemName)
    },[loadDevice, systemName])

    useEffect(()=>{
        loadThisDevice()
    },[loadThisDevice])


    const components:{[key: string]: React.FC<DeviceDetailProps>} = {
        "LIGHT": DetailDeviceLight,
        "LIGHT_DECO": DetailDeviceLight,
        "SWITCH": DetailDeviceSwitch,
        "WINDOW_ILLUMINANCE": DetailDeviceIlluminance,
        "ILLUMINANCE": DetailDeviceIlluminance,
        "BUTTON": DetailDeviceScenarioButton,
        "CURTAINS": CurtainsDetail,
        "CLIMATE": ClimateDetail,
        "WINDOW": WindowDetail,
        "DOOR": DoorDetail,
        "MOTION": MotionDetail
    } as const 

    if(!aktualData)
        return <Loading/>

    if (!aktualData.fields) {
        return <div>{t("devices.fieldsNotLoaded")}</div>;
    }
    

    const Component = (aktualData.type_mask?.name_type && Object.keys(components).includes(aktualData.type_mask.name_type))? components[aktualData.type_mask.name_type]: DetailDeviceUncnow

    return (
        <>
            <Component device={aktualData} onEdit={()=>setEditVisible(true)}/>
            {
                editVisible &&
                <DialogPortal>
                    <DeviceEdit onHide={()=>setEditVisible(false)} data={aktualData} loadData={loadThisDevice}/>
                </DialogPortal>
            }
        </>
    )
    
}