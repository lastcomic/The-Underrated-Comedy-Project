import React from "react";
import { Link, useLocation } from "wouter";
import { useAdminLogout } from "@workspace/api-client-react";
import { 
  LayoutDashboard, 
  Inbox, 
  Search, 
  PenTool, 
  CheckSquare, 
  FileCheck, 
  Brain, 
  Settings,
  LogOut
} from "lucide-react";

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const logout = useAdminLogout();

  const handleLogout = async () => {
    await logout.mutateAsync();
    localStorage.removeItem('admin_token');
    window.location.href = "/";
  };

  const navItems = [
    { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { label: "Inbox", href: "/admin/inbox", icon: Inbox },
    { label: "Research Queue", href: "/admin/research", icon: Search },
    { label: "Drafts", href: "/admin/drafts", icon: PenTool },
    { label: "Awaiting Approval", href: "/admin/approval", icon: CheckSquare },
    { label: "Published", href: "/admin/published", icon: FileCheck },
    { label: "Memory", href: "/admin/memory", icon: Brain },
    { label: "Settings", href: "/admin/settings", icon: Settings },
  ];

  return (
    <div className="flex h-[100dvh] w-full bg-[#E8E0D0]/30 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-60 bg-background border-r flex flex-col">
        <div className="p-6 border-b">
          <h1 className="font-serif text-xl font-bold text-foreground">Underrated.</h1>
        </div>
        
        <nav className="flex-1 py-4 overflow-y-auto">
          <ul className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location === item.href;
              
              return (
                <li key={item.href}>
                  <Link 
                    href={item.href}
                    className={`flex items-center gap-3 px-6 py-3 text-sm font-sans transition-colors
                      ${isActive 
                        ? "border-l-4 border-primary text-primary bg-primary/5" 
                        : "border-l-4 border-transparent text-muted-foreground hover:bg-muted/30 hover:text-foreground"
                      }
                    `}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="p-4 border-t">
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 px-2 py-2 text-sm font-sans text-muted-foreground hover:text-foreground transition-colors w-full text-left"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
