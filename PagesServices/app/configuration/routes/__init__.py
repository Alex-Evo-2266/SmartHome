from app.configuration.routes.routes import Routes
from app.pkg import router_config
from app.internal.pages.routes import pages
from app.internal.dashboard.routes import dashboard
from app.internal.menu.routes import menu
from app.moduls import routers

__routes__ = Routes(routers=(
        router_config,
        pages.router,
        dashboard.router,
        menu.router,
        routers()
    ))

