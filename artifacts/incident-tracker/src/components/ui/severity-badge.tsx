import { IncidentSeverity } from "@workspace/api-client-react";

export function SeverityBadge({ severity, className = "" }: { severity: IncidentSeverity; className?: string }) {
  const baseClasses = "inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded font-mono text-[11px] font-semibold border tracking-wide";
  
  const colors = {
    [IncidentSeverity.P1]: "bg-red-500/20 text-red-500 border-red-500/30",
    [IncidentSeverity.P2]: "bg-orange-500/20 text-orange-500 border-orange-500/30",
    [IncidentSeverity.P3]: "bg-yellow-500/20 text-yellow-500 border-yellow-500/30",
    [IncidentSeverity.P4]: "bg-blue-500/20 text-blue-500 border-blue-500/30",
  };
  
  return (
    <span className={`${baseClasses} ${colors[severity]} ${className}`}>
      {severity}
    </span>
  );
}
