import { Clock, Calendar, CheckCircle2, Loader2, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface TestRun {
  id: string;
  name: string;
  date: string;
  status: "complete" | "running";
  duration: string;
  casesFailed: number;
  casesTotal: number;
}

const testRuns: TestRun[] = [
  {
    id: "tr-001",
    name: "Windows 11 24H2 Rollout",
    date: "Jan 10, 2026 at 2:34 PM",
    status: "complete",
    duration: "38m 22s",
    casesFailed: 8,
    casesTotal: 412,
  },
  {
    id: "tr-002",
    name: "Security Patch KB5034441",
    date: "Jan 9, 2026 at 10:15 AM",
    status: "complete",
    duration: "45m 11s",
    casesFailed: 0,
    casesTotal: 389,
  },
];

const statusConfig = {
  complete: {
    label: "Complete",
    icon: CheckCircle2,
    className: "bg-success/10 text-success border-success/20",
  },
  running: {
    label: "Running",
    icon: Loader2,
    className: "bg-primary/10 text-primary border-primary/20",
  },
};

const Dashboard = () => {
  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          View all your past test runs and validation results.
        </p>
      </div>

      {/* Test Runs List */}
      <div className="space-y-4">
        {testRuns.map((run) => {
          const status = statusConfig[run.status];
          const StatusIcon = status.icon;
          const passRate = Math.round(((run.casesTotal - run.casesFailed) / run.casesTotal) * 100);

          return (
            <Card key={run.id} className="hover:border-primary/30 transition-colors">
              <CardContent className="p-5">
                <div className="flex items-center justify-between gap-4">
                  {/* Left: Name & Date */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-foreground truncate">{run.name}</h3>
                    <div className="flex items-center gap-4 mt-1.5 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        {run.date}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        {run.duration}
                      </span>
                    </div>
                  </div>

                  {/* Center: Status & Results */}
                  <div className="flex items-center gap-8">
                    <Badge 
                      variant="outline" 
                      className={cn("gap-1.5 px-3 py-1", status.className)}
                    >
                      <StatusIcon className={cn(
                        "w-3.5 h-3.5",
                        run.status === "running" && "animate-spin"
                      )} />
                      {status.label}
                    </Badge>

                    {/* Results - Pass Rate Big */}
                    <div className="text-right min-w-[120px]">
                      <div className={cn(
                        "text-2xl font-bold",
                        passRate === 100 ? "text-success" : "text-destructive"
                      )}>
                        {passRate}%
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {run.casesFailed} failed · {run.casesTotal} total
                      </div>
                    </div>
                  </div>

                  {/* Right: Action */}
                  <Link to={`/test-results/${run.id}`}>
                    <Button variant="ghost" size="sm" className="gap-1.5">
                      View Results
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default Dashboard;
