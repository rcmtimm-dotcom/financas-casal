import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import DashboardLayout from "./components/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import Expenses from "./pages/Expenses";
import Categories from "./pages/Categories";
import Insights from "./pages/Insights";
import Chat from "./pages/Chat";
import WhatsAppPage from "./pages/WhatsApp";
import Settings from "./pages/Settings";
import Login from "./pages/Login";
import Notifications from "./pages/Notifications";
import TelegramPage from "./pages/Telegram";
import Reports from "./pages/Reports";
import Statistics from "./pages/Statistics";
import MonthlyView from "./pages/MonthlyView";
import MonthlySummary from "./pages/MonthlySummary";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path="/login" component={Login} />
      <Route path={"/dashboard"} nest>
        {() => (
          <DashboardLayout>
            <Dashboard />
          </DashboardLayout>
        )}
      </Route>
      <Route path={"/gastos"} nest>
        {() => (
          <DashboardLayout>
            <Expenses />
          </DashboardLayout>
        )}
      </Route>
      <Route path={"/categorias"} nest>
        {() => (
          <DashboardLayout>
            <Categories />
          </DashboardLayout>
        )}
      </Route>
      <Route path={"/insights"} nest>
        {() => (
          <DashboardLayout>
            <Insights />
          </DashboardLayout>
        )}
      </Route>
      <Route path={"/chat"} nest>
        {() => (
          <DashboardLayout>
            <Chat />
          </DashboardLayout>
        )}
      </Route>
      <Route path={"/whatsapp"} nest>
        {() => (
          <DashboardLayout>
            <WhatsAppPage />
          </DashboardLayout>
        )}
      </Route>
      <Route path={"/configuracoes"} nest>
        {() => (
          <DashboardLayout>
            <Settings />
          </DashboardLayout>
        )}
      </Route>
      <Route path={"/notificacoes"} nest>
        {() => (
          <DashboardLayout>
            <Notifications />
          </DashboardLayout>
        )}
      </Route>
      <Route path="/telegram" nest>
        {() => (
          <DashboardLayout>
            <TelegramPage />
          </DashboardLayout>
        )}
      </Route>
      <Route path="/relatorios" nest>
        {() => (
          <DashboardLayout>
            <Reports />
          </DashboardLayout>
        )}
      </Route>
      <Route path="/estatisticas" nest>
        {() => (
          <DashboardLayout>
            <Statistics />
          </DashboardLayout>
        )}
      </Route>
      <Route path="/visualizacao-mensal" nest>
        {() => (
          <DashboardLayout>
            <MonthlyView />
          </DashboardLayout>
        )}
      </Route>
      <Route path="/resumo-mensal" nest>
        {() => (
          <DashboardLayout>
            <MonthlySummary />
          </DashboardLayout>
        )}
      </Route>
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
