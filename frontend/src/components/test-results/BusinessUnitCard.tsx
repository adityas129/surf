import { useState } from "react";
import {
  CheckCircle2,
  XCircle,
  ChevronRight,
  Users,
  Wifi,
  Monitor,
  FileText,
  ChevronDown,
  Code2,
  TrendingUp,
  Headphones,
  Megaphone,
  DollarSign
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { FailedFlow } from "@/pages/TestResults";
import {
  userFlows,
  networks as allNetworks,
  deviceConfigurations,
  type Priority,
} from "@/data/testData";

interface TestResultFlow {
  id: string;
  name: string;
  passed: boolean;
  priority: Priority;
  failureInfo?: {
    device: string;
    network: string;
    reason: string;
  };
}

interface BusinessUnitCardProps {
  id: string;
  name: string;
  failedFlowIds: string[];
  onFlowClick: (flow: FailedFlow) => void;
}

// Icon mapping for business units
const businessUnitIcons: Record<string, React.ElementType> = {
  "Engineering": Code2,
  "Sales": TrendingUp,
  "Customer Support": Headphones,
  "Marketing": Megaphone,
  "Finance": DollarSign,
};

// Get flows for a specific business unit from testData
function getFlowsForBusinessUnit(businessUnitId: string, failedFlowIds: string[]): TestResultFlow[] {
  const businessUnitMap: Record<string, string> = {
    "Engineering": "Engineering",
    "Sales": "Sales",
    "Customer Support": "Customer Support",
    "Marketing": "Marketing",
    "Finance": "Finance",
  };

  const targetUnit = businessUnitMap[businessUnitId];
  if (!targetUnit) return [];

  const flows = userFlows
    .filter(flow => flow.businessUnit === targetUnit && !flow.isStandard)
    .map(flow => ({
      id: flow.id,
      name: flow.name,
      passed: !failedFlowIds.includes(flow.id),
      priority: flow.priority,
      failureInfo: failedFlowIds.includes(flow.id) ? getFailureInfo(flow.id) : undefined,
    }));

  // Sort to show failed flows first, then by priority
  return flows.sort((a, b) => {
    // Failed flows first
    if (!a.passed && b.passed) return -1;
    if (a.passed && !b.passed) return 1;
    // Then by priority (High > Medium > Low)
    const priorityOrder = { High: 0, Medium: 1, Low: 2 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });
}

// Mock failure info for specific failed flows
function getFailureInfo(flowId: string): { device: string; network: string; reason: string } {
  const failureReasons: Record<string, { device: string; network: string; reason: string }> = {
    "eng-5": {
      device: "Windows 11 23H2 - ThinkPad T14",
      network: "IPv6-Only Network",
      reason: "SSH tunnel establishment failed. The IPv6-only network configuration caused a connection timeout when attempting to establish a secure tunnel to the staging database. The database endpoint does not have IPv6 support enabled.",
    },
    "eng-13": {
      device: "macOS Sonoma 14.3 - MacBook Pro M3",
      network: "Airplane Wi-Fi",
      reason: "Remote session connection dropped due to high latency. The airplane Wi-Fi network's packet loss rate exceeded 15%, causing the Datadog live tail session to disconnect repeatedly during the debug operation.",
    },
    "sales-5": {
      device: "Windows 11 23H2 - Dell XPS 15",
      network: "Hotel Wi-Fi",
      reason: "IPv6 DNS resolution failure when accessing Salesforce. The hotel Wi-Fi network's captive portal interfered with the IPv6-only connection attempt, preventing proper DNS resolution for salesforce.com endpoints.",
    },
  };

  return failureReasons[flowId] || {
    device: "Unknown Device",
    network: "Unknown Network",
    reason: "Test case failed with an unexpected error.",
  };
}

// Get network count based on all networks in testData
const networkCount = allNetworks.length;

// Get device count based on all device configurations in testData
const deviceCount = deviceConfigurations.length;

// Employee counts for each business unit
const employeeCounts: Record<string, number> = {
  "Engineering": 312,
  "Sales": 187,
  "Customer Support": 145,
  "Marketing": 78,
  "Finance": 64,
};

export function BusinessUnitCard({ id, name, failedFlowIds, onFlowClick }: BusinessUnitCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  const flows = getFlowsForBusinessUnit(name, failedFlowIds);
  const failedFlows = flows.filter(f => !f.passed).length;
  const passedFlows = flows.filter(f => f.passed).length;
  const hasFailures = failedFlows > 0;
  const employeeCount = employeeCounts[name] || 100;
  const passRate = flows.length > 0 ? ((passedFlows / flows.length) * 100).toFixed(1) : "100";

  // Calculate test cases (flows × networks × devices sample)
  const testCases = flows.length * 18 * 33;

  // Display flows: show up to 3, prioritizing failed flows (already sorted)
  const displayFlows = expanded ? flows : flows.slice(0, 3);

  // Get icon for this business unit
  const Icon = businessUnitIcons[name] || Code2;

  const handleFailedFlowClick = (flow: TestResultFlow) => {
    if (!flow.passed && flow.failureInfo) {
      setDialogOpen(false);
      onFlowClick({
        id: flow.id,
        name: flow.name,
        businessUnit: name,
        failureReason: flow.failureInfo.reason,
        device: flow.failureInfo.device,
        network: flow.failureInfo.network,
        timestamp: "Jan 10, 2026 at 2:34:22 PM",
      });
    }
  };

  return (
    <>
      <Card
        className={cn(
          "transition-all cursor-pointer hover:border-primary/50",
          hasFailures && "border-destructive/30 hover:border-destructive/50"
        )}
        onClick={() => setDialogOpen(true)}
      >
        <CardContent className="p-4">
          {/* Header with icon, name, and users */}
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-lg bg-muted/50">
              <Icon className="w-5 h-5 text-muted-foreground" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">{name}</h3>
              <p className="text-xs text-muted-foreground">{employeeCount} users</p>
            </div>
          </div>

          {/* Metrics row */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col items-center p-3 rounded-lg bg-muted/30">
              <span className="text-2xl font-bold">{testCases.toLocaleString()}</span>
              <div className="flex items-center gap-1.5 text-muted-foreground text-xs mt-1">
                <FileText className="w-3.5 h-3.5" />
                <span>Test Cases</span>
              </div>
            </div>
            <div className={cn(
              "flex flex-col items-center p-3 rounded-lg",
              hasFailures ? "bg-destructive/10" : "bg-success/10"
            )}>
              <span className={cn(
                "text-2xl font-bold",
                hasFailures ? "text-destructive" : "text-success"
              )}>{failedFlows}</span>
              <div className={cn(
                "flex items-center gap-1.5 text-xs mt-1",
                hasFailures ? "text-destructive/80" : "text-success/80"
              )}>
                <XCircle className="w-3.5 h-3.5" />
                <span>Failed Flows</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Modal Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-muted/50">
                <Icon className="w-5 h-5 text-muted-foreground" />
              </div>
              <div className="flex-1">
                <DialogTitle>{name}</DialogTitle>
                <p className="text-sm text-muted-foreground">{employeeCount} users</p>
              </div>
              {hasFailures ? (
                <Badge variant="destructive" className="gap-1">
                  <XCircle className="w-3 h-3" />
                  {failedFlows} failed
                </Badge>
              ) : (
                <Badge className="gap-1 bg-success/10 text-success border-success/20">
                  <CheckCircle2 className="w-3 h-3" />
                  All passed
                </Badge>
              )}
            </div>
          </DialogHeader>

          {/* Test Cases Calculation */}
          <div className="py-4 border-b border-border">
            <div className="flex items-center justify-center gap-2 text-sm">
              <div className="flex flex-col items-center justify-center px-3 text-center">
                <span className="text-lg font-bold">{flows.length}</span>
                <span className="text-xs text-muted-foreground">User Flows</span>
              </div>
              <span className="text-muted-foreground text-lg">×</span>
              <div className="flex flex-col items-center justify-center px-3 text-center">
                <span className="text-lg font-bold">{networkCount}</span>
                <span className="text-xs text-muted-foreground">Networks</span>
              </div>
              <span className="text-muted-foreground text-lg">×</span>
              <div className="flex flex-col items-center justify-center px-3 text-center">
                <span className="text-lg font-bold">{deviceCount}</span>
                <span className="text-xs text-muted-foreground">Devices</span>
              </div>
              <span className="text-muted-foreground text-lg">=</span>
              <div className="flex flex-col items-center justify-center px-3 py-2 rounded-lg bg-primary/10 text-center">
                <span className="text-lg font-bold text-primary">{testCases.toLocaleString()}</span>
                <span className="text-xs text-primary/80">Test Cases</span>
              </div>
            </div>
          </div>

          {/* User Flows Preview */}
          <div>
            <div className="text-xs font-medium text-muted-foreground mb-2">
              User Flows ({passedFlows}/{flows.length} passed)
            </div>
            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {displayFlows.map((flow) => (
                <button
                  key={flow.id}
                  onClick={() => handleFailedFlowClick(flow)}
                  disabled={flow.passed}
                  className={cn(
                    "w-full flex items-center gap-2 p-2 rounded-md text-left text-sm transition-colors",
                    flow.passed
                      ? "text-foreground cursor-default"
                      : "text-destructive bg-destructive/5 hover:bg-destructive/10 cursor-pointer"
                  )}
                >
                  {flow.passed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-success flex-shrink-0" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-destructive flex-shrink-0" />
                  )}
                  <span className="truncate flex-1">{flow.name}</span>
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                    {flow.priority}
                  </Badge>
                  {!flow.passed && (
                    <ChevronRight className="w-3.5 h-3.5 text-destructive" />
                  )}
                </button>
              ))}
            </div>
            {flows.length > 3 && (
              <button
                onClick={() => setExpanded(!expanded)}
                className="flex items-center gap-1 text-xs text-primary hover:underline mt-2"
              >
                <ChevronDown className={cn(
                  "w-3 h-3 transition-transform",
                  expanded && "rotate-180"
                )} />
                {expanded ? "Show less" : `+${flows.length - 3} more flows`}
              </button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
