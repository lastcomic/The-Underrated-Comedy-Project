import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';

import { AppLayout } from '@/layout/AppLayout';
import Dashboard from '@/pages/Dashboard';
import PipelineView from '@/pages/PipelineView';
import ArticleEditor from '@/pages/ArticleEditor';
import SocialContent from '@/pages/SocialContent';
import PublicArticle from '@/pages/PublicArticle';

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/articles/:slug" component={PublicArticle} />
      
      <Route path="/">
        <AppLayout>
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/projects/:id" component={PipelineView} />
            <Route path="/projects/:id/article" component={ArticleEditor} />
            <Route path="/projects/:id/social" component={SocialContent} />
            <Route component={NotFound} />
          </Switch>
        </AppLayout>
      </Route>
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
