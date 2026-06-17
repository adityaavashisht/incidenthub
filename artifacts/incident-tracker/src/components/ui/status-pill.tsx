import { IncidentStatus } from "@workspace/api-client-react";

export function StatusPill({ status, className = "" }: { status: IncidentStatus; className?: string }) {
  const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-medium border";
  
  const colors = {
    [IncidentStatus.Open]: "bg-gray-100 text-gray-800 border-gray-200",
    [IncidentStatus.In_Progress]: "bg-blue-50 text-blue-700 border-blue-200",
    [IncidentStatus.Resolved]: "bg-emerald-50 text-emerald-700 border-emerald-200",
    [IncidentStatus.Closed]: "bg-gray-100 text-gray-500 border-gray-200 opacity-70",
  };
  
  return (
    <span className={`${baseClasses} ${colors[status]} ${className}`}>
      {status}
    </span>
  );
}
