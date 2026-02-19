import { useRoute, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { type JobWithItems } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Building2, Loader2, Plus, Calendar, DollarSign, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";

const statusColors: Record<string, string> = {
  draft: "bg-slate-100 text-slate-600 border-slate-200",
  sent: "bg-blue-50 text-blue-600 border-blue-200",
  accepted: "bg-green-50 text-green-600 border-green-200",
  declined: "bg-red-50 text-red-600 border-red-200",
  "closed/lost": "bg-orange-50 text-orange-600 border-orange-200",
};

function getJobTotal(job: JobWithItems): number {
  return job.lineItems?.reduce((sum, item) => {
    const quantity = parseFloat(item.quantity?.toString() || "0");
    const unitCost = item.costItems?.reduce((cSum, c) => {
      const cQty = parseFloat(c.quantity?.toString() || "1");
      return cSum + parseFloat(c.unitCost?.toString() || "0") * cQty;
    }, 0) || 0;
    const markup = parseFloat(item.markup?.toString() || "0");
    const unitPrice = unitCost * (1 + markup / 100);
    return sum + (quantity * unitPrice);
  }, 0) || 0;
}

export default function CompanyDetail() {
  const [, params] = useRoute("/companies/:name");
  const [, setLocation] = useLocation();
  const companyName = decodeURIComponent(params?.name || "");

  const { data: companyJobs, isLoading } = useQuery({
    queryKey: ["/api/companies", companyName, "jobs"],
    queryFn: async () => {
      const res = await fetch(`/api/companies/${encodeURIComponent(companyName)}/jobs`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch company jobs");
      return await res.json() as JobWithItems[];
    },
    enabled: !!companyName,
  });

  const wonJobs = companyJobs?.filter(j => j.status === "accepted") || [];
  const sentJobs = companyJobs?.filter(j => j.status === "sent") || [];
  const draftJobs = companyJobs?.filter(j => j.status === "draft") || [];
  const closedJobs = companyJobs?.filter(j => j.status === "closed/lost" || j.status === "declined") || [];

  const totalQuoted = companyJobs?.reduce((sum, j) => sum + getJobTotal(j), 0) || 0;
  const totalWon = wonJobs.reduce((sum, j) => sum + getJobTotal(j), 0);

  if (isLoading) {
    return (
      <div className="container max-w-5xl mx-auto py-10 px-4 space-y-4">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-3 gap-4">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
        {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}
      </div>
    );
  }

  const formatCurrency = (v: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(v);

  const renderJobRow = (job: JobWithItems) => (
    <Link key={job.id} href={`/jobs/${job.id}`}>
      <Card className="hover-elevate overflow-visible" data-testid={`card-company-job-${job.id}`}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-bold text-foreground truncate">{job.title}</span>
                <Badge
                  variant="outline"
                  className={`text-xs capitalize no-default-active-elevate ${statusColors[job.status] || statusColors.draft}`}
                >
                  {job.status === "closed/lost" ? "Closed / Lost" : job.status}
                </Badge>
              </div>
              <div className="flex items-center gap-4 mt-1.5 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {format(new Date(job.createdAt || new Date()), "MMM d, yyyy")}
                </span>
                <span className="flex items-center gap-1">
                  <DollarSign className="h-3 w-3" />
                  {formatCurrency(getJobTotal(job))}
                </span>
                <span>{job.lineItems?.length || 0} line item{(job.lineItems?.length || 0) !== 1 ? "s" : ""}</span>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-md border-b border-border/50">
        <div className="container max-w-5xl mx-auto px-4 py-4 flex justify-between items-center flex-wrap gap-2">
          <div className="flex items-center gap-4">
            <Button type="button" variant="ghost" size="icon" onClick={() => setLocation("/")} data-testid="button-back-company-detail">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-xl font-display font-bold text-foreground flex items-center gap-2" data-testid="text-company-name">
                <Building2 className="h-5 w-5 text-primary" />
                {companyName}
              </h1>
              <p className="text-xs text-muted-foreground">{companyJobs?.length || 0} total quotes</p>
            </div>
          </div>
          <Link href="/jobs/new">
            <Button className="gap-2" data-testid="button-new-quote-company">
              <Plus className="h-4 w-4" />
              New Quote
            </Button>
          </Link>
        </div>
      </header>

      <main className="container max-w-5xl mx-auto px-4 py-8 space-y-8">

        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">Total Quotes</p>
              <p className="text-2xl font-display font-bold mt-1" data-testid="text-company-total-quotes">{companyJobs?.length || 0}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">Won</p>
              <p className="text-2xl font-display font-bold mt-1 text-green-600" data-testid="text-company-won">{wonJobs.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">Total Quoted</p>
              <p className="text-2xl font-display font-bold mt-1" data-testid="text-company-total-quoted">{formatCurrency(totalQuoted)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">Revenue Won</p>
              <p className="text-2xl font-display font-bold mt-1 text-green-600" data-testid="text-company-revenue-won">{formatCurrency(totalWon)}</p>
            </CardContent>
          </Card>
        </section>

        {wonJobs.length > 0 && (
          <section>
            <h2 className="text-sm font-bold text-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
              Won Jobs
              <Badge variant="outline" className="bg-green-50 text-green-600 border-green-200 no-default-active-elevate">{wonJobs.length}</Badge>
            </h2>
            <div className="space-y-2">
              {wonJobs.map(renderJobRow)}
            </div>
          </section>
        )}

        {sentJobs.length > 0 && (
          <section>
            <h2 className="text-sm font-bold text-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
              Sent / Awaiting Response
              <Badge variant="outline" className="bg-blue-50 text-blue-600 border-blue-200 no-default-active-elevate">{sentJobs.length}</Badge>
            </h2>
            <div className="space-y-2">
              {sentJobs.map(renderJobRow)}
            </div>
          </section>
        )}

        {draftJobs.length > 0 && (
          <section>
            <h2 className="text-sm font-bold text-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
              Drafts
              <Badge variant="outline" className="bg-slate-100 text-slate-600 border-slate-200 no-default-active-elevate">{draftJobs.length}</Badge>
            </h2>
            <div className="space-y-2">
              {draftJobs.map(renderJobRow)}
            </div>
          </section>
        )}

        {closedJobs.length > 0 && (
          <section>
            <h2 className="text-sm font-bold text-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
              Closed / Lost
              <Badge variant="outline" className="bg-orange-50 text-orange-600 border-orange-200 no-default-active-elevate">{closedJobs.length}</Badge>
            </h2>
            <div className="space-y-2">
              {closedJobs.map(renderJobRow)}
            </div>
          </section>
        )}

        {(!companyJobs || companyJobs.length === 0) && (
          <div className="text-center py-20 bg-muted/30 rounded-3xl border-2 border-dashed border-muted">
            <div className="mx-auto h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-4">
              <Building2 className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground">No quotes for this company</h3>
            <p className="text-muted-foreground mt-1">Create a new bid to get started.</p>
          </div>
        )}
      </main>
    </div>
  );
}
