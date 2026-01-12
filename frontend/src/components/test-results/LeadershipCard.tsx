import { useState } from "react";
import { CheckCircle2, XCircle, ChevronRight, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface Leader {
  id: string;
  name: string;
  title: string;
  passed: boolean;
  flows: { name: string; passed: boolean }[];
}

const leaders: Leader[] = [
  { 
    id: "l1", 
    name: "Nikesh Arora", 
    title: "CEO", 
    passed: true,
    flows: [
      { name: "Access executive dashboard", passed: true },
      { name: "Join board meeting via Zoom", passed: true },
      { name: "Review confidential documents", passed: true },
      { name: "Send encrypted emails", passed: true },
    ]
  },
  { 
    id: "l2", 
    name: "John Smith", 
    title: "SVP, Engineering", 
    passed: true,
    flows: [
      { name: "Access GitHub Enterprise", passed: true },
      { name: "Review pull requests", passed: true },
      { name: "Access AWS console", passed: true },
      { name: "Run deployment pipelines", passed: true },
    ]
  },
  { 
    id: "l3", 
    name: "Sarah Chen", 
    title: "CFO", 
    passed: true,
    flows: [
      { name: "Access financial systems", passed: true },
      { name: "Run Workday reports", passed: true },
      { name: "Access banking portals", passed: true },
    ]
  },
  { 
    id: "l4", 
    name: "Michael Ross", 
    title: "CTO", 
    passed: true,
    flows: [
      { name: "Access infrastructure dashboards", passed: true },
      { name: "Review security alerts", passed: true },
    ]
  },
  { 
    id: "l5", 
    name: "Emily Zhang", 
    title: "VP, Product", 
    passed: true,
    flows: [
      { name: "Access Figma", passed: true },
      { name: "Run user analytics", passed: true },
    ]
  },
];

export function LeadershipCard() {
  const [selectedLeader, setSelectedLeader] = useState<Leader | null>(null);
  const [showAll, setShowAll] = useState(false);

  const allPassed = leaders.every(l => l.passed);
  const displayLeaders = showAll ? leaders : leaders.slice(0, 3);

  return (
    <>
      <div className="space-y-2">
        {displayLeaders.map((leader) => (
            <button
              key={leader.id}
              onClick={() => setSelectedLeader(leader)}
              className="w-full flex items-center justify-between p-3 rounded-lg border border-border hover:border-primary/30 hover:bg-accent/50 transition-colors text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                  <User className="w-4 h-4 text-muted-foreground" />
                </div>
                <div>
                  <p className="font-medium text-sm">{leader.name}</p>
                  <p className="text-xs text-muted-foreground">{leader.title}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {leader.passed ? (
                  <CheckCircle2 className="w-5 h-5 text-success" />
                ) : (
                  <XCircle className="w-5 h-5 text-destructive" />
                )}
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </div>
            </button>
          ))}

        {!showAll && leaders.length > 3 && (
          <Button
            variant="ghost"
            size="sm"
            className="w-full mt-2"
            onClick={() => setShowAll(true)}
          >
            View all {leaders.length} leaders
          </Button>
        )}
      </div>

      {/* Leader Detail Sheet */}
      <Sheet open={!!selectedLeader} onOpenChange={() => setSelectedLeader(null)}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                <User className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <div>{selectedLeader?.name}</div>
                <div className="text-sm font-normal text-muted-foreground">
                  {selectedLeader?.title}
                </div>
              </div>
            </SheetTitle>
            <SheetDescription>
              User flow validation results
            </SheetDescription>
          </SheetHeader>
          <div className="mt-6 space-y-2">
            {selectedLeader?.flows.map((flow, i) => (
              <div 
                key={i}
                className={cn(
                  "flex items-center gap-2 p-3 rounded-lg border",
                  flow.passed ? "border-border" : "border-destructive/30 bg-destructive/5"
                )}
              >
                {flow.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-destructive flex-shrink-0" />
                )}
                <span className="text-sm">{flow.name}</span>
              </div>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
