import { useState } from "react";
import { CheckCircle2, XCircle, Shield, Zap, FileText, ChevronDown, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { userFlows, networks as allNetworks, deviceConfigurations } from "@/data/testData";

interface TestCase {
  id: string;
  name: string;
  passed: boolean;
}

// Get security standard flows from testData
const securityTests: TestCase[] = userFlows
  .filter(flow => flow.businessUnit === "Security" && flow.isStandard)
  .map(flow => ({
    id: flow.id,
    name: flow.name,
    passed: true, // All standard tests pass
  }));

// Get productivity standard flows from testData
const productivityTests: TestCase[] = userFlows
  .filter(flow => flow.businessUnit === "Productivity" && flow.isStandard)
  .map(flow => ({
    id: flow.id,
    name: flow.name,
    passed: true, // All standard tests pass
  }));

const networkCount = allNetworks.length;
const deviceCount = deviceConfigurations.length;

export function StandardTestsCard() {
  const [securityDialogOpen, setSecurityDialogOpen] = useState(false);
  const [productivityDialogOpen, setProductivityDialogOpen] = useState(false);
  const [securityExpanded, setSecurityExpanded] = useState(false);
  const [productivityExpanded, setProductivityExpanded] = useState(false);

  const securityPassed = securityTests.every(t => t.passed);
  const productivityPassed = productivityTests.every(t => t.passed);
  const allPassed = securityPassed && productivityPassed;

  const securityFailedFlows = securityTests.filter(t => !t.passed).length;
  const productivityFailedFlows = productivityTests.filter(t => !t.passed).length;

  const securityTestCases = securityTests.length * networkCount * deviceCount;
  const productivityTestCases = productivityTests.length * networkCount * deviceCount;

  const renderTestList = (tests: TestCase[], expanded: boolean) => {
    const displayTests = expanded ? tests : tests.slice(0, 3);
    return (
      <div className="space-y-1.5">
        {displayTests.map((test) => (
          <div
            key={test.id}
            className={cn(
              "flex items-center gap-2 p-2 rounded-md text-sm",
              test.passed ? "text-foreground" : "text-destructive bg-destructive/5"
            )}
          >
            {test.passed ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-success flex-shrink-0" />
            ) : (
              <XCircle className="w-3.5 h-3.5 text-destructive flex-shrink-0" />
            )}
            <span className="truncate">{test.name}</span>
            {!test.passed && (
              <ChevronRight className="w-3.5 h-3.5 text-destructive ml-auto" />
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        {/* Security Card */}
            <Card
              className={cn(
                "transition-all cursor-pointer hover:border-primary/50",
                !securityPassed && "border-destructive/30 hover:border-destructive/50"
              )}
              onClick={() => setSecurityDialogOpen(true)}
            >
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-4">
                  <div className={cn(
                    "p-2 rounded-lg",
                    securityPassed ? "bg-success/10" : "bg-destructive/10"
                  )}>
                    <Shield className={cn(
                      "w-5 h-5",
                      securityPassed ? "text-success" : "text-destructive"
                    )} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">Security</h3>
                    <p className="text-xs text-muted-foreground">{securityTests.length} user flows</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col items-center p-3 rounded-lg bg-muted/30">
                    <span className="text-2xl font-bold">{securityTestCases.toLocaleString()}</span>
                    <div className="flex items-center gap-1.5 text-muted-foreground text-xs mt-1">
                      <FileText className="w-3.5 h-3.5" />
                      <span>Test Cases</span>
                    </div>
                  </div>
                  <div className={cn(
                    "flex flex-col items-center p-3 rounded-lg",
                    !securityPassed ? "bg-destructive/10" : "bg-success/10"
                  )}>
                    <span className={cn(
                      "text-2xl font-bold",
                      !securityPassed ? "text-destructive" : "text-success"
                    )}>{securityFailedFlows}</span>
                    <div className={cn(
                      "flex items-center gap-1.5 text-xs mt-1",
                      !securityPassed ? "text-destructive/80" : "text-success/80"
                    )}>
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Failed Flows</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Productivity Card */}
            <Card
              className={cn(
                "transition-all cursor-pointer hover:border-primary/50",
                !productivityPassed && "border-destructive/30 hover:border-destructive/50"
              )}
              onClick={() => setProductivityDialogOpen(true)}
            >
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-4">
                  <div className={cn(
                    "p-2 rounded-lg",
                    productivityPassed ? "bg-success/10" : "bg-destructive/10"
                  )}>
                    <Zap className={cn(
                      "w-5 h-5",
                      productivityPassed ? "text-success" : "text-destructive"
                    )} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">General Productivity</h3>
                    <p className="text-xs text-muted-foreground">{productivityTests.length} user flows</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col items-center p-3 rounded-lg bg-muted/30">
                    <span className="text-2xl font-bold">{productivityTestCases.toLocaleString()}</span>
                    <div className="flex items-center gap-1.5 text-muted-foreground text-xs mt-1">
                      <FileText className="w-3.5 h-3.5" />
                      <span>Test Cases</span>
                    </div>
                  </div>
                  <div className={cn(
                    "flex flex-col items-center p-3 rounded-lg",
                    !productivityPassed ? "bg-destructive/10" : "bg-success/10"
                  )}>
                    <span className={cn(
                      "text-2xl font-bold",
                      !productivityPassed ? "text-destructive" : "text-success"
                    )}>{productivityFailedFlows}</span>
                    <div className={cn(
                      "flex items-center gap-1.5 text-xs mt-1",
                      !productivityPassed ? "text-destructive/80" : "text-success/80"
                    )}>
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Failed Flows</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
      </div>

      {/* Security Dialog */}
      <Dialog open={securityDialogOpen} onOpenChange={setSecurityDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className={cn(
                "p-2 rounded-lg",
                securityPassed ? "bg-success/10" : "bg-destructive/10"
              )}>
                <Shield className={cn(
                  "w-5 h-5",
                  securityPassed ? "text-success" : "text-destructive"
                )} />
              </div>
              <div className="flex-1">
                <DialogTitle>Security</DialogTitle>
                <p className="text-sm text-muted-foreground">{securityTests.length} user flows</p>
              </div>
              {securityPassed ? (
                <Badge className="gap-1 bg-success/10 text-success border-success/20">
                  <CheckCircle2 className="w-3 h-3" />
                  All passed
                </Badge>
              ) : (
                <Badge variant="destructive" className="gap-1">
                  <XCircle className="w-3 h-3" />
                  {securityFailedFlows} failed
                </Badge>
              )}
            </div>
          </DialogHeader>

          {/* Test Cases Calculation */}
          <div className="py-4 border-b border-border">
            <div className="flex items-center justify-center gap-2 text-sm">
              <div className="flex flex-col items-center justify-center px-3 text-center">
                <span className="text-lg font-bold">{securityTests.length}</span>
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
                <span className="text-lg font-bold text-primary">{securityTestCases.toLocaleString()}</span>
                <span className="text-xs text-primary/80">Test Cases</span>
              </div>
            </div>
          </div>

          {/* User Flows Preview */}
          <div>
            <div className="text-xs font-medium text-muted-foreground mb-2">
              User Flows ({securityTests.filter(t => t.passed).length}/{securityTests.length} passed)
            </div>
            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {renderTestList(securityTests, securityExpanded)}
            </div>
            {securityTests.length > 3 && (
              <button
                onClick={() => setSecurityExpanded(!securityExpanded)}
                className="flex items-center gap-1 text-xs text-primary hover:underline mt-2"
              >
                <ChevronDown className={cn(
                  "w-3 h-3 transition-transform",
                  securityExpanded && "rotate-180"
                )} />
                {securityExpanded ? "Show less" : `+${securityTests.length - 3} more flows`}
              </button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Productivity Dialog */}
      <Dialog open={productivityDialogOpen} onOpenChange={setProductivityDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className={cn(
                "p-2 rounded-lg",
                productivityPassed ? "bg-success/10" : "bg-destructive/10"
              )}>
                <Zap className={cn(
                  "w-5 h-5",
                  productivityPassed ? "text-success" : "text-destructive"
                )} />
              </div>
              <div className="flex-1">
                <DialogTitle>General Productivity</DialogTitle>
                <p className="text-sm text-muted-foreground">{productivityTests.length} user flows</p>
              </div>
              {productivityPassed ? (
                <Badge className="gap-1 bg-success/10 text-success border-success/20">
                  <CheckCircle2 className="w-3 h-3" />
                  All passed
                </Badge>
              ) : (
                <Badge variant="destructive" className="gap-1">
                  <XCircle className="w-3 h-3" />
                  {productivityFailedFlows} failed
                </Badge>
              )}
            </div>
          </DialogHeader>

          {/* Test Cases Calculation */}
          <div className="py-4 border-b border-border">
            <div className="flex items-center justify-center gap-2 text-sm">
              <div className="flex flex-col items-center justify-center px-3 text-center">
                <span className="text-lg font-bold">{productivityTests.length}</span>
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
                <span className="text-lg font-bold text-primary">{productivityTestCases.toLocaleString()}</span>
                <span className="text-xs text-primary/80">Test Cases</span>
              </div>
            </div>
          </div>

          {/* User Flows Preview */}
          <div>
            <div className="text-xs font-medium text-muted-foreground mb-2">
              User Flows ({productivityTests.filter(t => t.passed).length}/{productivityTests.length} passed)
            </div>
            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {renderTestList(productivityTests, productivityExpanded)}
            </div>
            {productivityTests.length > 3 && (
              <button
                onClick={() => setProductivityExpanded(!productivityExpanded)}
                className="flex items-center gap-1 text-xs text-primary hover:underline mt-2"
              >
                <ChevronDown className={cn(
                  "w-3 h-3 transition-transform",
                  productivityExpanded && "rotate-180"
                )} />
                {productivityExpanded ? "Show less" : `+${productivityTests.length - 3} more flows`}
              </button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
