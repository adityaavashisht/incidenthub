import { useMemo, useState } from "react";
import { Link } from "wouter";
import { 
  useListIncidents, 
  Incident, 
  IncidentStatus, 
  IncidentSeverity 
} from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SeverityBadge } from "@/components/ui/severity-badge";
import { StatusPill } from "@/components/ui/status-pill";
import { formatRelativeTime } from "@/lib/format";
import { Search, ArrowUpDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export function IncidentTable() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  
  // Using the hook to fetch data
  const { data: incidents, isLoading } = useListIncidents({
    search: search || undefined,
    status: statusFilter !== "all" ? statusFilter as IncidentStatus : undefined,
    severity: severityFilter !== "all" ? severityFilter as IncidentSeverity : undefined,
  });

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
      <div className="p-3 border-b border-gray-100 flex items-center gap-3 bg-gray-50/50">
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
      </div>

      {/* Table */}
      <Table>
        <TableHeader className="bg-gray-50/50">
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-24 font-medium text-gray-500">Code</TableHead>
            <TableHead className="font-medium text-gray-500">Title</TableHead>
            <TableHead className="w-24 font-medium text-gray-500">Severity</TableHead>
            <TableHead className="w-32 font-medium text-gray-500">Status</TableHead>
            <TableHead className="w-32 font-medium text-gray-500">System</TableHead>
            <TableHead className="w-32 font-medium text-gray-500">Owner</TableHead>
            <TableHead className="w-32 font-medium text-gray-500 text-right">Raised</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {incidents && incidents.length > 0 ? (
            incidents.map((incident: Incident) => (
              <TableRow key={incident.id} className="group cursor-pointer">
                <TableCell className="font-mono text-[13px] text-gray-500">
                  <Link href={`/incidents/${incident.id}`} className="absolute inset-0 z-10" />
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
