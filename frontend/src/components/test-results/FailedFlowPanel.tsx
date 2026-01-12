import { ExternalLink, Sparkles, Monitor, Wifi, Clock } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { FailedFlow } from "@/pages/TestResults";

interface FailedFlowPanelProps {
  flow: FailedFlow | null;
  onClose: () => void;
}

export function FailedFlowPanel({ flow, onClose }: FailedFlowPanelProps) {
  if (!flow) return null;

  return (
    <Sheet open={!!flow} onOpenChange={onClose}>
      <SheetContent className="sm:max-w-lg">
        <SheetHeader>
          <div className="flex items-start gap-2">
            <Badge variant="destructive" className="mt-0.5">Failed</Badge>
          </div>
          <SheetTitle className="text-left">{flow.name}</SheetTitle>
          <SheetDescription className="text-left">
            {flow.businessUnit} · {flow.timestamp}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Failure Details */}
          <div>
            <h4 className="text-sm font-medium text-foreground mb-2">Failure Reason</h4>
            <div className="p-4 bg-destructive/5 border border-destructive/20 rounded-lg">
              <p className="text-sm text-destructive">{flow.failureReason}</p>
            </div>
          </div>

          {/* Context */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 bg-muted rounded-lg">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Monitor className="w-4 h-4" />
                <span className="text-xs font-medium">Device</span>
              </div>
              <p className="text-sm font-medium">{flow.device}</p>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Wifi className="w-4 h-4" />
                <span className="text-xs font-medium">Network</span>
              </div>
              <p className="text-sm font-medium">{flow.network}</p>
            </div>
          </div>

          {/* Session Replay */}
          <div>
            <h4 className="text-sm font-medium text-foreground mb-2">Session Replay</h4>
            <Button variant="outline" className="w-full justify-between">
              <span>View session recording</span>
              <ExternalLink className="w-4 h-4" />
            </Button>
          </div>

          {/* AI Analysis */}
          <div className="pt-4 border-t border-border">
            <Button className="w-full gap-2" size="lg">
              <Sparkles className="w-4 h-4" />
              AI Analyze & Recommend Fix
            </Button>
            <p className="text-xs text-muted-foreground text-center mt-2">
              Get AI-powered root cause analysis and remediation steps
            </p>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
