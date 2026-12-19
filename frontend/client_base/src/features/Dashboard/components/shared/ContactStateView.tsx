import { DeviceSerializeFieldSchema } from '@src/entites/devices';
import { Switch } from 'alex-evo-sh-ui-kit';
import { useTranslation } from 'react-i18next';


import { DeviceWidgetHeader } from './DeviceWidgetHeader';
import '../style.scss'

export interface ContactStateViewProps {
    icon: React.ReactNode;
    title: React.ReactNode;
    deviceName: string;
    open: boolean;
    field: DeviceSerializeFieldSchema | null;
    demo?: boolean;
    onChange: (value: boolean) => void;
}

/**
 * Презентационный компонент контактного датчика
 * (окно / дверь): индикация открытого/закрытого состояния.
 * Переключатель отображается только если поле
 * доступно для записи.
 */
export function ContactStateView({
    icon,
    title,
    deviceName,
    open,
    field,
    demo = false,
    onChange,
}: ContactStateViewProps) {
    const { t } = useTranslation();

    const writable = !demo && field !== null && !field.read_only;

    return (
        <div className="contact-state">
            <DeviceWidgetHeader
                icon={icon}
                title={title}
                statusText={deviceName}
                active={open}
                demo={demo}
                control={
                    writable ? (
                        <Switch
                            checked={open}
                            onChange={(
                                e: React.ChangeEvent<HTMLInputElement>
                            ) => onChange(e.target.checked)}
                        />
                    ) : undefined
                }
            />
            <div
                className={
                    `contact-state__badge${
                        open
                            ? " contact-state__badge_open"
                            : ""
                    }`
                }
            >
                <span className="contact-state__dot" />
                {open
                    ? t("deviceStates.open")
                    : t("deviceStates.closed")
                }
            </div>
        </div>
    );
}
