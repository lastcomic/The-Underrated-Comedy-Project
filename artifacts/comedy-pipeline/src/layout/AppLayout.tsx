import { Link, useLocation } from "wouter";
import { LayoutDashboard, FileText, Share2, GitCommit, Plus, Loader2 } from "lucide-react";
import { useListProjects } from "@workspace/api-client-react";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { data: projects, isLoading } = useListProjects();

  const navItems = [
    { label: "Dashboard", href: "/", icon: LayoutDashboard }
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 border-r border-sidebar-border bg-sidebar flex flex-col">
        <div className="p-6">
          <Link href="/" className="flex items-center gap-2 text-foreground font-serif font-semibold text-xl tracking-tight">
            Underrated.
          </Link>
          <div className="text-[10px] text-muted-foreground uppercase tracking-widest mt-1 font-mono">
            Editorial Pipeline
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto px-4 py-2 flex flex-col gap-6">
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active = location === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2 text-sm rounded-md transition-colors ${
                    active 
                      ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" 
                      : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div>
            <div className="px-3 text-xs font-mono tracking-wider text-muted-foreground uppercase mb-2">
              Recent Projects
            </div>
            {isLoading ? (
              <div className="px-3 flex items-center justify-center py-4">
                <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
              </div>
            ) : projects && projects.length > 0 ? (
              <nav className="flex flex-col gap-1">
                {projects.slice(0, 8).map((project) => {
                  const active = location.startsWith(`/projects/${project.id}`);
                  return (
                    <Link
                      key={project.id}
                      href={`/projects/${project.id}`}
                      className={`block px-3 py-2 text-sm rounded-md truncate transition-colors ${
                        active 
                          ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" 
                          : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                      }`}
                    >
                      {project.title || "Untitled Special"}
                    </Link>
                  );
                })}
              </nav>
            ) : (
              <div className="px-3 text-xs text-muted-foreground py-2 italic">
                No projects yet
              </div>
            )}
          </div>
        </div>
        
        <div className="p-4 border-t border-sidebar-border">
          <div className="text-xs text-muted-foreground font-mono flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500"></div>
            System Operational
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
