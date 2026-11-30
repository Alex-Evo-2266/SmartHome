import { ColorProvider, SizeProvider } from "alex-evo-sh-ui-kit";
import { BrowserRouter } from 'react-router-dom';
import { RoutesComponent } from "./routs"
import '../shared/ui/index.scss'
import '../shared/lib/i18n'
import { I18nProvider } from "../shared/lib/i18n/I18nProvider"
import {AuthManager, AuthProvider} from 'alex-evo-sh-auth'
import { authConfig } from "./config";

const manager = new AuthManager(authConfig)


function App() {


  return (
    <>
      <BrowserRouter>
        <AuthProvider authManager={manager}>
          <I18nProvider>
            <ColorProvider>
              <SizeProvider>
                <RoutesComponent/>
              </SizeProvider>
            </ColorProvider>
          </I18nProvider>
        </AuthProvider>
      </BrowserRouter>
    </>
  )
}

export default App
