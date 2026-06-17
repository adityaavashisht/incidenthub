import { IncidentStatus } from "@workspace/api-client-react";

export function StatusPill({ status, className = "" }: { status: IncidentStatus; className?: string }) {
  const baseClasses = "inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full text-[12px] font-medium border";
  
  const colors = {
    [IncidentStatus.Open]: "bg-transparent text-zinc-300 border-zinc-700",
    [IncidentStatus.In_Progress]: "bg-transparent text-blue-400 border-blue-500/30",
    [IncidentStatus.Resolved]: "bg-transparent text-emerald-400 border-emerald-500/30",
    [IncidentStatus.Closed]: "bg-transparent text-zinc-500 border-zinc-800 opacity-80",
  };
  
  return (
    <span className={`${baseClasses} ${colors[status]} ${className}`}>
      {status}
    </span>
  );
}
