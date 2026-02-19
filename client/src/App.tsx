import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";

import Dashboard from "@/pages/Dashboard";
import EditJob from "@/pages/EditJob";
import Categories from "@/pages/Categories";
import Expenses from "@/pages/Expenses";
import Companies from "@/pages/Companies";
import CompanyDetail from "@/pages/CompanyDetail";
import QuotesList from "@/pages/QuotesList";
import Login from "@/pages/Login";
import NotFound from "@/pages/not-found";

function ProtectedRoute({ component: Component, ...rest }: any) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Redirect to="/login" replace />;
  }

  return <Component {...rest} />;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      
      {/* Protected Routes */}
      <Route path="/">
        {() => <ProtectedRoute component={Dashboard} />}
      </Route>
      
      <Route path="/jobs/:id">
        {() => <ProtectedRoute component={EditJob} />}
      </Route>

      <Route path="/quotes">
        {() => <ProtectedRoute component={QuotesList} />}
      </Route>

      <Route path="/categories">
        {() => <ProtectedRoute component={Categories} />}
      </Route>

      <Route path="/expenses">
        {() => <ProtectedRoute component={Expenses} />}
      </Route>

      <Route path="/companies/:name">
        {() => <ProtectedRoute component={CompanyDetail} />}
      </Route>

      <Route path="/companies">
        {() => <ProtectedRoute component={Companies} />}
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
