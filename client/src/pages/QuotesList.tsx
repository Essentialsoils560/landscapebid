import { useJobs } from "@/hooks/use-jobs";
import { useAuth } from "@/hooks/use-auth";
import { Link, useRoute } from "wouter";
import { useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, ArrowRight, DollarSign, Calendar, User, Briefcase } from "lucide-react";
import { format } from "date-fns";
import { type JobWithItems } from "@shared/schema";

const filterConfig: Record<string, { label: string; statuses: string[] | null }> = {
  all: { label: "All Quotes", statuses: null },
  sent: { label: "Quotes Sent", statuses: ["sent"] },
  awaiting: { label: "Awaiting Response", statuses: ["sent"] },
  won: { label: "Jobs Won", statuses: ["accepted"] },
};

const statusColors: Record<string, string> = {
  draft: "bg-slate-100 text-slate-600 border-slate-200",
  sent: "bg-blue-50 text-blue-600 border-blue-200",
  accepted: "bg-green-50 text-green-600 border-green-200",
  declined: "bg-red-50 text-red-600 border-red-200",
  "closed/lost": "bg-orange-50 text-orange-600 border-orange-200",
};

function computeTotal(job: JobWithItems) {
  return job.lineItems?.reduce((sum, item) => {
    const quantity = parseFloat(item.quantity?.toString() || "0");
    const unitCost = item.costItems?.reduce((cSum, c) => cSum + parseFloat(c.unitCost?.toString() || "0") * parseFloat(c.quantity?.toString() || "1"), 0) || 0;
    const markup = parseFloat(item.markup?.toString() || "0");
    const unitPrice = unitCost * (1 + markup / 100);
    return sum + (quantity * unitPrice);
  }, 0) || 0;
}

export default function QuotesList() {
  const { data: jobs, isLoading } = useJobs();
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const filter = params.get("filter") || "all";
  const config = filterConfig[filter] || filterConfig.all;

  const filtered = jobs
    ?.filter(j => config.statuses ? config.statuses.includes(j.status) : true)
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()) || [];

  const fmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

  if (isLoading) {
    return (
      <div className="container max-w-5xl mx-auto py-10 px-4 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-md border-b border-border/50">
        <div className="container max-w-5xl mx-auto px-4 py-4 flex items-center gap-3">
          <Link href="/">
            <Button variant="ghost" size="icon" data-testid="button-back-quotes-list">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-xl font-display font-bold text-foreground">{config.label}</h1>
            <p className="text-sm text-muted-foreground">{filtered.length} quote{filtered.length !== 1 ? "s" : ""}</p>
          </div>
        </div>
      </header>

      <main className="container max-w-5xl mx-auto px-4 py-6">
        {filtered.length === 0 ? (
          <div className="text-center py-20 bg-muted/30 rounded-xl border-2 border-dashed border-muted">
            <div className="mx-auto h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-4">
              <Briefcase className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground">No quotes found</h3>
            <p className="text-muted-foreground mt-1">There are no quotes matching this filter.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((job) => {
              const total = computeTotal(job);
              return (
                <Link key={job.id} href={`/jobs/${job.id}`}>
                  <div
                    className="flex items-center gap-4 p-4 rounded-lg border border-border/60 bg-card hover-elevate overflow-visible"
                    data-testid={`row-quote-${job.id}`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-foreground truncate" data-testid={`text-quote-title-${job.id}`}>
                          {job.title}
                        </span>
                        <Badge
                          variant="outline"
                          className={`capitalize text-xs font-medium shrink-0 ${statusColors[job.status] || statusColors.draft}`}
                        >
                          {job.status === "closed/lost" ? "Closed / Lost" : job.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground flex-wrap">
                        <span className="flex items-center gap-1">
                          <User className="h-3.5 w-3.5" />
                          {job.clientName}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {format(new Date(job.createdAt || new Date()), "MMM d, yyyy")}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {job.lineItems?.length || 0} line item{(job.lineItems?.length || 0) !== 1 ? "s" : ""}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-bold text-foreground" data-testid={`text-quote-total-${job.id}`}>
                        {fmt.format(total)}
                      </span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
