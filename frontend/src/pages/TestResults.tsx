import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { FailedFlowsCard } from "@/components/test-results/FailedFlowsCard";
import { StandardTestsCard } from "@/components/test-results/StandardTestsCard";
import { LeadershipCard } from "@/components/test-results/LeadershipCard";
import { BusinessUnitCard } from "@/components/test-results/BusinessUnitCard";
import { FailedFlowPanel } from "@/components/test-results/FailedFlowPanel";
import {
  userFlows,
  businessUnits as allBusinessUnits,
  networks,
  deviceConfigurations,
} from "@/data/testData";

// Calculate total flows for business units (excluding standard flows)
const totalBusinessUnitFlows = userFlows.filter(f => !f.isStandard).length;
const totalStandardFlows = userFlows.filter(f => f.isStandard).length;
const totalFlows = userFlows.length;

// Employee counts for calculating user impact
const employeeCounts: Record<string, number> = {
  "Engineering": 312,
  "Sales": 187,
  "Customer Support": 145,
  "Marketing": 78,
  "Finance": 64,
};
const totalEmployees = Object.values(employeeCounts).reduce((sum, count) => sum + count, 0);

// Failed flow IDs for the Windows 11 test (tr-001): 2 engineering, 1 sales = 3 total
const failedFlowsForTr001: Record<string, string[]> = {
  "Engineering": ["eng-5", "eng-13"], // Connect to staging DB via SSH, Debug production issue
  "Sales": ["sales-5"], // Access Salesforce from IPv6-only network
  "Customer Support": [],
  "Marketing": [],
  "Finance": [],
};

// Detailed failed flow information for the card
const failedFlowDetails = [
  {
    id: "eng-5",
    name: "Connect to staging database via SSH tunnel",
    businessUnit: "Engineering",
    priority: "High" as const,
    usersImpacted: employeeCounts["Engineering"],
    device: "Windows 11 23H2 - ThinkPad T14",
    network: "IPv6-Only Network",
    failureReason: "SSH tunnel establishment failed. The IPv6-only network configuration caused a connection timeout when attempting to establish a secure tunnel to the staging database. The database endpoint does not have IPv6 support enabled.",
    timestamp: "Jan 10, 2026 at 2:34:22 PM",
  },
  {
    id: "eng-13",
    name: "Debug production issue via remote session",
    businessUnit: "Engineering",
    priority: "High" as const,
    usersImpacted: employeeCounts["Engineering"],
    device: "macOS Sonoma 14.3 - MacBook Pro M3",
    network: "Airplane Wi-Fi",
    failureReason: "Remote session connection dropped due to high latency. The airplane Wi-Fi network's packet loss rate exceeded 15%, causing the Datadog live tail session to disconnect repeatedly during the debug operation.",
    timestamp: "Jan 10, 2026 at 2:41:15 PM",
  },
  {
    id: "sales-5",
    name: "Access Salesforce from IPv6-only network",
    businessUnit: "Sales",
    priority: "Medium" as const,
    usersImpacted: employeeCounts["Sales"],
    device: "Windows 11 23H2 - Dell XPS 15",
    network: "Hotel Wi-Fi",
    failureReason: "IPv6 DNS resolution failure when accessing Salesforce. The hotel Wi-Fi network's captive portal interfered with the IPv6-only connection attempt, preventing proper DNS resolution for salesforce.com endpoints.",
    timestamp: "Jan 10, 2026 at 2:38:47 PM",
  },
];

// No failures for tr-002 (Security Patch)
const failedFlowsForTr002: Record<string, string[]> = {
  "Engineering": [],
  "Sales": [],
  "Customer Support": [],
  "Marketing": [],
  "Finance": [],
};

// Calculate stats for each test run
const testRunData: Record<string, {
  name: string;
  passRate: number;
  failedFlows: number;
  totalTests: number;
  failedFlowsByUnit: Record<string, string[]>;
}> = {
  "tr-001": {
    name: "Windows 11 24H2 Rollout",
    failedFlows: 3, // 2 engineering + 1 sales
    totalTests: totalFlows * networks.length * deviceConfigurations.length, // flows × networks × devices
    passRate: 98, // ~2% failure
    failedFlowsByUnit: failedFlowsForTr001,
  },
  "tr-002": {
    name: "Security Patch KB5034441",
    failedFlows: 0,
    totalTests: totalFlows * networks.length * deviceConfigurations.length,
    passRate: 100,
    failedFlowsByUnit: failedFlowsForTr002,
  },
};

export interface FailedFlow {
  id: string;
  name: string;
  businessUnit: string;
  failureReason: string;
  device: string;
  network: string;
  timestamp: string;
}

