import i18n from "@src/shared/lib/i18n";
import { DataStore, EventBus, LayoutRegistry, ModalManager, WidgetRegistry } from "alex-evo-web-constructor";

import { WidgetStore } from "./widgetsStore";
import { CardLayout } from "../components/layouts/CardLayout";
import { CenteredLayout } from "../components/layouts/CenteredLayout";
import { DashboardLayout } from "../components/layouts/DashboardLayout";
import { FlexLayout } from "../components/layouts/FlexLayout";
import { GridLayout } from "../components/layouts/GridLayout";
import { MasonryLayout } from "../components/layouts/MasonryLayout";
import { SideBySideLayout } from "../components/layouts/SideBySideLayout";
import { StackLayout } from "../components/layouts/StackLayout";
import { WaterfallLayout } from "../components/layouts/WaterfallLayout";
import { CardWidgetData } from "../components/widgets/CardWidget";
import { ClimateCompactWidgetData } from "../components/widgets/ClimateCompactWidget";
import { ClimateControlWidgetData } from "../components/widgets/ClimateControlWidget";
import { CurtainsCompactWidgetData } from "../components/widgets/CurtainsCompactWidget";
import { CurtainsControlWidgetData } from "../components/widgets/CurtainsControlWidget";
import { DoorStateWidgetData } from "../components/widgets/DoorStateWidget";
import { LightColorWidgetData } from "../components/widgets/LightColorWidget";
import { LightCompactWidgetData } from "../components/widgets/LightCompactWidget";
import { LightControlWidgetData } from "../components/widgets/LightControlWidget";
import { LightExtendedWidgetData } from "../components/widgets/LightExtendedWidget";
import { MetricRoomWidgetData } from "../components/widgets/MetricRoomWidget";
import { MetricWidgetData } from "../components/widgets/MetricWidget";
import { MotionWidgetData } from "../components/widgets/MotionWidget";
import { ProgressWidget } from "../components/widgets/ProgressWidget";
import { RoomClimateCompactWidgetData } from "../components/widgets/RoomClimateCompactWidget";
import { RoomClimateControlWidgetData } from "../components/widgets/RoomClimateControlWidget";
import { RoomCurtainsCompactWidgetData } from "../components/widgets/RoomCurtainsCompactWidget";
import { RoomCurtainsControlWidgetData } from "../components/widgets/RoomCurtainsControlWidget";
import { RoomInfoWidgetData } from "../components/widgets/RoomInfoWidget";
import { RoomLightCompactWidgetData } from "../components/widgets/RoomLightCompactWidget";
import { RoomLightExtendedWidgetData } from "../components/widgets/RoomLightExtendedWidget";
import { RoomLightListWidgetData } from "../components/widgets/RoomLightListWidget";
import { RoomSensorsCompactWidgetData } from "../components/widgets/RoomSensorsCompactWidget";
import { RoomSensorsWidgetData } from "../components/widgets/RoomSensorsWidget";
import { StatusWidget } from "../components/widgets/StatusWidget";
import { SwitchCompactWidgetData } from "../components/widgets/SwitchCompactWidget";
import { SwitchControlWidgetData } from "../components/widgets/SwitchControlWidget";
import { WindowStateWidgetData } from "../components/widgets/WindowStateWidget";


function widgetRegistry(widgetsStore: WidgetStore){

    widgetsStore.register(MetricWidgetData)
    widgetsStore.register(MetricRoomWidgetData)
    widgetsStore.register(CardWidgetData)
    widgetsStore.register(LightCompactWidgetData)
    widgetsStore.register(LightControlWidgetData)
    widgetsStore.register(LightColorWidgetData)
    widgetsStore.register(LightExtendedWidgetData)
    widgetsStore.register(SwitchCompactWidgetData)
    widgetsStore.register(SwitchControlWidgetData)
    widgetsStore.register(ClimateCompactWidgetData)
    widgetsStore.register(ClimateControlWidgetData)
    widgetsStore.register(WindowStateWidgetData)
    widgetsStore.register(DoorStateWidgetData)
    widgetsStore.register(MotionWidgetData)
    widgetsStore.register(CurtainsCompactWidgetData)
    widgetsStore.register(CurtainsControlWidgetData)
    widgetsStore.register(RoomLightCompactWidgetData)
    widgetsStore.register(RoomLightListWidgetData)
    widgetsStore.register(RoomLightExtendedWidgetData)
    widgetsStore.register(RoomClimateCompactWidgetData)
    widgetsStore.register(RoomClimateControlWidgetData)
    widgetsStore.register(RoomCurtainsCompactWidgetData)
    widgetsStore.register(RoomCurtainsControlWidgetData)
    widgetsStore.register(RoomSensorsWidgetData)
    widgetsStore.register(RoomSensorsCompactWidgetData)
    widgetsStore.register(RoomInfoWidgetData)
    widgetsStore.register({ 
        id: "progress", 
        component: ProgressWidget,
        name: i18n.t("dashboards.widgets.progress"),
    })
    widgetsStore.register({ 
        id: "status", 
        component: StatusWidget,
        name: i18n.t("dashboards.widgets.status"),
    })
    

    const registry = new WidgetRegistry();

    console.log(widgetsStore.all(), "p0")

    widgetsStore.all_widget_definition().forEach(item=>registry.register(item))

    return registry
}


function layoutRegistry(){
    const layouts = new LayoutRegistry();

    layouts.register({ type: "flex", component: FlexLayout });
    layouts.register({ type: "grid", component: GridLayout });
    layouts.register({ type: "masonry", component: MasonryLayout });
    layouts.register({ type: "dashboard", component: DashboardLayout });
    layouts.register({ type: "card", component: CardLayout });
    layouts.register({ type: "stack", component: StackLayout });
    layouts.register({ type: "side-by-side", component: SideBySideLayout });
    layouts.register({ type: "waterfall", component: WaterfallLayout });
    layouts.register({ type: "base", component: WaterfallLayout });
    layouts.register({ type: "centered", component: CenteredLayout });

    return layouts
}

export interface IcreateRuntime{
    registry: WidgetRegistry,
    store: DataStore,
    events: EventBus,
    modals: ModalManager,
    layouts: LayoutRegistry,
    widgetsStore: WidgetStore
}

export function createRuntime(widgetsStore: WidgetStore):IcreateRuntime {

    const registry = widgetRegistry(widgetsStore)

    const layouts = layoutRegistry()

    const store = new DataStore();
    const events = new EventBus();
    const modals = new ModalManager();

    return {
        registry,
        store,
        events,
        modals,
        layouts,
        widgetsStore
    };
}