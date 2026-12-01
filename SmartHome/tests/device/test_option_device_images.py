import pytest

from app.core.services.device.helpers.get_option_device import (
    _get_module_media_subdir,
    _resolve_class_img,
    get_config_devices,
)
from app.core.state.get_store import get_container
from app.schemas.device.config import ConfigSchema


def make_class(module_path: str, class_img=None):
    return type(
        "FakeDevice",
        (),
        {
            "__module__": module_path,
            "device_config": ConfigSchema(class_img=class_img),
        },
    )


@pytest.fixture
def class_store():
    store = get_container().class_store
    original = dict(store._classes)
    yield store
    store._classes.clear()
    store._classes.update(original)


class TestModuleMediaSubdir:
    def test_standard_module_path(self):
        cls = make_class("app.moduls.moduls.yeelight_core_module.devices.Yeelight")
        assert _get_module_media_subdir(cls) == "yeelight_core_module"

    def test_non_module_path_returns_none(self):
        cls = make_class("somewhere.else.Custom")
        assert _get_module_media_subdir(cls) is None

    def test_missing_module_attr(self):
        cls = type("X", (), {"device_config": ConfigSchema()})
        cls.__module__ = None
        assert _get_module_media_subdir(cls) is None


class TestResolveClassImg:
    def test_wrong_declared_subdir_is_corrected(self):
        cls = make_class("app.moduls.moduls.yeelight_core_module.devices.Yeelight")
        assert _resolve_class_img(cls, "Yeelight/unnamed.jpg") == \
            "/media/modules/yeelight_core_module/unnamed.jpg"

    def test_matching_subdir_unchanged(self):
        cls = make_class("app.moduls.moduls.Virtual_devices.devices.Virtual")
        assert _resolve_class_img(cls, "Virtual_devices/imgVirtualDevice.png") == \
            "/media/modules/Virtual_devices/imgVirtualDevice.png"

    def test_filename_only(self):
        cls = make_class("app.moduls.moduls.mqtt_core_module.devices.MQTTDevice")
        assert _resolve_class_img(cls, "logo.png") == \
            "/media/modules/mqtt_core_module/logo.png"

    def test_fallback_for_non_module_class(self):
        cls = make_class("somewhere.else.Custom")
        assert _resolve_class_img(cls, "custom/img.png") == \
            "/media/modules/custom/img.png"


class TestGetConfigDevices:
    def test_urls_for_all_modules(self, class_store):
        class_store._classes["YeelightDevice"] = make_class(
            "app.moduls.moduls.yeelight_core_module.devices.Yeelight",
            "Yeelight/unnamed.jpg",
        )
        class_store._classes["Virtual"] = make_class(
            "app.moduls.moduls.Virtual_devices.devices.Virtual",
            "Virtual_devices/imgVirtualDevice.png",
        )
        class_store._classes["NoImg"] = make_class(
            "app.moduls.moduls.x_module.devices.Y",
        )
        options = {o.class_name: o for o in get_config_devices()}
        assert options["YeelightDevice"].class_img == \
            "/media/modules/yeelight_core_module/unnamed.jpg"
        assert options["Virtual"].class_img == \
            "/media/modules/Virtual_devices/imgVirtualDevice.png"
        assert options["NoImg"].class_img is None