const TestResults = () => {
  const { id } = useParams();
  const [selectedFlow, setSelectedFlow] = useState<FailedFlow | null>(null);

  const data = testRunData[id as keyof typeof testRunData] || testRunData["tr-001"];
  const hasFailures = data.failedFlows > 0;

  // Calculate total test cases (user flows × networks × devices)
  const totalTestCases = totalFlows * networks.length * deviceConfigurations.length;
  const displayTestCount = totalTestCases > 100000
    ? `${Math.round(totalTestCases / 1000)}K`
    : totalTestCases.toLocaleString();

  // Calculate users impacted (sum of employees in affected business units)
  const impactedUsers = Object.entries(data.failedFlowsByUnit)
    .filter(([_, flowIds]) => flowIds.length > 0)
    .reduce((sum, [unit]) => sum + (employeeCounts[unit] || 0), 0);
  const usersImpactedPercent = Math.round((impactedUsers / totalEmployees) * 100);

  return (
    <div className="p-8">
      {/* Back Link */}
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </Link>

      {/* Top Summary Bar */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-foreground">{data.name}</h1>

        {hasFailures ? (
          // With failures: Failed User Flows, Users Impacted %, Total Test Cases
          <div className="grid grid-cols-3 gap-4 mt-6">
            {/* Failed User Flows */}
            <Card className="border-2 border-destructive/30 bg-destructive/5">
              <CardContent className="pt-6 text-center">
                <div className="text-4xl font-bold text-destructive">
                  {data.failedFlows}
                </div>
                <div className="text-sm text-muted-foreground mt-1">Failed User Flows</div>
              </CardContent>
            </Card>

            {/* Users Impacted */}
            <Card className="border-2 border-destructive/30 bg-destructive/5">
              <CardContent className="pt-6 text-center">
                <div className="text-4xl font-bold text-destructive">
                  {usersImpactedPercent}%
                </div>
                <div className="text-sm text-muted-foreground mt-1">Users Impacted</div>
              </CardContent>
            </Card>

            {/* Total Test Cases */}
            <Link to={`/test-results/${id}/cases`}>
              <Card className="border-2 border-border hover:border-primary/30 cursor-pointer transition-colors">
                <CardContent className="pt-6 text-center">
                  <div className="text-4xl font-bold text-foreground">{displayTestCount}</div>
                  <div className="text-sm text-muted-foreground mt-1">Total Test Cases</div>
                </CardContent>
              </Card>
            </Link>
          </div>
        ) : (
          // No failures: 100% Success Rate, Total Test Cases
          <div className="grid grid-cols-2 gap-4 mt-6">
            {/* Success Rate */}
            <Card className="border-2 border-success/30 bg-success/5">
              <CardContent className="pt-6 text-center">
                <div className="text-4xl font-bold text-success">100%</div>
                <div className="text-sm text-muted-foreground mt-1">Success Rate</div>
              </CardContent>
            </Card>

            {/* Total Test Cases */}
            <Link to={`/test-results/${id}/cases`}>
              <Card className="border-2 border-border hover:border-primary/30 cursor-pointer transition-colors">
                <CardContent className="pt-6 text-center">
                  <div className="text-4xl font-bold text-foreground">{displayTestCount}</div>
                  <div className="text-sm text-muted-foreground mt-1">Total Test Cases</div>
                </CardContent>
              </Card>
            </Link>
          </div>
        )}

        {/* Rollout Readiness Signal - Only show for 100% pass rate */}
        {data.passRate === 100 && (
          <div className="mt-4 p-4 rounded-lg flex items-center justify-between bg-success/10">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-success" />
              <div>
                <p className="font-semibold text-success">Ready for Rollout</p>
                <p className="text-sm text-muted-foreground">
                  All user flows completed successfully across all configurations.
                </p>
              </div>
            </div>
            <Button className="bg-success hover:bg-success/90 text-success-foreground">
              Approve Rollout
            </Button>
          </div>
        )}
      </div>

      {/* Cards Grid */}
      <div className="space-y-6">
        {/* Failed Flows Card - Only show if there are failures */}
        {hasFailures && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-foreground">Failed User Flows</h2>
            <FailedFlowsCard
              failedFlows={failedFlowDetails}
              onFlowClick={(flow) => setSelectedFlow(flow)}
            />
          </div>
        )}

        {/* Standard Tests - Full Width */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Standard Tests</h2>
          <StandardTestsCard />
        </div>

        {/* Business Unit Cards */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Business Units</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {allBusinessUnits.map((bu) => (
              <BusinessUnitCard
                key={bu.id}
                id={bu.id}
                name={bu.label}
                failedFlowIds={data.failedFlowsByUnit[bu.label] || []}
                onFlowClick={(flow) => setSelectedFlow(flow)}
              />
            ))}
          </div>
        </div>

        {/* Executive Coverage */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Executive Coverage</h2>
          <LeadershipCard />
        </div>
      </div>

      {/* Failed Flow Side Panel */}
      <FailedFlowPanel
        flow={selectedFlow}
        onClose={() => setSelectedFlow(null)}
      />
    </div>
  );
};

export default TestResults;
