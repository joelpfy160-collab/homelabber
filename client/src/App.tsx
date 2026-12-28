import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { usePageTracker } from "@/hooks/use-page-tracker";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Resources from "@/pages/resources";
import Guides from "@/pages/guides";
import GuidePage from "@/pages/guide";
import AdminLogin from "@/pages/admin-login";
import Admin from "@/pages/admin";
import AdminGuidesPage from "@/pages/admin-guides";
import { PageMetadata } from "@/components/page-metadata";

function Router() {
  usePageTracker();
  return (
    <Switch>
      <Route path="/"><Home /></Route>
      <Route path="/resources"><Resources /></Route>
      <Route path="/resources/:category"><Resources /></Route>
      <Route path="/awesome-homelab"><Redirect to="/resources" /></Route>
      <Route path="/guides"><Guides /></Route>
      <Route path="/guides/:slug"><GuidePage /></Route>
      <Route path="/zh"><Home lang="zh" /></Route>
      <Route path="/zh/guides"><Guides lang="zh" /></Route>
      <Route path="/zh/guides/:slug"><GuidePage lang="zh" /></Route>
      <Route path="/zh/resources"><Resources lang="zh" /></Route>
      <Route path="/zh/resources/:category"><Resources lang="zh" /></Route>
      <Route path="/admin/login" component={AdminLogin} />
      <Route path="/admin/guides" component={AdminGuidesPage} />
      <Route path="/admin" component={Admin} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <div className="min-h-screen flex flex-col">
            <Navbar />
            <PageMetadata />
            <Router />
            <Footer />
          </div>
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
