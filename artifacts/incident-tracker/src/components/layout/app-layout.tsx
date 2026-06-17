import { Link, useLocation } from "wouter";
import { AlertCircle, LayoutDashboard, Settings, HelpCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="flex min-h-screen w-full bg-background font-sans selection:bg-white/20 text-foreground dark">
      {/* Dark Sidebar */}
      <aside className="w-64 bg-sidebar text-sidebar-foreground flex flex-col border-r border-border shrink-0 fixed top-0 bottom-0 left-0">
        <div className="h-14 flex items-center px-6 border-b border-border">
          <div className="flex items-center gap-2 font-semibold text-lg tracking-tight">
            <AlertCircle className="w-5 h-5 text-red-500" />
            <span>Incidents</span>
          </div>
        </div>
        
        <nav className="flex-1 overflow-y-auto py-6 px-3 space-y-1">
          <Link href="/" className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring ${location === "/" ? "bg-accent text-accent-foreground font-medium" : "text-muted-foreground hover:text-foreground hover:bg-accent/50"}`}>
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </Link>
          <div className="pt-6 pb-2 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Views
          </div>
          <Link href="/?status=Open" className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
            <div className="w-2 h-2 rounded-full bg-red-500" />
            Open
          </Link>
          <Link href="/?owner=me" className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
            <div className="w-2 h-2 rounded-full bg-blue-400" />
            Assigned to me
          </Link>
        </nav>
        
        <div className="p-4 border-t border-border space-y-1">
          <Link href="#" className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
            <Settings className="w-4 h-4" />
            Settings
          </Link>
          <Link href="#" className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
            <HelpCircle className="w-4 h-4" />
            Help & Docs
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col ml-64 min-w-0 bg-background relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={location}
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
  );
}
