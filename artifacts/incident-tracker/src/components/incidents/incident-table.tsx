import { useMemo, useState } from "react";
import { useLocation } from "wouter";
import {
  useListIncidents,
  Incident,
  IncidentStatus,
  IncidentSeverity,
} from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SeverityBadge } from "@/components/ui/severity-badge";
import { StatusPill } from "@/components/ui/status-pill";
import { formatRelativeTime } from "@/lib/format";
import { Search, ArrowUp, ArrowDown, ChevronsUpDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type SortKey = "code" | "title" | "severity" | "status" | "affectedSystem" | "owner" | "raisedAt";
type SortDir = "asc" | "desc";

const SEVERITY_ORDER: Record<string, number> = { P1: 0, P2: 1, P3: 2, P4: 3 };
const STATUS_ORDER: Record<string, number> = {
  Open: 0,
  "In Progress": 1,
  Resolved: 2,
  Closed: 3,
};

export function IncidentTable() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [ownerFilter, setOwnerFilter] = useState<string>("all");
  const [systemFilter, setSystemFilter] = useState<string>("all");
  const [sortKey, setSortKey] = useState<SortKey>("raisedAt");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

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
    const rows = [...(incidents ?? [])];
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
  }, [incidents, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "raisedAt" ? "desc" : "asc");
    }
  }

  function SortHeader({
    label,
    sortField,
    className,
    align = "left",
  }: {
    label: string;
    sortField: SortKey;
    className?: string;
    align?: "left" | "right";
  }) {
    const active = sortKey === sortField;
    return (
      <TableHead className={cn("font-medium text-gray-500", className)}>
        <button
          type="button"
          onClick={() => toggleSort(sortField)}
          className={cn(
            "inline-flex items-center gap-1 hover:text-gray-900 transition-colors",
            align === "right" && "flex-row-reverse",
            active && "text-gray-900",
          )}
        >
          {label}
          {active ? (
            sortDir === "asc" ? (
              <ArrowUp className="w-3.5 h-3.5" />
            ) : (
              <ArrowDown className="w-3.5 h-3.5" />
            )
          ) : (
            <ChevronsUpDown className="w-3.5 h-3.5 text-gray-300" />
          )}
        </button>
      </TableHead>
    );
  }

  if (isLoading) {
    return (
      <div className="border rounded-md bg-white overflow-hidden">
        <div className="p-4 border-b flex gap-3">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-9 w-32" />
        </div>
        <div className="p-4 space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="border border-gray-200 rounded-md bg-white overflow-hidden shadow-sm">
      {/* Filters Bar */}
      <div className="p-3 border-b border-gray-100 flex flex-wrap items-center gap-3 bg-gray-50/50">
        <div className="relative w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search incidents..."
            className="pl-9 h-9 bg-white"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36 h-9 bg-white">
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
          <SelectTrigger className="w-36 h-9 bg-white">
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
          <SelectTrigger className="w-40 h-9 bg-white">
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
          <SelectTrigger className="w-44 h-9 bg-white">
            <SelectValue placeholder="System" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Systems</SelectItem>
            {systems.map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Table>
        <TableHeader className="bg-gray-50/50">
          <TableRow className="hover:bg-transparent">
            <SortHeader label="Code" sortField="code" className="w-24" />
            <SortHeader label="Title" sortField="title" />
            <SortHeader label="Severity" sortField="severity" className="w-24" />
            <SortHeader label="Status" sortField="status" className="w-32" />
            <SortHeader label="System" sortField="affectedSystem" className="w-32" />
            <SortHeader label="Owner" sortField="owner" className="w-32" />
            <SortHeader label="Raised" sortField="raisedAt" className="w-32 text-right" align="right" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.length > 0 ? (
            sorted.map((incident: Incident) => (
              <TableRow
                key={incident.id}
                className="cursor-pointer"
                onClick={() => navigate(`/incidents/${incident.id}`)}
              >
                <TableCell className="font-mono text-[13px] text-gray-500">
                  {incident.code}
                </TableCell>
                <TableCell className="font-medium text-gray-900">{incident.title}</TableCell>
                <TableCell><SeverityBadge severity={incident.severity} /></TableCell>
                <TableCell><StatusPill status={incident.status} /></TableCell>
                <TableCell className="text-gray-600 text-sm">{incident.affectedSystem}</TableCell>
                <TableCell className="text-gray-600 text-sm">{incident.owner}</TableCell>
                <TableCell className="text-right text-sm text-gray-500 whitespace-nowrap">
                  {formatRelativeTime(incident.raisedAt)}
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={7} className="h-32 text-center text-gray-500">
                No incidents found matching your criteria.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
