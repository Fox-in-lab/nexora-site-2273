import { Route, Switch } from "wouter";
import Index from "./pages/index";
import { Provider } from "./components/provider";
import { AgentFeedback } from "@runablehq/website-runtime";
import AdminDashboard from './pages/admin-dashboard';
import AdminQuote from './pages/admin-quote';
import AdminSettings from './pages/admin-settings';
import AdminPhotos from './pages/admin-photos';
import AdminAnalytics from './pages/admin-analytics';
import PublicProposal from './pages/public-proposal';
import EmailSignature from './pages/email-signature';

function App() {
  return (
    <Provider>
      <Switch>
        <Route path="/" component={Index} />
        <Route path="/assinatura" component={EmailSignature}/>
        <Route path="/backoffice" component={AdminDashboard}/>
        <Route path="/admin" component={AdminDashboard}/>
        <Route path="/backoffice/new" component={AdminQuote}/>
        <Route path="/backoffice/settings" component={AdminSettings}/>
        <Route path="/backoffice/fotografias" component={AdminPhotos}/>
        <Route path="/backoffice/analise" component={AdminAnalytics}/>
        <Route path="/backoffice/quotes/:id" component={AdminQuote}/>
        <Route path="/proposal/:token" component={PublicProposal}/>
        <Route><div className="bo-screen"><h1>Page not found</h1><a href="/">Return to Nexora</a></div></Route>
      </Switch>
      {/* Do not remove — off by default, activated by parent iframe via postMessage */}
      {import.meta.env.DEV && <AgentFeedback />}
    </Provider>
  );
}

export default App;
