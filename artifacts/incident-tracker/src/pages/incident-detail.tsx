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
import { ArrowLeft, Send, Edit2, Save } from "lucide-react";
import { motion } from "framer-motion";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SeverityBadge } from "@/components/ui/severity-badge";
import { StatusPill } from "@/components/ui/status-pill";
import { formatDateTime, formatRelativeTime } from "@/lib/format";
import { CURRENT_USER } from "@/lib/current-user";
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
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [editDescription, setEditDescription] = useState("");

  if (isLoadingIncident || !incident) {
    return (
      <div className="p-8 max-w-5xl mx-auto space-y-6 w-full">
        <Skeleton className="h-6 w-32 bg-accent" />
        <Skeleton className="h-10 w-3/4 bg-accent" />
        <div className="grid grid-cols-3 gap-8 pt-4">
          <div className="col-span-2 space-y-4"><Skeleton className="h-64 w-full bg-accent" /></div>
          <div className="col-span-1 space-y-4"><Skeleton className="h-64 w-full bg-accent" /></div>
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

  const handleDescriptionSave = () => {
    if (editDescription !== (incident.description ?? "")) {
      updateIncident.mutate({ id, data: { description: editDescription } }, {
        onSuccess: () => {
          invalidateQueries();
          setIsEditingDescription(false);
        }
      });
    } else {
      setIsEditingDescription(false);
    }
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    
    addComment.mutate({
      id,
      data: { author: CURRENT_USER, body: commentBody.trim() } // Mock auth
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

  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.05 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } }
  };

  return (
    <motion.div 
      className="flex-1 p-8 max-w-5xl w-full mx-auto"
      variants={containerVariants}
      initial="hidden"
      animate="show"
    >
      <motion.div variants={itemVariants}>
        <Link href="/" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded-sm">
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back to Dashboard
        </Link>
      </motion.div>

      <motion.div variants={itemVariants} className="flex items-start justify-between gap-6 mb-8">
        <div className="space-y-3 flex-1">
          <div className="flex items-center gap-3">
            <SeverityBadge severity={incident.severity} />
            <StatusPill status={incident.status} />
          </div>
          
          {isEditingTitle ? (
            <div className="flex items-center gap-2">
              <Input 
                autoFocus
                className="text-2xl font-semibold h-12 bg-background border-border"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleTitleSave()}
                onBlur={handleTitleSave}
                aria-label="Edit title"
              />
              <Button size="icon" variant="ghost" onClick={handleTitleSave} aria-label="Save title">
                <Save className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <h1 className="text-3xl font-semibold tracking-tight group flex items-center gap-2 text-white">
              {incident.title}
              <button 
                onClick={() => { setEditTitle(incident.title); setIsEditingTitle(true); }}
                className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-foreground transition-all focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded"
                aria-label="Edit incident title"
              >
                <Edit2 className="w-4 h-4" />
              </button>
            </h1>
          )}
        </div>
        
        <div className="flex gap-2 shrink-0">
          <Select value={incident.status} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-36 bg-background border-border" aria-label="Change status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.values(IncidentStatus).map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-8">
          
          <motion.section variants={itemVariants}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-white tracking-tight">Description</h2>
              {!isEditingDescription && (
                <button
                  onClick={() => { setEditDescription(incident.description ?? ""); setIsEditingDescription(true); }}
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded px-1 py-0.5"
                  aria-label="Edit description"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Edit
                </button>
              )}
            </div>
            {isEditingDescription ? (
              <div className="space-y-2">
                <Textarea
                  autoFocus
                  className="resize-none bg-background border-border min-h-[120px] text-sm leading-relaxed"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Describe the impact, scope, and any relevant context..."
                  aria-label="Edit description"
                />
                <div className="flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    type="button"
                    onClick={() => setIsEditingDescription(false)}
                    className="border-border text-foreground hover:bg-accent hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    type="button"
                    onClick={handleDescriptionSave}
                    disabled={updateIncident.isPending}
                    className="bg-white text-black hover:bg-zinc-200 focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <Save className="w-3.5 h-3.5 mr-2" />
                    {updateIncident.isPending ? "Saving..." : "Save"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-card border border-border rounded-md text-sm whitespace-pre-wrap leading-relaxed shadow-sm">
                {incident.description ? (
                  <span className="text-foreground">{incident.description}</span>
                ) : (
                  <span className="text-muted-foreground italic">No description provided.</span>
                )}
              </div>
            )}
          </motion.section>

          <Separator className="bg-border" />

          <motion.section variants={itemVariants}>
            <h2 className="text-lg font-semibold tracking-tight mb-4 text-white">Updates & Comments</h2>
            
            <div className="space-y-6">
              {isLoadingComments ? (
                <Skeleton className="h-24 w-full bg-accent" />
              ) : comments && comments.length > 0 ? (
                comments.map((comment) => (
                  <div key={comment.id} className="flex gap-4">
                    <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center shrink-0 border border-border">
                      <span className="text-xs font-medium text-muted-foreground">
                        {comment.author.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 space-y-1.5">
                      <div className="flex items-baseline justify-between">
                        <span className="font-medium text-sm text-white">{comment.author}</span>
                        <span className="text-xs text-muted-foreground font-mono opacity-80" title={formatDateTime(comment.createdAt)}>
                          {formatRelativeTime(comment.createdAt)}
                        </span>
                      </div>
                      <div className="text-sm text-foreground bg-card border border-border p-3 rounded-md shadow-sm">
                        {comment.body}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground italic">No comments yet.</p>
              )}
            </div>

            <form onSubmit={handleCommentSubmit} className="mt-6 flex items-start gap-4">
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shrink-0">
                <span className="text-xs font-medium text-black">{CURRENT_USER.charAt(0).toUpperCase()}</span>
              </div>
              <div className="flex-1 space-y-2">
                <Textarea 
                  placeholder="Post an update or comment..." 
                  className="resize-none bg-background min-h-[80px] border-border" 
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  aria-label="Comment body"
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm" disabled={!commentBody.trim() || addComment.isPending} className="bg-white text-black hover:bg-zinc-200">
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
          </motion.section>
        </div>

        <div className="space-y-8">
          <motion.section variants={itemVariants} className="bg-card border border-border rounded-md p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-semibold text-white tracking-tight">Details</h2>
            
            <div className="space-y-4 text-sm">
              <div>
                <span className="text-muted-foreground block text-xs mb-1 uppercase tracking-wider">Owner</span>
                <span className="font-medium text-white">{incident.owner}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-xs mb-1 uppercase tracking-wider">System</span>
                <span className="font-medium text-white">{incident.affectedSystem}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-xs mb-1 uppercase tracking-wider">Severity</span>
                <Select value={incident.severity} onValueChange={handleSeverityChange}>
                  <SelectTrigger className="h-8 text-xs font-medium mt-1 w-full bg-background border-border" aria-label="Change severity">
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
                <span className="text-muted-foreground block text-xs mb-1 uppercase tracking-wider">Raised</span>
                <span className="text-foreground font-mono text-xs">{formatDateTime(incident.raisedAt)}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-xs mb-1 uppercase tracking-wider">Last Updated</span>
                <span className="text-foreground font-mono text-xs">{formatRelativeTime(incident.updatedAt)}</span>
              </div>
            </div>
          </motion.section>

          <motion.section variants={itemVariants}>
            <h2 className="text-sm font-semibold text-white mb-4 tracking-tight">Audit Trail</h2>
            <div className="space-y-4 relative before:absolute before:inset-0 before:ml-2 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-px before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
              {isLoadingAudit ? (
                <Skeleton className="h-32 w-full bg-accent" />
              ) : auditEntries && auditEntries.length > 0 ? (
                auditEntries.map((entry) => (
                  <div key={entry.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                    <div className="flex items-center justify-center w-3 h-3 rounded-full border border-background bg-zinc-700 text-transparent shrink-0 md:order-1 md:group-odd:-translate-x-[6px] md:group-even:translate-x-[6px] shadow-sm z-10" />
                    <div className="w-[calc(100%-2rem)] md:w-[calc(50%-1rem)] p-3 rounded-md border border-border bg-card shadow-sm text-xs transition-colors hover:bg-white/[0.02]">
                      <div className="flex items-baseline justify-between mb-1">
                        <span className="font-medium text-white">{entry.actor}</span>
                        <span className="text-muted-foreground font-mono text-[10px] opacity-80">{formatRelativeTime(entry.createdAt)}</span>
                      </div>
                      <div className="text-muted-foreground">
                        {entry.action}
                        {entry.field && entry.newValue && (
                          <span className="block mt-2 bg-background p-2 rounded text-[11px] font-mono border border-border">
                            {entry.oldValue} <span className="text-zinc-500 mx-1">→</span> {entry.newValue}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-sm text-muted-foreground italic pl-6">No audit entries found.</div>
              )}
            </div>
          </motion.section>
        </div>
      </div>
    </motion.div>
  );
}
