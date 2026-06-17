import { format, parseISO } from "date-fns";

export function formatDateTime(isoString: string): string {
  if (!isoString) return "";
  try {
    return format(parseISO(isoString), "MMM d, yyyy HH:mm");
  } catch (e) {
    return isoString;
  }
}

export function formatRelativeTime(isoString: string): string {
  if (!isoString) return "";
  try {
    const date = parseISO(isoString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return "just now";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    
    return format(date, "MMM d");
  } catch (e) {
    return isoString;
  }
}
