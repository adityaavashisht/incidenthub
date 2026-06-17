import { IncidentSeverity } from "@workspace/api-client-react";

export function SeverityBadge({ severity, className = "" }: { severity: IncidentSeverity; className?: string }) {
  const baseClasses = "inline-flex items-center px-2 py-0.5 rounded font-mono text-[11px] font-semibold border tracking-wide";
  
  const colors = {
    [IncidentSeverity.P1]: "bg-red-500/10 text-red-600 border-red-500/20",
    [IncidentSeverity.P2]: "bg-orange-500/10 text-orange-600 border-orange-500/20",
    [IncidentSeverity.P3]: "bg-yellow-500/10 text-yellow-700 border-yellow-500/20",
    [IncidentSeverity.P4]: "bg-slate-500/10 text-slate-600 border-slate-500/20",
  };
  
  return (
    <span className={`${baseClasses} ${colors[severity]} ${className}`}>
      {severity}
    </span>
  );
}
