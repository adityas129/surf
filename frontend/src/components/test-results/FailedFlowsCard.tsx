import { Play, Sparkles, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { FailedFlow } from "@/pages/TestResults";

interface FailedFlowItem {
  id: string;
  name: string;
  businessUnit: string;
  priority: "High" | "Medium" | "Low";
  usersImpacted: number;
  device: string;
  network: string;
  failureReason: string;
  timestamp: string;
}

interface FailedFlowsCardProps {
  failedFlows: FailedFlowItem[];
  onFlowClick: (flow: FailedFlow) => void;
}

const priorityColors = {
  High: "bg-destructive/10 text-destructive border-destructive/20",
  Medium: "bg-warning/10 text-warning border-warning/20",
  Low: "bg-muted text-muted-foreground border-border",
};

export function FailedFlowsCard({ failedFlows, onFlowClick }: FailedFlowsCardProps) {
  if (failedFlows.length === 0) return null;

  const handleFlowClick = (flow: FailedFlowItem) => {
    onFlowClick({
      id: flow.id,
      name: flow.name,
      businessUnit: flow.businessUnit,
      failureReason: flow.failureReason,
      device: flow.device,
      network: flow.network,
      timestamp: flow.timestamp,
    });
  };

  return (
    <div className="space-y-3">
      {failedFlows.map((flow) => (
        <Card
          key={flow.id}
          className="border-destructive/30 hover:border-destructive/50 transition-colors"
        >
          <CardContent className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="font-medium text-foreground truncate">{flow.name}</h4>
                    <Badge variant="outline" className={priorityColors[flow.priority]}>
                      {flow.priority}
                    </Badge>
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-destructive/10 border border-destructive/20 text-xs font-semibold">
                      <Users className="w-3 h-3 text-destructive" />
                      <span className="text-destructive">{flow.usersImpacted} users impacted</span>
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {flow.businessUnit}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => handleFlowClick(flow)}
                  >
                    <Play className="w-3.5 h-3.5" />
                    Replay
                  </Button>
                  <Button
                    size="sm"
                    className="gap-1.5"
                    onClick={() => handleFlowClick(flow)}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    AI Analysis
                  </Button>
                </div>
              </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
