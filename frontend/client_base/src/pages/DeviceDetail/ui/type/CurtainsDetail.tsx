import {
    ContentBox,
    Range,
    SegmentedButton,
    Typography
} from "alex-evo-sh-ui-kit";

import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { FieldHistory } from "../../../../entites/devices/models/history";
import { DeviceDetailProps } from "../../models/props";

import { useGetEnumField } from "../../../../entites/devices/hooks/getField.hook";
import { useGetNumberField } from "../../../../entites/devices/hooks/getField.hook";

import "./CurtainsDetail.scss";
import { splitEnum } from "@src/shared/lib/helpers/enumStrimg";
import { DetailDeviceTemplate } from "./Temlate.DetailPage";
import { CurtainsVisual } from "@src/shared/ui/CurtainsVisual/CurtainsVisual";
import { DeviceField } from "@src/widgets/DeviceCard/ui/fields";
import { useDebounce } from "@src/shared";

interface CurtainsDetailProps extends DeviceDetailProps {
    history?: FieldHistory[];
}

export const CurtainsDetail: React.FC<CurtainsDetailProps> = ({
    device,
    onEdit,
    history = []
}) => {
    const { t } = useTranslation();
    const {
        fieldValue: stateValue,
        field: stateField,
        updateFieldState: updateState
    } = useGetEnumField(device, "state");

    const {
        fieldValue: positionValue,
        field: positionField,
        updateFieldState: updatePosition
    } = useGetNumberField(device, "position");

    const debouncedPositionSend = useDebounce(updatePosition, 300)
    

    const {
        fieldValue: movingValue,
        field: movingField,
    } = useGetEnumField(device, "moving");

    const enumValues = useMemo(
        () => splitEnum(stateField?.enum_values ?? ""),
        [stateField?.enum_values]
    );

    const historyFields = useMemo(() => {
        return history.filter(item =>
            ["state", "position", "moving"].includes(item.name)
        );
    }, [history]);

    const otherFields = device.fields?.filter(field =>
        !["state", "position", "moving"].includes(field.name)
    ) ?? [];

    return (
        <DetailDeviceTemplate
            device={device}
            onEdit={onEdit}
            diagrams={historyFields}
            imageControl={
                <div className="curtains-detail__visual">
                    <CurtainsVisual position={positionValue} />

                    <Typography type="body">
                        {t("devices.curtainPosition")}
                    </Typography>

                    <Typography type="heading">
                        {positionValue ?? 0}%
                    </Typography>
                </div>
            }
            rightPanel={
                otherFields.length > 0 ? (
                    <ContentBox label={t("devices.other")}>
                        {otherFields.map(item => (
                                                    <DeviceField
                                                        deviceName={device.system_name}
                                                        field={item}
                                                        key={`${device.system_name}-field-${item.id}`}
                                                    />
                                                ))}
                    </ContentBox>
                ) : null
            }
        >
            <div className="curtains-detail__controls">
                <ContentBox label={t("devices.control")}>
                    <div className="curtains-detail__control">
                        <Typography type="body">
                            {t("devices.state")}
                        </Typography>

                        <SegmentedButton
                            items={enumValues}
                            value={stateValue ?? undefined}
                            onChange={(values: string[]) => {
                                if (values.length > 0) {
                                    updateState(values[0]);
                                }
                            }}
                            size="medium"
                            variant="primary"
                        />
                    </div>

                    {positionField && (
                        <div className="curtains-detail__control">
                            <div className="curtains-detail__control-header">
                                <Typography type="body">
                                    {t("deviceFields.position")}
                                </Typography>

                                <Typography type="body">
                                    {positionValue ?? 0}%
                                </Typography>
                            </div>

                            <Range
                                                        className="range-light"
                                                        strokeWidth="50px"
                                                        colorBg="var(--Surface-container-high-color)"
                                                        max={positionField.high != null ? Number(positionField.high) : 100}
                                                        min={positionField.low != null ? Number(positionField.low) : 0}
                                                        value={positionValue ?? undefined}
                                                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                                            debouncedPositionSend(Number(e.target.value))
                                                        }
                                                    />
                        </div>
                    )}

                    {movingField && (
                        <div className="curtains-detail__control">
                            <Typography type="body">
                                {t("deviceFields.moving")}
                            </Typography>

                            <Typography type="body">
                                {movingValue ?? "—"}
                            </Typography>
                        </div>
                    )}
                </ContentBox>
            </div>
        </DetailDeviceTemplate>
    );
};