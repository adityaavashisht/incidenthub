import { useState } from "react";
import { useParams, Link } from "wouter";
import { 
  useGetIncident, 
  getGetIncidentQueryKey,
  useUpdateIncident,
  useListComments,
  useAddComment,
  useListAuditEntries,
  getListCommentsQueryKey,
  getListAuditEntriesQueryKey,
  IncidentStatus,
  IncidentSeverity,
  getGetDashboardSummaryQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Send, CheckCircle2, AlertCircle, Clock, Save, Edit2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SeverityBadge } from "@/components/ui/severity-badge";
import { StatusPill } from "@/components/ui/status-pill";
import { formatDateTime, formatRelativeTime } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";

export default function IncidentDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);
  const queryClient = useQueryClient();

  const { data: incident, isLoading: isLoadingIncident } = useGetIncident(id, {
    query: { enabled: !!id, queryKey: getGetIncidentQueryKey(id) }
  });
  
  const { data: comments, isLoading: isLoadingComments } = useListComments(id, {
    query: { enabled: !!id, queryKey: getListCommentsQueryKey(id) }
  });

  const { data: auditEntries, isLoading: isLoadingAudit } = useListAuditEntries(id, {
    query: { enabled: !!id, queryKey: getListAuditEntriesQueryKey(id) }
  });

  const updateIncident = useUpdateIncident();
  const addComment = useAddComment();

  const [commentBody, setCommentBody] = useState("");
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editTitle, setEditTitle] = useState("");

  if (isLoadingIncident || !incident) {
    return (
      <div className="p-8 max-w-5xl mx-auto space-y-6 w-full">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-10 w-3/4" />
        <div className="grid grid-cols-3 gap-8 pt-4">
          <div className="col-span-2 space-y-4"><Skeleton className="h-64 w-full" /></div>
          <div className="col-span-1 space-y-4"><Skeleton className="h-64 w-full" /></div>
        </div>
      </div>
    );
  }

  const handleStatusChange = (newStatus: IncidentStatus) => {
    updateIncident.mutate({ id, data: { status: newStatus } }, {
      onSuccess: () => invalidateQueries()
    });
  };

  const handleSeverityChange = (newSeverity: IncidentSeverity) => {
    updateIncident.mutate({ id, data: { severity: newSeverity } }, {
      onSuccess: () => invalidateQueries()
    });
  };

  const handleTitleSave = () => {
    if (editTitle.trim() && editTitle !== incident.title) {
      updateIncident.mutate({ id, data: { title: editTitle } }, {
        onSuccess: () => {
          invalidateQueries();
          setIsEditingTitle(false);
        }
      });
    } else {
      setIsEditingTitle(false);
    }
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    
    addComment.mutate({
      id,
      data: { author: "Current User", body: commentBody.trim() } // Mock auth
    }, {
      onSuccess: () => {
        setCommentBody("");
        queryClient.invalidateQueries({ queryKey: getListCommentsQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getListAuditEntriesQueryKey(id) });
      }
    });
  };

  const invalidateQueries = () => {
    queryClient.invalidateQueries({ queryKey: getGetIncidentQueryKey(id) });
    queryClient.invalidateQueries({ queryKey: getListAuditEntriesQueryKey(id) });
    queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
  };

  return (
    <div className="flex-1 p-8 max-w-5xl w-full mx-auto">
      <Link href="/" className="inline-flex items-center text-sm text-gray-500 hover:text-gray-900 mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4 mr-1" />
        Back to Dashboard
      </Link>

      <div className="flex items-start justify-between gap-6 mb-8">
        <div className="space-y-3 flex-1">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm px-2 py-1 bg-gray-100 text-gray-600 rounded">
              {incident.code}
            </span>
            <SeverityBadge severity={incident.severity} />
            <StatusPill status={incident.status} />
          </div>
          
          {isEditingTitle ? (
            <div className="flex items-center gap-2">
              <Input 
                autoFocus
                className="text-2xl font-semibold h-12"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleTitleSave()}
                onBlur={handleTitleSave}
              />
              <Button size="icon" variant="ghost" onClick={handleTitleSave}>
                <Save className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <h1 className="text-3xl font-semibold tracking-tight group flex items-center gap-2">
              {incident.title}
              <button 
                onClick={() => { setEditTitle(incident.title); setIsEditingTitle(true); }}
                className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-gray-900 transition-all"
              >
                <Edit2 className="w-4 h-4" />
              </button>
            </h1>
          )}
        </div>
        
        <div className="flex gap-2 shrink-0">
          <Select value={incident.status} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.values(IncidentStatus).map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-8">
          
          <section>
            <h2 className="text-sm font-semibold text-gray-900 mb-3">Description</h2>
            <div className="p-4 bg-white border border-gray-200 rounded-md text-gray-700 text-sm whitespace-pre-wrap leading-relaxed shadow-sm">
              {incident.description || "No description provided."}
            </div>
          </section>

          <Separator className="bg-gray-100" />

          <section>
            <h2 className="text-lg font-semibold tracking-tight mb-4">Updates & Comments</h2>
            
            <div className="space-y-6">
              {isLoadingComments ? (
                <Skeleton className="h-24 w-full" />
              ) : comments && comments.length > 0 ? (
                comments.map((comment) => (
                  <div key={comment.id} className="flex gap-4">
                    <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center shrink-0 border border-gray-200">
                      <span className="text-xs font-medium text-gray-500">
                        {comment.author.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 space-y-1.5">
                      <div className="flex items-baseline justify-between">
                        <span className="font-medium text-sm text-gray-900">{comment.author}</span>
                        <span className="text-xs text-gray-500" title={formatDateTime(comment.createdAt)}>
                          {formatRelativeTime(comment.createdAt)}
                        </span>
                      </div>
                      <div className="text-sm text-gray-700 bg-white border border-gray-100 p-3 rounded-md shadow-sm">
                        {comment.body}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500 italic">No comments yet.</p>
              )}
            </div>

            <form onSubmit={handleCommentSubmit} className="mt-6 flex items-start gap-4">
              <div className="w-8 h-8 rounded-full bg-gray-900 flex items-center justify-center shrink-0">
                <span className="text-xs font-medium text-white">U</span>
              </div>
              <div className="flex-1 space-y-2">
                <Textarea 
                  placeholder="Post an update or comment..." 
                  className="resize-none bg-white min-h-[80px]" 
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm" disabled={!commentBody.trim() || addComment.isPending}>
                    {addComment.isPending ? "Posting..." : (
                      <>
                        <Send className="w-3.5 h-3.5 mr-2" />
                        Post Update
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </form>
          </section>
        </div>

        <div className="space-y-8">
          <section className="bg-white border border-gray-200 rounded-md p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-semibold text-gray-900">Details</h2>
            
            <div className="space-y-4 text-sm">
              <div>
                <span className="text-gray-500 block text-xs mb-1">Owner</span>
                <span className="font-medium text-gray-900">{incident.owner}</span>
              </div>
              <div>
                <span className="text-gray-500 block text-xs mb-1">System</span>
                <span className="font-medium text-gray-900">{incident.affectedSystem}</span>
              </div>
              <div>
                <span className="text-gray-500 block text-xs mb-1">Severity</span>
                <Select value={incident.severity} onValueChange={handleSeverityChange}>
                  <SelectTrigger className="h-8 text-xs font-medium mt-1 w-full bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(IncidentSeverity).map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <span className="text-gray-500 block text-xs mb-1">Raised</span>
                <span className="text-gray-900">{formatDateTime(incident.raisedAt)}</span>
              </div>
              <div>
                <span className="text-gray-500 block text-xs mb-1">Last Updated</span>
                <span className="text-gray-900">{formatRelativeTime(incident.updatedAt)}</span>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Audit Trail</h2>
            <div className="space-y-4 relative before:absolute before:inset-0 before:ml-2 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-gray-100 before:to-transparent">
              {isLoadingAudit ? (
                <Skeleton className="h-32 w-full" />
              ) : auditEntries && auditEntries.length > 0 ? (
                auditEntries.map((entry) => (
                  <div key={entry.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                    <div className="flex items-center justify-center w-4 h-4 rounded-full border border-white bg-gray-200 text-gray-500 shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow" />
                    <div className="w-[calc(100%-2rem)] md:w-[calc(50%-1rem)] p-3 rounded-md border border-gray-100 bg-white shadow-sm text-xs">
                      <div className="flex items-baseline justify-between mb-1">
                        <span className="font-medium text-gray-900">{entry.actor}</span>
                        <span className="text-gray-400">{formatRelativeTime(entry.createdAt)}</span>
                      </div>
                      <div className="text-gray-600">
                        {entry.action}
                        {entry.field && entry.newValue && (
                          <span className="block mt-1 bg-gray-50 p-1.5 rounded text-[11px] font-mono border border-gray-100">
                            {entry.oldValue} → {entry.newValue}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-sm text-gray-500 italic pl-6">No audit entries found.</div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
