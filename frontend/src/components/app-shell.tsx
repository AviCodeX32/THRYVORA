import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  LayoutDashboard,
  Sparkles,
  ShieldCheck,
  SlidersHorizontal,
  ArrowLeftRight,
  LockKeyhole,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Bell,
  Sun,
  Moon,
  ChevronDown,
  Menu,
  X,
  ArrowUpRight,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDemo } from "./demo-provider";
import { Brand } from "./brand";
import { guardPayApi } from "@/lib/api-service";
const navigation = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/assistant", label: "AI Assistant", icon: Sparkles },
  { to: "/approvals", label: "Payment Approvals", icon: ShieldCheck },
  { to: "/permissions", label: "Spending Permissions", icon: SlidersHorizontal },
  { to: "/transactions", label: "Transaction History", icon: ArrowLeftRight },
  { to: "/security", label: "Security & Web3", icon: LockKeyhole },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;
export function AppShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [profile, setProfile] = useState(false);
  const [backendStatus, setBackendStatus] = useState<"checking" | "online" | "offline">("checking");
  const { theme, toggleTheme, proposals, name, user, logout } = useDemo();
  const initials = (user?.name || name || "TH")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "TH";
  const pending = proposals.filter((p) => p.status === "Pending").length;
  const current = navigation.find((n) => n.to === path);
  useEffect(() => {
    let active = true;
    guardPayApi
      .getHealth()
      .then(() => {
        if (active) setBackendStatus("online");
      })
      .catch(() => {
        if (active) setBackendStatus("offline");
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <div className="app-shell">
      {mobile && (
        <div className="fixed inset-0 z-30 bg-background/90" onClick={() => setMobile(false)} />
      )}
      <aside className={`sidebar ${collapsed ? "collapsed" : ""} ${mobile ? "mobile-open" : ""}`}>
        <Link to="/" className="mb-10 flex justify-center">
          <Brand />
        </Link>
        <div className="eyebrow sidebar-extra px-4 mb-3">Workspace</div>
        <nav>
          {navigation.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              title={n.label}
              onClick={() => setMobile(false)}
              className={`nav-item ${path === n.to ? "active" : ""}`}
            >
              <n.icon size={18} />
              <span className="nav-label flex-1">{n.label}</span>
              {n.to === "/approvals" && pending > 0 && (
                <span className="nav-label status pending">{pending}</span>
              )}
            </Link>
          ))}
        </nav>
        <div className="mt-auto">
          <div className="sidebar-extra mx-2 mb-6 p-4 rounded-lg border border-primary/20 bg-primary/5">
            <div className="flex items-center gap-2 text-primary text-xs font-semibold">
              <ShieldCheck size={16} /> You stay in control
            </div>
            <p className="subtext mt-2">Every payment begins with your permission.</p>
            <Link to="/permissions" className="text-xs text-primary flex items-center gap-1 mt-3">
              Review permissions <ArrowUpRight size={13} />
            </Link>
          </div>
          <div className="sidebar-extra px-4 pb-5 border-b border-border flex gap-2 items-center">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            <span className="subtext">Demo workspace</span>
          </div>
          <Button
            variant="ghost"
            className="mt-4 w-full justify-start text-muted-foreground"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => {
              if (mobile) setMobile(false);
              else setCollapsed(!collapsed);
            }}
          >
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            <span className="nav-label">Collapse sidebar</span>
          </Button>
        </div>
      </aside>
      <div className={`main-shell ${collapsed ? "collapsed" : ""}`}>
        <header className="topbar">
          <div className="flex items-center gap-3">
            <Button
              className="mobile-trigger"
              variant="ghost"
              size="icon"
              aria-label="Open navigation"
              onClick={() => setMobile(true)}
            >
              <Menu />
            </Button>
            <span className="font-semibold text-sm">{current?.label ?? "THRYVORA"}</span>
            <span className="hidden sm:inline text-muted-foreground text-xs">/</span>
            <span className="hidden sm:inline text-muted-foreground text-xs">Overview</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <Link
              to="/security"
              className="hidden sm:flex status text-primary border border-primary/20 bg-primary/5"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  backendStatus === "online"
                    ? "bg-emerald-400"
                    : backendStatus === "offline"
                      ? "bg-red-400"
                      : "bg-primary"
                }`}
              />
              {backendStatus === "online"
                ? "GuardPay API Live"
                : backendStatus === "offline"
                  ? "Backend Offline"
                  : "Checking API..."}
            </Link>
            <Button
              variant="ghost"
              size="icon"
              title="Toggle theme"
              aria-label="Toggle theme"
              onClick={toggleTheme}
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </Button>
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Notifications"
                onClick={() => setNotifications(!notifications)}
              >
                <Bell size={18} />
                <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-primary" />
              </Button>
              {notifications && (
                <div className="panel absolute right-0 top-12 z-50 w-72 p-5">
                  <h3 className="section-title">Notifications</h3>
                  <p className="subtext mt-3">{pending} payment proposals need your approval.</p>
                  <Button asChild variant="link" className="px-0">
                    <Link to="/approvals" onClick={() => setNotifications(false)}>
                      Review proposals <ArrowUpRight />
                    </Link>
                  </Button>
                  <p className="subtext border-t border-border pt-3">
                    Your demo spending permissions are up to date.
                  </p>
                </div>
              )}
            </div>
            <div className="relative">
              <Button
                variant="ghost"
                className="px-1 sm:pl-4 sm:border-l border-border rounded-none h-10"
                onClick={() => setProfile(!profile)}
                aria-label="Open profile menu"
              >
                <span className="icon-box teal text-xs font-bold h-8 w-8">{initials}</span>
                <span className="hidden md:block text-left">
                  <span className="block text-xs">{user?.name || name}</span>
                  <span className="block text-[10px] text-muted-foreground font-normal mt-0.5">
                    {user?.isDemo ? "Demo account" : user ? user.email : "Guest"}
                  </span>
                </span>
                <ChevronDown size={13} />
              </Button>
              {profile && (
                <div className="panel absolute right-0 top-12 z-50 p-2 w-48">
                  <Button asChild variant="ghost" className="w-full justify-start">
                    <Link to="/settings" onClick={() => setProfile(false)}>
                      <Settings /> Profile settings
                    </Link>
                  </Button>
                  <Button asChild variant="ghost" className="w-full justify-start">
                    <Link
                      to="/login"
                      onClick={() => {
                        setProfile(false);
                        logout();
                      }}
                    >
                      <LogOut /> Sign out
                    </Link>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="page-content">{children}</main>
        <footer className="flex flex-wrap justify-between gap-2 px-6 sm:px-9 pb-6 text-[10px] text-muted-foreground">
          <span>© 2026 THRYVORA. Delegate. Approve. Pay.</span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck size={12} /> Frontend prototype · No real payments
          </span>
        </footer>
      </div>
    </div>
  );
}
