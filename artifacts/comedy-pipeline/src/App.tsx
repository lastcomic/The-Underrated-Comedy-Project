import React from "react";
import { Route, Switch, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAdminMe } from "@workspace/api-client-react";

import { Home } from "./pages/Home";
import { PublicArticle } from "./pages/PublicArticle";
import { Login } from "./pages/Login";
import { Dashboard } from "./pages/Dashboard";
import { Inbox } from "./pages/Inbox";
import { CandidateWorkspace } from "./pages/CandidateWorkspace";
import { Drafts } from "./pages/Drafts";
import { Memory } from "./pages/Memory";
import { AdminLayout } from "./layout/AdminLayout";

const queryClient = new QueryClient();

function AdminRoute({ component: Component }: { component: React.ComponentType<any> }) {
  const { data: user, isLoading } = useAdminMe();
  const [, setLocation] = useLocation();

  React.useEffect(() => {
    if (!isLoading && !user?.authenticated) {
      setLocation("/login");
    }
  }, [isLoading, user?.authenticated, setLocation]);

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center font-mono text-sm text-muted-foreground">Loading...</div>;
  }

  if (!user?.authenticated) {
    return null;
  }

  return (
    <AdminLayout>
      <Component />
    </AdminLayout>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/articles/:slug" component={PublicArticle} />
        <Route path="/login" component={Login} />
        
        <Route path="/admin">
          {() => <AdminRoute component={Dashboard} />}
        </Route>
        <Route path="/admin/inbox">
          {() => <AdminRoute component={Inbox} />}
        </Route>
        <Route path="/admin/candidates/:id">
          {() => <AdminRoute component={CandidateWorkspace} />}
        </Route>
        <Route path="/admin/drafts">
          {() => <AdminRoute component={Drafts} />}
        </Route>
        <Route path="/admin/memory">
          {() => <AdminRoute component={Memory} />}
        </Route>

        <Route>
          {() => (
            <div className="min-h-screen flex items-center justify-center font-serif text-2xl">
              404 - Not Found
            </div>
          )}
        </Route>
      </Switch>
    </QueryClientProvider>
  );
}
