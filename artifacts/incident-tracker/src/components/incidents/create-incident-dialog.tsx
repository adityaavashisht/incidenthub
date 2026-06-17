import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { 
  IncidentSeverity, 
  IncidentStatus, 
  useCreateIncident, 
  getListIncidentsQueryKey,
  getGetDashboardSummaryQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional().default(""),
  severity: z.nativeEnum(IncidentSeverity),
  owner: z.string().min(1, "Owner is required"),
  affectedSystem: z.string().min(1, "Affected system is required"),
});

type FormValues = z.infer<typeof formSchema>;

export function CreateIncidentDialog() {
  const [open, setOpen] = useState(false);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createIncident = useCreateIncident();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      severity: IncidentSeverity.P3,
      owner: "",
      affectedSystem: "",
    },
  });

  const onSubmit = (values: FormValues) => {
    createIncident.mutate(
      { data: values },
      {
        onSuccess: (newIncident) => {
          queryClient.invalidateQueries({ queryKey: getListIncidentsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
          setOpen(false);
          form.reset();
          toast({
            title: "Incident declared",
            description: `"${newIncident.title}" has been created successfully.`,
          });
          setLocation(`/incidents/${newIncident.id}`);
        },
        onError: () => {
          toast({
            title: "Error",
            description: "Failed to create incident.",
            variant: "destructive",
          });
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-2 bg-white text-black hover:bg-zinc-200 focus-visible:ring-1 focus-visible:ring-ring">
          <Plus className="w-4 h-4" />
          Declare Incident
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] border-border bg-card">
        <DialogHeader>
          <DialogTitle className="text-white">Declare Incident</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Create a new incident. This will immediately notify on-call engineers.
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white">Title</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. API Gateway 502s" className="bg-background border-border" {...field} aria-label="Incident title" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="severity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white">Severity</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-background border-border" aria-label="Select severity">
                          <SelectValue placeholder="Select severity" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.values(IncidentSeverity).map((sev) => (
                          <SelectItem key={sev} value={sev}>{sev}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="affectedSystem"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white">Affected System</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Authentication" className="bg-background border-border" {...field} aria-label="Affected system" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={form.control}
              name="owner"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white">Owner / Lead</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. @oncall-eng" className="bg-background border-border" {...field} aria-label="Incident owner" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white">Description</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Brief details about the impact..." 
                      className="resize-none bg-background border-border" 
                      rows={3} 
                      {...field} 
                      aria-label="Incident description"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <DialogFooter className="pt-4">
              <Button variant="outline" type="button" onClick={() => setOpen(false)} className="border-border text-foreground hover:bg-accent hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring">
                Cancel
              </Button>
              <Button type="submit" disabled={createIncident.isPending} className="bg-white text-black hover:bg-zinc-200 focus-visible:ring-1 focus-visible:ring-ring">
                {createIncident.isPending ? "Declaring..." : "Declare Incident"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
