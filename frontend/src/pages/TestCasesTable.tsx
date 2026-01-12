import { useState, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, ArrowUpDown, CheckCircle2, XCircle, Play, Filter, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  userFlows,
  networks,
  deviceConfigurations,
  businessUnits,
  type UserFlow,
  type Network,
  type DeviceConfiguration,
} from "@/data/testData";

// Employee counts for calculating users in bucket
const employeeCounts: Record<string, number> = {
  "Engineering": 312,
  "Sales": 187,
  "Customer Support": 145,
  "Marketing": 78,
  "Finance": 64,
  "Security": 50,
  "Productivity": 786, // All employees for standard flows
};

// Failed flow IDs for tr-001
const failedFlowIds = ["eng-5", "eng-13", "sales-5"];

// Generate all test case combinations
interface TestCase {
  id: string;
  flowId: string;
  flowName: string;
  priority: "High" | "Medium" | "Low";
  businessUnit: string;
  networkId: string;
  networkName: string;
  deviceId: string;
  deviceName: string;
  usersInBucket: number;
  passed: boolean;
}

type SortField = "flowName" | "priority" | "businessUnit" | "networkName" | "deviceName" | "usersInBucket" | "passed";
type SortDirection = "asc" | "desc";

const priorityOrder = { High: 0, Medium: 1, Low: 2 };

