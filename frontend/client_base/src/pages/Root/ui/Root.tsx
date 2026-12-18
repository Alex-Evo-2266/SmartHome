import { Menu } from "@src/shared"
import { getBarButtons, Navigation, useMenuButtons } from "@src/widgets/Navigation"
import { ScreenSize, useScreenSize } from "alex-evo-sh-ui-kit"
import { Outlet } from "react-router-dom"

import './Root.scss'

export const RootPage = () => {

    const {screen} = useScreenSize()
	const {mainBtn, otherBtn} = useMenuButtons()

	const getStyleClass = (screen: ScreenSize) => {
		if(screen === ScreenSize.BIG_SCREEN)
			return "big"
		if(screen === ScreenSize.MOBILE)
			return "mobile"
		if(screen === ScreenSize.STANDART)
			return ""
	}

    return(
			<div className="root-page">
				<Menu/>
				<Navigation mainBtn={mainBtn} otherBtn={otherBtn} barBtn={getBarButtons()}/>
				<div className={`root-container ${getStyleClass(screen)}`}>
					<Outlet/>
				</div>
			</div>	
    )
}