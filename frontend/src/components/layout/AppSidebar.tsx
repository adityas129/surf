import { NavLink, useLocation } from "react-router-dom";
import { LayoutDashboard, Settings, Plus, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navItems = [
  { title: "Dashboard", path: "/", icon: LayoutDashboard },
  { title: "Configuration", path: "/configuration", icon: Settings },
];

export function AppSidebar() {
  const location = useLocation();

  return (
    <aside className="flex flex-col w-64 min-h-screen bg-sidebar border-r border-sidebar-border">
      {/* Logo */}
      <div className="p-6 border-b border-sidebar-border">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm">K</span>
          </div>
          <span className="text-xl font-semibold text-sidebar-foreground">Keel</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <div className="space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={cn(
                  "nav-item",
                  isActive ? "nav-item-active" : "nav-item-default"
                )}
              >
                <item.icon className="w-5 h-5" />
                <span>{item.title}</span>
              </NavLink>
            );
          })}
        </div>

        {/* New Test Button */}
        <div className="mt-8">
          <NavLink to="/new-test">
            <Button className="w-full justify-start gap-2" size="lg">
              <Plus className="w-5 h-5" />
              New Test
            </Button>
          </NavLink>
        </div>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-sidebar-border">
        <div className="flex items-center gap-1.5 text-sidebar-muted">
          <Building2 className="w-4 h-4" />
          <span className="text-sm font-medium">Accenture</span>
        </div>
      </div>
    </aside>
  );
}
