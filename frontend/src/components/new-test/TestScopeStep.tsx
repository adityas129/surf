import { useState, useMemo } from "react";
import { Briefcase, ChevronDown, Layers, Globe, Shield, Zap, Info, Users, Monitor, Wifi, Clock, Eye } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { ScopeData } from "@/pages/NewTest";
import { ParallelSetsChart } from "./ParallelSetsChart";
import {
  applications,
  networks,
  deviceConfigurations,
  userFlows,
  priorities,
  businessUnits,
  standardCategories,
  getFlowCountByBusinessUnit,
  calculateTestMetrics,
} from "@/data/testData";

interface TestScopeStepProps {
  data: ScopeData;
  onChange: (data: ScopeData) => void;
}

// Total counts for percentage calculations
const totalFlowCount = userFlows.length;
const totalDeviceCount = deviceConfigurations.length;
const totalNetworkCount = networks.length;
const totalBusinessUnitCount = businessUnits.length;

export function TestScopeStep({ data, onChange }: TestScopeStepProps) {
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const toggleArrayItem = (key: keyof ScopeData, item: string) => {
    const arr = data[key] as string[];
    onChange({
      ...data,
      [key]: arr.includes(item) ? arr.filter(i => i !== item) : [...arr, item],
    });
  };

  const toggleAllInCategory = (key: keyof ScopeData, items: string[]) => {
    const arr = data[key] as string[];
    const allSelected = items.every(item => arr.includes(item));

    if (allSelected) {
      onChange({
        ...data,
        [key]: arr.filter(i => !items.includes(i)),
      });
    } else {
      onChange({
        ...data,
        [key]: [...new Set([...arr, ...items])],
      });
    }
  };

  // Calculate metrics based on current scope
  const metrics = useMemo(() => {
    return calculateTestMetrics({
      priorities: data.priorities,
      applications: data.applications,
      businessUnits: data.businessUnits,
      standardCategories: data.standardUseCases,
      networks: data.networks,
      deviceConfigurations: deviceConfigurations.map(d => d.id),
    });
  }, [data]);

  // Get filtered data for the parallel sets chart
  const filteredData = useMemo(() => {
    const selectedBUs = new Set(data.businessUnits);
    const selectedStandard = new Set(data.standardUseCases);
    const selectedPriorities = new Set(data.priorities);

    const filteredFlows = userFlows.filter(flow => {
      if (!selectedPriorities.has(flow.priority)) return false;
      if (flow.isStandard) {
        return selectedStandard.has(flow.businessUnit);
      } else {
        return selectedBUs.has(flow.businessUnit);
      }
    });

    const selectedNetworkIds = new Set(data.networks);
    const filteredNetworks = networks.filter(n => selectedNetworkIds.has(n.id));

    return {
      userFlows: filteredFlows.map(f => ({
        id: f.id,
        name: f.name,
        businessUnit: f.businessUnit,
      })),
      devices: deviceConfigurations.map(d => ({
        id: d.id,
        name: d.name,
        os: d.os,
      })),
      networks: filteredNetworks.map(n => ({
        id: n.id,
        name: n.name,
        type: n.type,
      })),
    };
  }, [data]);

  // Get flow counts
  const businessUnitFlowCounts = useMemo(() => {
    return businessUnits.reduce((acc, bu) => {
      acc[bu.id] = getFlowCountByBusinessUnit(bu.id as any);
      return acc;
    }, {} as Record<string, number>);
  }, []);

  const standardCategoryFlowCounts = useMemo(() => {
    return standardCategories.reduce((acc, cat) => {
      acc[cat.id] = getFlowCountByBusinessUnit(cat.id as any);
      return acc;
    }, {} as Record<string, number>);
  }, []);

  // Calculate percentages
  const businessUnitPercent = Math.round((metrics.businessUnitCount / totalBusinessUnitCount) * 100);
  const flowPercent = Math.round((metrics.flowCount / totalFlowCount) * 100);
  const devicePercent = Math.round((metrics.deviceCount / totalDeviceCount) * 100);
  const networkPercent = Math.round((metrics.networkCount / totalNetworkCount) * 100);

  const formatTime = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = minutes / 60;
    if (hours >= 9) {
      return `~${Math.round(hours)}h`;
    }
    const wholeHours = Math.floor(hours);
    const mins = Math.round(minutes % 60);
    return mins > 0 ? `${wholeHours}h ${mins}m` : `${wholeHours}h`;
  };

  const totalCombinations = filteredData.userFlows.length * filteredData.devices.length * filteredData.networks.length;

  return (
    <TooltipProvider>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column - Scope Configuration */}
        <div className="space-y-6">
          {/* Test Scope Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground">Test Scope</h3>

            {/* User Flow Priority */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-2 block">User Flow Priority</label>
              <div className="flex flex-wrap gap-2">
                {priorities.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => toggleArrayItem("priorities", p.id)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg border text-sm font-medium transition-all",
                      data.priorities.includes(p.id)
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background border-border hover:border-primary/50"
                    )}
                  >
                    {p.label}
                    <span className="ml-1 opacity-70 text-xs">· {p.description}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Applications */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-medium text-muted-foreground">Applications</label>
                <button
                  onClick={() => toggleAllInCategory("applications", applications.map(a => a.id))}
                  className="text-xs text-primary hover:underline"
                >
                  {data.applications.length === applications.length ? "Deselect All" : "Select All"}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {applications.map((app) => (
                  <button
                    key={app.id}
                    onClick={() => toggleArrayItem("applications", app.id)}
                    className={cn(
                      "px-2.5 py-1 rounded-full border text-xs transition-all",
                      data.applications.includes(app.id)
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background border-border hover:border-primary/50"
                    )}
                  >
                    {app.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-border" />

          {/* Advanced Scope Controls */}
          <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
            <CollapsibleTrigger className="flex items-center gap-2 text-sm font-semibold text-foreground hover:text-primary transition-colors w-full justify-between py-1">
              <span>Advanced Scope</span>
              <ChevronDown className={cn("w-4 h-4 transition-transform", advancedOpen && "rotate-180")} />
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-6 pt-4">
              {/* Standard Use-Cases */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Layers className="w-4 h-4 text-muted-foreground" />
                  <label className="text-xs font-medium text-muted-foreground">Standard Use Cases</label>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {standardCategories.map((category) => {
                    const flowCount = standardCategoryFlowCounts[category.id];
                    const isSelected = data.standardUseCases.includes(category.id);
                    const Icon = category.id === "Security" ? Shield : Zap;

                    return (
                      <div
                        key={category.id}
                        onClick={() => toggleArrayItem("standardUseCases", category.id)}
                        className={cn(
                          "flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all",
                          isSelected
                            ? "bg-accent border-primary/30"
                            : "bg-background border-border hover:border-primary/50"
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <Checkbox checked={isSelected} />
                          <Icon className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm font-medium">{category.label}</span>
                        </div>
                        <Badge variant="secondary" className="text-xs">{flowCount}</Badge>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Business Units */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-muted-foreground" />
                    <label className="text-xs font-medium text-muted-foreground">Business Units</label>
                  </div>
                  <button
                    onClick={() => toggleAllInCategory("businessUnits", businessUnits.map(bu => bu.id))}
                    className="text-xs text-primary hover:underline"
                  >
                    {data.businessUnits.length === businessUnits.length ? "Deselect All" : "Select All"}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {businessUnits.map((bu) => {
                    const flowCount = businessUnitFlowCounts[bu.id];
                    const isSelected = data.businessUnits.includes(bu.id);

                    return (
                      <div
                        key={bu.id}
                        onClick={() => toggleArrayItem("businessUnits", bu.id)}
                        className={cn(
                          "flex items-center justify-between p-2.5 rounded-lg border cursor-pointer transition-all",
                          isSelected
                            ? "bg-accent border-primary/30"
                            : "bg-background border-border hover:border-primary/50"
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <Checkbox checked={isSelected} />
                          <span className="text-sm">{bu.label}</span>
                        </div>
                        <Badge variant="secondary" className="text-xs">{flowCount}</Badge>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Networks */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-muted-foreground" />
                    <label className="text-xs font-medium text-muted-foreground">Networks</label>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-xs text-xs">Each user flow will be tested across all selected networks.</p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <button
                    onClick={() => toggleAllInCategory("networks", networks.map(n => n.id))}
                    className="text-xs text-primary hover:underline"
                  >
                    {data.networks.length === networks.length ? "Deselect All" : "Select All"}
                  </button>
                </div>
                <div className="space-y-3">
                  {(["corporate", "cellular", "wifi", "restricted"] as const).map((type) => {
                    const typeNetworks = networks.filter(n => n.type === type);
                    const typeLabel = {
                      corporate: "Corporate",
                      cellular: "Cellular",
                      wifi: "Wi-Fi",
                      restricted: "Restricted",
                    }[type];

                    return (
                      <div key={type} className="flex items-start gap-3">
                        <span className="text-xs text-muted-foreground w-16 pt-1.5 flex-shrink-0">{typeLabel}</span>
                        <div className="flex flex-wrap gap-1.5">
                          {typeNetworks.map((network) => (
                            <button
                              key={network.id}
                              onClick={() => toggleArrayItem("networks", network.id)}
                              className={cn(
                                "px-2 py-1 rounded-full border text-xs transition-all",
                                data.networks.includes(network.id)
                                  ? "bg-primary text-primary-foreground border-primary"
                                  : "bg-background border-border hover:border-primary/50"
                              )}
                            >
                              {network.name}
                              {network.region !== "Global" && (
                                <span className="ml-1 opacity-60">({network.region})</span>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>

        {/* Right Column - Test Preview */}
        <div className="lg:sticky lg:top-8 lg:self-start">
          <Card className="border-primary/20 bg-primary/[0.02]">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Eye className="w-4 h-4 text-primary" />
                Test Preview
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Based on your scope selections above
              </p>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Coverage Stats - Single Row */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-col items-center">
                  <span className="text-primary font-bold text-sm">{businessUnitPercent}%</span>
                  <span className="text-xs text-muted-foreground">{metrics.businessUnitCount}/{totalBusinessUnitCount} BUs</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-primary font-bold text-sm">{flowPercent}%</span>
                  <span className="text-xs text-muted-foreground">{metrics.flowCount}/{totalFlowCount} Flows</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-primary font-bold text-sm">{devicePercent}%</span>
                  <span className="text-xs text-muted-foreground">{metrics.deviceCount}/{totalDeviceCount} Devices</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-primary font-bold text-sm">{networkPercent}%</span>
                  <span className="text-xs text-muted-foreground">{metrics.networkCount}/{totalNetworkCount} Networks</span>
                </div>
              </div>

              {/* Estimated Time & Test Combinations - Side by Side */}
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col items-center justify-center p-3 rounded-lg bg-background border border-border">
                  <div className="flex items-center gap-1.5 text-muted-foreground text-xs mb-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Est. Duration</span>
                  </div>
                  <span className="text-xl font-bold text-primary">{formatTime(metrics.estimatedMinutes)}</span>
                </div>
                <div className="flex flex-col items-center justify-center p-3 rounded-lg bg-background border border-border">
                  <span className="text-xs text-muted-foreground mb-1">Test Combinations</span>
                  <span className="text-xl font-bold text-primary">{totalCombinations.toLocaleString()}</span>
                </div>
              </div>

              {/* Test Combinations Visualization */}
              <div>
                <div className="text-xs font-medium text-muted-foreground mb-3">Test Matrix</div>
                <ParallelSetsChart
                  userFlows={filteredData.userFlows}
                  devices={filteredData.devices}
                  networks={filteredData.networks}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </TooltipProvider>
  );
}
