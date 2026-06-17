import { Link, useLocation } from "wouter";
import { AlertCircle, LayoutDashboard, Settings, HelpCircle } from "lucide-react";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="flex min-h-screen w-full bg-background font-sans selection:bg-gray-200 text-foreground">
      {/* Dark Sidebar */}
      <aside className="w-64 bg-sidebar text-sidebar-foreground flex flex-col border-r border-sidebar-border shrink-0 fixed top-0 bottom-0 left-0">
        <div className="h-14 flex items-center px-6 border-b border-sidebar-border">
          <div className="flex items-center gap-2 font-semibold text-lg tracking-tight">
            <AlertCircle className="w-5 h-5 text-red-500" />
            <span>Incidents</span>
          </div>
        </div>
        
        <nav className="flex-1 overflow-y-auto py-6 px-3 space-y-1">
          <Link href="/" className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${location === "/" ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : "text-gray-400 hover:text-white hover:bg-white/5"}`}>
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </Link>
          <div className="pt-6 pb-2 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Views
          </div>
          <Link href="/?status=Open" className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
            <div className="w-2 h-2 rounded-full bg-red-500" />
            Open
          </Link>
          <Link href="/?owner=me" className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
            <div className="w-2 h-2 rounded-full bg-blue-400" />
            Assigned to me
          </Link>
        </nav>
        
        <div className="p-4 border-t border-sidebar-border space-y-1">
          <Link href="#" className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
            <Settings className="w-4 h-4" />
            Settings
          </Link>
          <Link href="#" className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
            <HelpCircle className="w-4 h-4" />
            Help & Docs
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col ml-64 min-w-0 bg-[#fafafa]">
        {children}
      </main>
    </div>
  );
}
