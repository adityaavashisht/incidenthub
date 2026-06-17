import { useEffect, useState } from "react";
import { useGetDashboardSummary, useListRecentActivity } from "@workspace/api-client-react";
import { CreateIncidentDialog } from "@/components/incidents/create-incident-dialog";
import { IncidentTable } from "@/components/incidents/incident-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatRelativeTime } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useSearchParams } from "wouter";
import { motion } from "framer-motion";
import { getSavedView } from "@/lib/views";

function AnimatedNumber({ value }: { value: number }) {
  const [displayValue, setDisplayValue] = useState(0);
  
  useEffect(() => {
    let start = 0;
    const duration = 800; // ms
    const increment = value / (duration / 16);
    
    const timer = setInterval(() => {
      start += increment;
      if (start >= value) {
        setDisplayValue(value);
        clearInterval(timer);
      } else {
        setDisplayValue(Math.floor(start));
      }
    }, 16);
    
    return () => clearInterval(timer);
  }, [value]);

  return <>{displayValue}</>;
}

export default function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary();
  const { data: activity, isLoading: isLoadingActivity } = useListRecentActivity({ limit: 8 });
  const [searchParams] = useSearchParams();
  const activeView = getSavedView(searchParams.get("view"));

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.05 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } }
  };

  return (
    <motion.div 
      className="flex-1 p-8 max-w-7xl w-full mx-auto space-y-8"
      variants={containerVariants}
      initial="hidden"
      animate="show"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-white">Dashboard</h1>
          <p className="text-muted-foreground mt-1 text-sm">System status and active incidents overview.</p>
        </div>
        <CreateIncidentDialog />
      </motion.div>

      {/* Summary Cards */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <SummaryCard 
          title="Open Incidents" 
          value={summary?.open} 
          loading={isLoadingSummary} 
          color="text-zinc-300"
        />
        <SummaryCard 
          title="In Progress" 
          value={summary?.inProgress} 
          loading={isLoadingSummary} 
          color="text-blue-400"
        />
        <SummaryCard 
          title="P1/P2 Active" 
          value={summary ? summary.p1 + summary.p2 : undefined} 
          loading={isLoadingSummary} 
          color="text-orange-500"
        />
        <SummaryCard 
          title="Resolved Today" 
          value={summary?.resolved} 
          loading={isLoadingSummary} 
          color="text-emerald-400"
        />
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Table Area */}
        <motion.div variants={itemVariants} className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold tracking-tight text-white">
              {activeView ? activeView.label : "Active Incidents"}
            </h2>
          </div>
          <IncidentTable />
        </motion.div>

        {/* Activity Feed Sidebar */}
        <motion.div variants={itemVariants} className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-white">Recent Activity</h2>
          <Card className="shadow-sm border-border bg-card">
            <CardContent className="p-0">
              {isLoadingActivity ? (
                <div className="p-4 space-y-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="flex gap-3">
                      <Skeleton className="w-2 h-2 mt-2 rounded-full" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/4" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : activity && activity.length > 0 ? (
                <div className="divide-y divide-border">
                  {activity.map((entry) => (
                    <Link
                      key={entry.id}
                      href={`/incidents/${entry.incidentId}`}
                      className="group block p-4 text-sm hover:bg-white/[0.02] transition-colors focus-visible:outline-none focus-visible:bg-white/[0.04]"
                      aria-label={`View incident ${entry.incidentTitle}`}
                    >
                      <div className="flex gap-3">
                        <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground mt-1.5 shrink-0" />
                        <div className="flex-1">
                          <p className="text-foreground leading-snug">
                            <span className="font-medium text-white">{entry.actor}</span>{" "}
                            <span className="text-muted-foreground">{entry.action}</span>{" "}
                            <span className="font-medium text-zinc-300 group-hover:text-white transition-colors">
                              {entry.incidentTitle}
                            </span>
                          </p>
                          <p className="text-xs text-muted-foreground mt-1.5 font-mono opacity-80">
                            {formatRelativeTime(entry.createdAt)}
                          </p>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-sm text-muted-foreground">
                  No recent activity.
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}

function SummaryCard({ title, value, loading, color }: { title: string, value?: number, loading: boolean, color?: string }) {
  return (
    <Card className="shadow-sm border-border bg-card overflow-hidden relative group">
      <CardHeader className="p-4 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        {loading ? (
          <Skeleton className="h-8 w-16" />
        ) : (
          <div className={`text-3xl font-semibold tracking-tight ${color || "text-foreground"}`}>
            {value !== undefined ? <AnimatedNumber value={value} /> : 0}
          </div>
        )}
      </CardContent>
      <div className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
    </Card>
  );
}