const TestCasesTable = () => {
  const { id: testRunId } = useParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [businessUnitFilter, setBusinessUnitFilter] = useState<string>("all");
  const [resultFilter, setResultFilter] = useState<string>("all");
  const [sortField, setSortField] = useState<SortField>("flowName");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  // Generate test cases (limited sample for performance)
  const allTestCases = useMemo(() => {
    const cases: TestCase[] = [];

    // For demo, generate a subset of combinations
    const sampleNetworks = networks.slice(0, 6);
    const sampleDevices = deviceConfigurations.slice(0, 8);

    userFlows.forEach((flow) => {
      sampleNetworks.forEach((network) => {
        sampleDevices.forEach((device) => {
          const isFailed = failedFlowIds.includes(flow.id) &&
            (network.type === "restricted" || network.type === "wifi");

          cases.push({
            id: `${flow.id}-${network.id}-${device.id}`,
            flowId: flow.id,
            flowName: flow.name,
            priority: flow.priority,
            businessUnit: flow.businessUnit,
            networkId: network.id,
            networkName: network.name,
            deviceId: device.id,
            deviceName: device.name,
            usersInBucket: employeeCounts[flow.businessUnit] || 50,
            passed: !isFailed,
          });
        });
      });
    });

    return cases;
  }, []);

  // Filter and sort test cases
  const filteredAndSortedCases = useMemo(() => {
    let filtered = allTestCases;

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (tc) =>
          tc.flowName.toLowerCase().includes(query) ||
          tc.businessUnit.toLowerCase().includes(query) ||
          tc.networkName.toLowerCase().includes(query) ||
          tc.deviceName.toLowerCase().includes(query)
      );
    }

    // Priority filter
    if (priorityFilter !== "all") {
      filtered = filtered.filter((tc) => tc.priority === priorityFilter);
    }

    // Business unit filter
    if (businessUnitFilter !== "all") {
      filtered = filtered.filter((tc) => tc.businessUnit === businessUnitFilter);
    }

    // Result filter
    if (resultFilter !== "all") {
      const passedFilter = resultFilter === "passed";
      filtered = filtered.filter((tc) => tc.passed === passedFilter);
    }

    // Sort
    filtered.sort((a, b) => {
      let comparison = 0;

      switch (sortField) {
        case "flowName":
          comparison = a.flowName.localeCompare(b.flowName);
          break;
        case "priority":
          comparison = priorityOrder[a.priority] - priorityOrder[b.priority];
          break;
        case "businessUnit":
          comparison = a.businessUnit.localeCompare(b.businessUnit);
          break;
        case "networkName":
          comparison = a.networkName.localeCompare(b.networkName);
          break;
        case "deviceName":
          comparison = a.deviceName.localeCompare(b.deviceName);
          break;
        case "usersInBucket":
          comparison = a.usersInBucket - b.usersInBucket;
          break;
        case "passed":
          comparison = (a.passed ? 1 : 0) - (b.passed ? 1 : 0);
          break;
      }

      return sortDirection === "asc" ? comparison : -comparison;
    });

    return filtered;
  }, [allTestCases, searchQuery, priorityFilter, businessUnitFilter, resultFilter, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const clearFilters = () => {
    setSearchQuery("");
    setPriorityFilter("all");
    setBusinessUnitFilter("all");
    setResultFilter("all");
  };

  const hasActiveFilters = searchQuery || priorityFilter !== "all" || businessUnitFilter !== "all" || resultFilter !== "all";

  const SortableHeader = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-3 h-8 data-[state=open]:bg-accent"
      onClick={() => handleSort(field)}
    >
      {children}
      <ArrowUpDown className="ml-2 h-4 w-4" />
    </Button>
  );

  const priorityColors = {
    High: "bg-destructive/10 text-destructive border-destructive/20",
    Medium: "bg-warning/10 text-warning border-warning/20",
    Low: "bg-muted text-muted-foreground border-border",
  };

  // Get unique business units for filter
  const allBusinessUnits = [...new Set(allTestCases.map(tc => tc.businessUnit))];

  return (
    <div className="p-8">
      {/* Back Link */}
      <Link
        to={`/test-results/${testRunId}`}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Test Results
      </Link>

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-foreground">All Test Cases</h1>
        <p className="text-muted-foreground mt-1">
          {filteredAndSortedCases.length.toLocaleString()} of {allTestCases.length.toLocaleString()} test cases
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 mb-6">
        <div className="flex-1 min-w-[200px] max-w-sm">
          <Input
            placeholder="Search flows, networks, devices..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-9"
          />
        </div>

        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-[140px] h-9">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            <SelectItem value="High">High</SelectItem>
            <SelectItem value="Medium">Medium</SelectItem>
            <SelectItem value="Low">Low</SelectItem>
          </SelectContent>
        </Select>

        <Select value={businessUnitFilter} onValueChange={setBusinessUnitFilter}>
          <SelectTrigger className="w-[180px] h-9">
            <SelectValue placeholder="Business Unit" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Business Units</SelectItem>
            {allBusinessUnits.map((bu) => (
              <SelectItem key={bu} value={bu}>{bu}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={resultFilter} onValueChange={setResultFilter}>
          <SelectTrigger className="w-[130px] h-9">
            <SelectValue placeholder="Result" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Results</SelectItem>
            <SelectItem value="passed">Passed</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
          </SelectContent>
        </Select>

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1.5">
            <X className="w-4 h-4" />
            Clear filters
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[280px]">
                <SortableHeader field="flowName">User Flow</SortableHeader>
              </TableHead>
              <TableHead className="w-[100px]">
                <SortableHeader field="priority">Priority</SortableHeader>
              </TableHead>
              <TableHead className="w-[150px]">
                <SortableHeader field="businessUnit">Business Unit</SortableHeader>
              </TableHead>
              <TableHead className="w-[150px]">
                <SortableHeader field="networkName">Network</SortableHeader>
              </TableHead>
              <TableHead className="w-[180px]">
                <SortableHeader field="deviceName">Device</SortableHeader>
              </TableHead>
              <TableHead className="w-[100px] text-right">
                <SortableHeader field="usersInBucket">Users</SortableHeader>
              </TableHead>
              <TableHead className="w-[100px]">
                <SortableHeader field="passed">Result</SortableHeader>
              </TableHead>
              <TableHead className="w-[80px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredAndSortedCases.slice(0, 100).map((testCase) => (
              <TableRow key={testCase.id} className={cn(!testCase.passed && "bg-destructive/5")}>
                <TableCell className="font-medium">
                  <span className="truncate block max-w-[260px]" title={testCase.flowName}>
                    {testCase.flowName}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={priorityColors[testCase.priority]}>
                    {testCase.priority}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">{testCase.businessUnit}</TableCell>
                <TableCell className="text-muted-foreground">{testCase.networkName}</TableCell>
                <TableCell>
                  <span className="truncate block max-w-[160px] text-muted-foreground" title={testCase.deviceName}>
                    {testCase.deviceName}
                  </span>
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {testCase.usersInBucket}
                </TableCell>
                <TableCell>
                  {testCase.passed ? (
                    <div className="flex items-center gap-1.5 text-success">
                      <CheckCircle2 className="w-4 h-4" />
                      <span className="text-sm">Passed</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-destructive">
                      <XCircle className="w-4 h-4" />
                      <span className="text-sm">Failed</span>
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  <Button variant="ghost" size="sm" className="gap-1">
                    <Play className="w-3.5 h-3.5" />
                    Replay
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {filteredAndSortedCases.length > 100 && (
          <div className="p-4 text-center text-sm text-muted-foreground border-t">
            Showing first 100 of {filteredAndSortedCases.length.toLocaleString()} results. Use filters to narrow down.
          </div>
        )}

        {filteredAndSortedCases.length === 0 && (
          <div className="p-8 text-center text-muted-foreground">
            No test cases match your filters.
          </div>
        )}
      </div>
    </div>
  );
};

export default TestCasesTable;
