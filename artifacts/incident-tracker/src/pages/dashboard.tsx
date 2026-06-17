import { useGetDashboardSummary, useListRecentActivity } from "@workspace/api-client-react";
import { CreateIncidentDialog } from "@/components/incidents/create-incident-dialog";
import { IncidentTable } from "@/components/incidents/incident-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatRelativeTime } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";

export default function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary();
  const { data: activity, isLoading: isLoadingActivity } = useListRecentActivity({ limit: 8 });

  return (
    <div className="flex-1 p-8 max-w-7xl w-full mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-gray-500 mt-1 text-sm">System status and active incidents overview.</p>
        </div>
        <CreateIncidentDialog />
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <SummaryCard 
          title="Open Incidents" 
          value={summary?.open} 
          loading={isLoadingSummary} 
          color="text-red-600"
        />
        <SummaryCard 
          title="In Progress" 
          value={summary?.inProgress} 
          loading={isLoadingSummary} 
          color="text-blue-600"
        />
        <SummaryCard 
          title="P1/P2 Active" 
          value={summary ? summary.p1 + summary.p2 : undefined} 
          loading={isLoadingSummary} 
          color="text-orange-600"
        />
        <SummaryCard 
          title="Resolved Today" 
          value={summary?.resolved} 
          loading={isLoadingSummary} 
          color="text-emerald-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Table Area */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold tracking-tight">Active Incidents</h2>
          </div>
          <IncidentTable />
        </div>

        {/* Activity Feed Sidebar */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">Recent Activity</h2>
          <Card className="shadow-sm border-gray-200">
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
                <div className="divide-y divide-gray-100">
                  {activity.map((entry) => (
                    <div key={entry.id} className="p-4 text-sm hover:bg-gray-50/50 transition-colors">
                      <div className="flex gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-gray-300 mt-1.5 shrink-0" />
                        <div className="flex-1">
                          <p className="text-gray-900 leading-snug">
                            <span className="font-medium">{entry.actor}</span>{" "}
                            <span className="text-gray-600">{entry.action}</span>{" "}
                            <Link href={`/incidents/${entry.incidentId}`} className="font-mono text-xs text-gray-500 hover:text-gray-900 transition-colors ml-1">
                              {entry.incidentCode}
                            </Link>
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {formatRelativeTime(entry.createdAt)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-sm text-gray-500">
                  No recent activity.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ title, value, loading, color }: { title: string, value?: number, loading: boolean, color?: string }) {
  return (
    <Card className="shadow-sm border-gray-200 overflow-hidden relative group">
      <CardHeader className="p-4 pb-2">
        <CardTitle className="text-sm font-medium text-gray-500">{title}</CardTitle>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        {loading ? (
          <Skeleton className="h-8 w-16" />
        ) : (
          <div className={`text-3xl font-semibold tracking-tight ${color || "text-gray-900"}`}>
            {value ?? 0}
          </div>
        )}
      </CardContent>
      <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-transparent via-gray-100 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
    </Card>
  );
}
