import { useJobs } from "@/hooks/use-jobs";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Plus, Search, Briefcase, CheckCircle, Tags, Library, Building2, Send, Clock, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { JobCard } from "@/components/JobCard";
import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function Dashboard() {
  const { data: jobs, isLoading } = useJobs();
  const { user, logout } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");

  const quotesSent = jobs?.filter(j => j.status === "sent").length || 0;
  const jobsWon = jobs?.filter(j => j.status === "accepted").length || 0;
  const awaitingResponse = jobs?.filter(j => j.status === "sent").length || 0;
  const totalQuotes = jobs?.length || 0;

  const recentJobs = jobs
    ?.filter(j =>
      j.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      j.clientName.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
    .slice(0, 10);

  const companyQuoteCounts = jobs?.reduce((acc, job) => {
    const name = job.clientName;
    if (!acc[name]) acc[name] = { total: 0, won: 0, sent: 0 };
    acc[name].total++;
    if (job.status === "accepted") acc[name].won++;
    if (job.status === "sent") acc[name].sent++;
    return acc;
  }, {} as Record<string, { total: number; won: number; sent: number }>);

  if (isLoading) {
    return (
      <div className="container max-w-7xl mx-auto py-10 px-4 space-y-8">
        <div className="flex justify-between items-center">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid md:grid-cols-4 gap-6">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-64 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-md border-b border-border/50">
        <div className="container max-w-7xl mx-auto px-4 py-4 flex justify-between items-center flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-primary/10 rounded-lg flex items-center justify-center border border-primary/20">
              <Briefcase className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-display font-bold text-foreground leading-none">LandscapeBid</h1>
              <p className="text-xs text-muted-foreground font-medium mt-1">Professional Estimating</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 text-sm text-muted-foreground mr-4">
              <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center overflow-hidden">
                {user?.profileImageUrl ? (
                  <img src={user.profileImageUrl} alt="User" className="h-full w-full object-cover" />
                ) : (
                  <span className="font-bold text-xs">{user?.firstName?.[0] || "U"}</span>
                )}
              </div>
              <span>{user?.firstName || "User"}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={() => logout()} data-testid="button-logout">
              Log Out
            </Button>
          </div>
        </div>
      </header>

      <main className="container max-w-7xl mx-auto px-4 py-8 space-y-8">

        <section className="grid grid-cols-2 md:grid-cols-4 gap-4" data-testid="section-metrics">
          <Link href="/quotes?filter=all">
            <Card className="hover-elevate overflow-visible cursor-pointer" data-testid="button-total-quotes">
              <CardContent className="p-5">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total Quotes</p>
                    <h3 className="text-3xl font-display font-bold text-foreground mt-2" data-testid="text-total-quotes">
                      {totalQuotes}
                    </h3>
                  </div>
                  <div className="h-10 w-10 bg-slate-100 dark:bg-slate-900/20 rounded-full flex items-center justify-center">
                    <Briefcase className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/quotes?filter=sent">
            <Card className="hover-elevate overflow-visible cursor-pointer" data-testid="button-quotes-sent">
              <CardContent className="p-5">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Quotes Sent</p>
                    <h3 className="text-3xl font-display font-bold text-foreground mt-2" data-testid="text-quotes-sent">
                      {quotesSent}
                    </h3>
                  </div>
                  <div className="h-10 w-10 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center">
                    <Send className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/quotes?filter=awaiting">
            <Card className="hover-elevate overflow-visible cursor-pointer" data-testid="button-awaiting-response">
              <CardContent className="p-5">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Awaiting Response</p>
                    <h3 className="text-3xl font-display font-bold text-foreground mt-2" data-testid="text-awaiting-response">
                      {awaitingResponse}
                    </h3>
                  </div>
                  <div className="h-10 w-10 bg-amber-100 dark:bg-amber-900/20 rounded-full flex items-center justify-center">
                    <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/quotes?filter=won">
            <Card className="hover-elevate overflow-visible cursor-pointer" data-testid="button-jobs-won">
              <CardContent className="p-5">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Jobs Won</p>
                    <h3 className="text-3xl font-display font-bold text-foreground mt-2" data-testid="text-jobs-won">
                      {jobsWon}
                    </h3>
                  </div>
                  <div className="h-10 w-10 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center">
                    <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        </section>

        <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-card p-4 rounded-xl border border-border shadow-sm">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search jobs or clients..."
              className="pl-10 bg-muted/50 border-transparent focus:bg-background transition-colors"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              data-testid="input-search"
            />
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto flex-wrap">
            <Link href="/companies">
              <Button variant="outline" className="gap-2" data-testid="button-companies">
                <Building2 className="h-4 w-4" />
                Companies
              </Button>
            </Link>
            <Link href="/expenses">
              <Button variant="outline" className="gap-2" data-testid="button-expense-library">
                <Library className="h-4 w-4" />
                Expenses
              </Button>
            </Link>
            <Link href="/categories">
              <Button variant="outline" className="gap-2" data-testid="button-manage-categories">
                <Tags className="h-4 w-4" />
                Categories
              </Button>
            </Link>
            <Link href="/jobs/new" className="flex-1 md:flex-none">
              <Button className="w-full gap-2" data-testid="button-create-job">
                <Plus className="h-4 w-4" />
                Create New Bid
              </Button>
            </Link>
          </div>
        </div>

        {companyQuoteCounts && Object.keys(companyQuoteCounts).length > 0 && (
          <section data-testid="section-companies">
            <h2 className="text-lg font-display font-bold text-foreground mb-4">Companies</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {Object.entries(companyQuoteCounts).map(([name, counts]) => (
                <Link key={name} href={`/companies/${encodeURIComponent(name)}`}>
                  <Card className="hover-elevate overflow-visible" data-testid={`card-company-quotes-${name}`}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-9 w-9 bg-primary/10 rounded-full flex items-center justify-center shrink-0">
                            <Building2 className="h-4 w-4 text-primary" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-foreground truncate">{name}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-xs text-muted-foreground">{counts.total} quote{counts.total !== 1 ? "s" : ""}</span>
                              {counts.won > 0 && (
                                <Badge variant="outline" className="text-xs bg-green-50 text-green-600 border-green-200 no-default-active-elevate">
                                  {counts.won} won
                                </Badge>
                              )}
                              {counts.sent > 0 && (
                                <Badge variant="outline" className="text-xs bg-blue-50 text-blue-600 border-blue-200 no-default-active-elevate">
                                  {counts.sent} pending
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section data-testid="section-recent-quotes">
          <h2 className="text-lg font-display font-bold text-foreground mb-4">Recent Quotes</h2>
          {recentJobs && recentJobs.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {recentJobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-muted/30 rounded-3xl border-2 border-dashed border-muted">
              <div className="mx-auto h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-4">
                <Briefcase className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium text-foreground">No jobs found</h3>
              <p className="text-muted-foreground mt-1 max-w-sm mx-auto">
                {searchTerm ? "Try adjusting your search terms." : "Get started by creating your first landscape bid."}
              </p>
              {!searchTerm && (
                <Link href="/jobs/new">
                  <Button variant="outline" className="mt-4">Create Job</Button>
                </Link>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
