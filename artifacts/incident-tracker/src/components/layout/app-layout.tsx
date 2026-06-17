import { useState } from "react";
import { Link, useLocation, useSearchParams } from "wouter";
import {
  AlertCircle,
  LayoutDashboard,
  Settings,
  HelpCircle,
  Flame,
  User,
  CircleDashed,
  AlarmClock,
  CheckCircle2,
  PanelLeftClose,
  PanelLeftOpen,
  type LucideIcon,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

import { cn } from "@/lib/utils";
import { SAVED_VIEWS, getSavedView, type SavedViewKey } from "@/lib/views";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const STORAGE_KEY = "incident-sidebar-collapsed";

const VIEW_ICONS: Record<SavedViewKey, LucideIcon> = {
  critical: Flame,
  mine: User,
  unassigned: CircleDashed,
  stale: AlarmClock,
  "resolved-today": CheckCircle2,
};

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [searchParams] = useSearchParams();
  const activeViewKey = getSavedView(searchParams.get("view"))?.key;

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(STORAGE_KEY) === "true";
  });

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      window.localStorage.setItem(STORAGE_KEY, String(next));
      return next;
    });
  };

  const onDashboard = location === "/";

  return (
    <TooltipProvider delayDuration={0}>
      <div className="flex min-h-screen w-full bg-background font-sans selection:bg-white/20 text-foreground dark">
        {/* Dark Sidebar */}
        <aside
          className={cn(
            "bg-sidebar text-sidebar-foreground flex flex-col border-r border-border shrink-0 fixed top-0 bottom-0 left-0 z-20 transition-[width] duration-300 ease-in-out",
            collapsed ? "w-16" : "w-64",
          )}
        >
          {/* Header */}
          <div
            className={cn(
              "h-14 flex items-center border-b border-border",
              collapsed ? "justify-center px-0" : "justify-between px-6",
            )}
          >
            {!collapsed && (
              <div className="flex items-center gap-2 font-semibold text-lg tracking-tight overflow-hidden">
                <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
                <span className="truncate">Incidents</span>
              </div>
            )}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={toggleCollapsed}
                  className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                  aria-expanded={!collapsed}
                >
                  {collapsed ? (
                    <PanelLeftOpen className="w-4 h-4" />
                  ) : (
                    <PanelLeftClose className="w-4 h-4" />
                  )}
                </button>
              </TooltipTrigger>
              {collapsed && (
                <TooltipContent side="right">Expand sidebar</TooltipContent>
              )}
            </Tooltip>
          </div>

          <nav className="flex-1 overflow-y-auto overflow-x-hidden py-6 px-3 space-y-1">
            <NavItem
              href="/"
              icon={LayoutDashboard}
              label="Dashboard"
              active={onDashboard && !activeViewKey}
              collapsed={collapsed}
            />

            {collapsed ? (
              <div className="my-3 mx-2 border-t border-border" />
            ) : (
              <div className="pt-6 pb-2 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Saved Views
              </div>
            )}

            {SAVED_VIEWS.map((view) => (
              <NavItem
                key={view.key}
                href={`/?view=${view.key}`}
                icon={VIEW_ICONS[view.key]}
                iconClassName={view.tint}
                label={view.label}
                description={view.description}
                active={onDashboard && activeViewKey === view.key}
                collapsed={collapsed}
              />
            ))}
          </nav>

          <div className="p-3 border-t border-border space-y-1">
            <NavItem
              href="#"
              icon={Settings}
              label="Settings"
              collapsed={collapsed}
            />
            <NavItem
              href="#"
              icon={HelpCircle}
              label="Help & Docs"
              collapsed={collapsed}
            />
          </div>
        </aside>

        {/* Main Content */}
        <main
          className={cn(
            "flex-1 flex flex-col min-w-0 bg-background relative transition-[margin] duration-300 ease-in-out",
            collapsed ? "ml-16" : "ml-64",
          )}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={location + (activeViewKey ?? "")}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="flex-1 flex flex-col h-full"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </TooltipProvider>
  );
}

interface NavItemProps {
  href: string;
  icon: LucideIcon;
  label: string;
  description?: string;
  iconClassName?: string;
  active?: boolean;
  collapsed: boolean;
}

function NavItem({
  href,
  icon: Icon,
  label,
  description,
  iconClassName,
  active,
  collapsed,
}: NavItemProps) {
  const link = (
    <Link
      href={href}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-md text-sm transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
        collapsed ? "justify-center px-0 py-2.5" : "px-3 py-2",
        active
          ? "bg-accent text-accent-foreground font-medium"
          : "text-muted-foreground hover:text-foreground hover:bg-accent/50",
      )}
    >
      <Icon className={cn("w-4 h-4 shrink-0", iconClassName)} />
      {!collapsed && <span className="truncate">{label}</span>}
    </Link>
  );

  if (!collapsed) return link;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right" className="flex flex-col gap-0.5">
        <span className="font-medium">{label}</span>
        {description && (
          <span className="text-xs text-muted-foreground">{description}</span>
        )}
      </TooltipContent>
    </Tooltip>
  );
}
