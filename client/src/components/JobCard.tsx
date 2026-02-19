import { Link } from "wouter";
import { format } from "date-fns";
import { type JobWithItems } from "@shared/schema";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, DollarSign, ArrowRight, User } from "lucide-react";

interface JobCardProps {
  job: JobWithItems;
}

export function JobCard({ job }: JobCardProps) {
  const totalValue = job.lineItems?.reduce((sum, item) => {
    const quantity = parseFloat(item.quantity?.toString() || "0");
    const unitCost = item.costItems?.reduce((cSum, c) => cSum + parseFloat(c.unitCost?.toString() || "0"), 0) || 0;
    const markup = parseFloat(item.markup?.toString() || "0");
    const unitPrice = unitCost * (1 + markup / 100);
    return sum + (quantity * unitPrice);
  }, 0) || 0;

  const statusColors: Record<string, string> = {
    draft: "bg-slate-100 text-slate-600 border-slate-200",
    sent: "bg-blue-50 text-blue-600 border-blue-200",
    accepted: "bg-green-50 text-green-600 border-green-200",
    declined: "bg-red-50 text-red-600 border-red-200",
    "closed/lost": "bg-orange-50 text-orange-600 border-orange-200",
  };

  return (
    <Card className="group overflow-visible border-border/60 hover-elevate" data-testid={`card-job-${job.id}`}>
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start gap-4">
          <div>
            <CardTitle className="text-xl font-display font-bold text-foreground mb-1">
              {job.title}
            </CardTitle>
            <div className="flex items-center text-sm text-muted-foreground gap-2">
              <User className="h-3.5 w-3.5" />
              <span>{job.clientName}</span>
            </div>
          </div>
          <Badge
            variant="outline"
            className={`capitalize font-medium ${statusColors[job.status] || statusColors.draft}`}
          >
            {job.status === "closed/lost" ? "Closed / Lost" : job.status}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pb-3">
        <div className="grid grid-cols-2 gap-4 mt-2">
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Date</span>
            <div className="flex items-center gap-2 text-sm font-medium">
              <Calendar className="h-4 w-4 text-primary/70" />
              {format(new Date(job.createdAt || new Date()), "MMM d, yyyy")}
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Estimate</span>
            <div className="flex items-center gap-2 text-sm font-bold text-foreground">
              <DollarSign className="h-4 w-4 text-primary/70" />
              {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(totalValue)}
            </div>
          </div>
        </div>
      </CardContent>

      <CardFooter className="pt-3 border-t bg-muted/20">
        <Link href={`/jobs/${job.id}`} className="w-full">
          <Button variant="ghost" className="w-full justify-between" data-testid={`button-view-job-${job.id}`}>
            View Details
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
}
