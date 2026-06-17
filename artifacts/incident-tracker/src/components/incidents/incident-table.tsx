import { useMemo, useState } from "react";
import { useLocation, useSearchParams } from "wouter";
import {
  useListIncidents,
  Incident,
  IncidentStatus,
  IncidentSeverity,
} from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SeverityBadge } from "@/components/ui/severity-badge";
import { StatusPill } from "@/components/ui/status-pill";
import { formatRelativeTime } from "@/lib/format";
import { Search, Server, Clock, Bookmark, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { getSavedView } from "@/lib/views";
import { motion, AnimatePresence } from "framer-motion";

type SortKey = "title" | "severity" | "status" | "raisedAt";
type SortDir = "asc" | "desc";

const SEVERITY_ORDER: Record<string, number> = { P1: 0, P2: 1, P3: 2, P4: 3 };
const STATUS_ORDER: Record<string, number> = {
  Open: 0,
  "In Progress": 1,
  Resolved: 2,
  Closed: 3,
};

const SEVERITY_ACCENT: Record<string, string> = {
  P1: "bg-red-500",
  P2: "bg-orange-500",
  P3: "bg-yellow-500",
  P4: "bg-blue-500",
};

const SORT_OPTIONS: { value: string; label: string; key: SortKey; dir: SortDir }[] = [
  { value: "raisedAt-desc", label: "Newest first", key: "raisedAt", dir: "desc" },
  { value: "raisedAt-asc", label: "Oldest first", key: "raisedAt", dir: "asc" },
  { value: "severity-asc", label: "Severity (high to low)", key: "severity", dir: "asc" },
  { value: "status-asc", label: "Status", key: "status", dir: "asc" },
  { value: "title-asc", label: "Title (A–Z)", key: "title", dir: "asc" },
];

function getInitials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function IncidentTable() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [ownerFilter, setOwnerFilter] = useState<string>("all");
  const [systemFilter, setSystemFilter] = useState<string>("all");
  const [sortValue, setSortValue] = useState<string>("raisedAt-desc");

  const { key: sortKey, dir: sortDir } =
    SORT_OPTIONS.find((o) => o.value === sortValue) ?? SORT_OPTIONS[0];

  const [searchParams] = useSearchParams();
  const activeView = getSavedView(searchParams.get("view"));

  // Unfiltered fetch used to populate the owner / system dropdown options
  const { data: allIncidents } = useListIncidents({});

  // Filtered fetch driven by the backend query params
  const { data: incidents, isLoading } = useListIncidents({
    search: search || undefined,
    status: statusFilter !== "all" ? (statusFilter as IncidentStatus) : undefined,
    severity: severityFilter !== "all" ? (severityFilter as IncidentSeverity) : undefined,
    owner: ownerFilter !== "all" ? ownerFilter : undefined,
    affectedSystem: systemFilter !== "all" ? systemFilter : undefined,
  });

  const [, navigate] = useLocation();

  const owners = useMemo(() => {
    const set = new Set((allIncidents ?? []).map((i: Incident) => i.owner));
    return Array.from(set).sort();
  }, [allIncidents]);

  const systems = useMemo(() => {
    const set = new Set((allIncidents ?? []).map((i: Incident) => i.affectedSystem));
    return Array.from(set).sort();
  }, [allIncidents]);

  const sorted = useMemo(() => {
    const now = Date.now();
    const rows = (incidents ?? []).filter((i) =>
      activeView ? activeView.predicate(i, now) : true,
    );
    rows.sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case "severity":
          cmp = (SEVERITY_ORDER[a.severity] ?? 99) - (SEVERITY_ORDER[b.severity] ?? 99);
          break;
        case "status":
          cmp = (STATUS_ORDER[a.status] ?? 99) - (STATUS_ORDER[b.status] ?? 99);
          break;
        case "raisedAt":
          cmp = new Date(a.raisedAt).getTime() - new Date(b.raisedAt).getTime();
          break;
        default:
          cmp = String(a[sortKey]).localeCompare(String(b[sortKey]));
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return rows;
  }, [incidents, sortKey, sortDir, activeView]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="border border-border rounded-lg bg-card/50 p-3 flex gap-3">
          <Skeleton className="h-9 w-64 bg-accent" />
          <Skeleton className="h-9 w-36 bg-accent" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-36 w-full bg-accent rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Active saved view chip */}
      <AnimatePresence>
        {activeView && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-2 overflow-hidden"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-accent/40 pl-3 pr-1.5 py-1 text-sm">
              <Bookmark className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="font-medium text-foreground">{activeView.label}</span>
              <span className="text-xs text-muted-foreground hidden sm:inline">{activeView.description}</span>
              <button
                onClick={() => navigate("/")}
                className="ml-1 flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground hover:bg-white/10 hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                aria-label="Clear saved view"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filters Bar */}
      <div className="border border-border rounded-lg bg-card/50 p-3 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search incidents..."
            className="pl-9 h-9 bg-background border-border"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search incidents"
          />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full h-9 bg-background border-border" aria-label="Filter by status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {Object.values(IncidentStatus).map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={severityFilter} onValueChange={setSeverityFilter}>
            <SelectTrigger className="w-full h-9 bg-background border-border" aria-label="Filter by severity">
              <SelectValue placeholder="Severity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Severities</SelectItem>
              {Object.values(IncidentSeverity).map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={ownerFilter} onValueChange={setOwnerFilter}>
            <SelectTrigger className="w-full h-9 bg-background border-border" aria-label="Filter by owner">
              <SelectValue placeholder="Owner" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Owners</SelectItem>
              {owners.map((o) => (
                <SelectItem key={o} value={o}>{o}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={systemFilter} onValueChange={setSystemFilter}>
            <SelectTrigger className="w-full h-9 bg-background border-border" aria-label="Filter by system">
              <SelectValue placeholder="System" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Systems</SelectItem>
              {systems.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sortValue} onValueChange={setSortValue}>
            <SelectTrigger className="w-full h-9 bg-background border-border" aria-label="Sort incidents">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Card grid */}
      {sorted.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <AnimatePresence initial={false}>
            {sorted.map((incident: Incident, index) => (
              <motion.div
                key={incident.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ delay: Math.min(index * 0.04, 0.4), duration: 0.2 }}
                role="button"
                tabIndex={0}
                aria-label={`Incident ${incident.title}`}
                onClick={() => navigate(`/incidents/${incident.id}`)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    navigate(`/incidents/${incident.id}`);
                  }
                }}
                className="group relative cursor-pointer overflow-hidden rounded-lg border border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-700 hover:bg-white/[0.02] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {/* Severity accent strip (JIRA priority feel) */}
                <span
                  aria-hidden
                  className={cn(
                    "absolute left-0 top-0 h-full w-1",
                    SEVERITY_ACCENT[incident.severity] ?? "bg-zinc-600",
                  )}
                />
                <div className="p-4 pl-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
                      <Server className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{incident.affectedSystem}</span>
                    </span>
                    <SeverityBadge severity={incident.severity} />
                  </div>

                  <h3 className="text-sm font-medium leading-snug text-foreground line-clamp-2 group-hover:text-white transition-colors">
                    {incident.title}
                  </h3>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <StatusPill status={incident.status} />
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground font-mono opacity-80 shrink-0">
                      <Clock className="w-3 h-3" />
                      {formatRelativeTime(incident.raisedAt)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 border-t border-border/60 pt-3">
                    <span
                      aria-hidden
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-[10px] font-semibold text-foreground"
                    >
                      {getInitials(incident.owner)}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">{incident.owner}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="border border-border rounded-lg bg-card/50 py-16 text-center text-sm text-muted-foreground">
          No incidents found matching your criteria.
        </div>
      )}
    </div>
  );
}
