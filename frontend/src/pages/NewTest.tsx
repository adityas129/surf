import { useState } from "react";
import { ChangeTypeStep } from "@/components/new-test/ChangeTypeStep";
import { TestScopeStep } from "@/components/new-test/TestScopeStep";
import { Button } from "@/components/ui/button";
import { ArrowRight, Play } from "lucide-react";
import {
  applications,
  networks,
  priorities,
  businessUnits,
  standardCategories,
} from "@/data/testData";

export interface ChangeTypeData {
  type: "endpoint" | "configuration" | null;
  endpointSubType: "os-update" | "security-patch" | "software-update" | null;
  osVersion: string;
  patchFile: File | null;
  softwareFile: File | null;
  configAttested: boolean;
}

export interface ScopeData {
  priorities: string[];
  applications: string[];
  standardUseCases: string[];
  businessUnits: string[];
  networks: string[];
}

// Default scope with all options selected
const defaultScope: ScopeData = {
  priorities: priorities.map(p => p.id),
  applications: applications.map(a => a.id),
  standardUseCases: standardCategories.map(c => c.id),
  businessUnits: businessUnits.map(bu => bu.id),
  networks: networks.map(n => n.id),
};

const NewTest = () => {
  const [step, setStep] = useState(1);

  const [changeType, setChangeType] = useState<ChangeTypeData>({
    type: null,
    endpointSubType: null,
    osVersion: "",
    patchFile: null,
    softwareFile: null,
    configAttested: false,
  });

  const [scope, setScope] = useState<ScopeData>(defaultScope);

  const canProceedStep1 = () => {
    if (changeType.type === "endpoint") {
      if (changeType.endpointSubType === "os-update") return !!changeType.osVersion;
      if (changeType.endpointSubType === "security-patch") return !!changeType.patchFile;
      if (changeType.endpointSubType === "software-update") return !!changeType.softwareFile;
      return false;
    }
    if (changeType.type === "configuration") {
      return changeType.configAttested;
    }
    return false;
  };

  const handleRunTest = () => {
    // Redirect to backend flow page for test execution
    window.location.href = "http://localhost:3000/flow";
  };

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-foreground">New Test</h1>
        <p className="text-muted-foreground mt-1">
          Define what change is being tested and how broadly.
        </p>
      </div>

      {/* Step Indicator */}
      <div className="flex items-center gap-4 mb-8">
        <div className={`flex items-center gap-2 ${step >= 1 ? "text-primary" : "text-muted-foreground"}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
            step >= 1 ? "bg-primary text-primary-foreground" : "bg-muted"
          }`}>
            1
          </div>
          <span className="font-medium">Change Type</span>
        </div>
        <div className="flex-1 h-px bg-border max-w-[100px]" />
        <div className={`flex items-center gap-2 ${step >= 2 ? "text-primary" : "text-muted-foreground"}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
            step >= 2 ? "bg-primary text-primary-foreground" : "bg-muted"
          }`}>
            2
          </div>
          <span className="font-medium">Test Scope</span>
        </div>
      </div>

      {/* Step Content */}
      {step === 1 && (
        <ChangeTypeStep 
          data={changeType} 
          onChange={setChangeType} 
        />
      )}

      {step === 2 && (
        <TestScopeStep 
          data={scope} 
          onChange={setScope} 
        />
      )}

      {/* Navigation */}
      <div className="flex justify-between mt-8 pt-6 border-t border-border">
        {step > 1 ? (
          <Button variant="outline" onClick={() => setStep(step - 1)}>
            Back
          </Button>
        ) : (
          <div />
        )}
        
        {step === 1 ? (
          <Button 
            onClick={() => setStep(2)} 
            disabled={!canProceedStep1()}
            className="gap-2"
          >
            Continue
            <ArrowRight className="w-4 h-4" />
          </Button>
        ) : (
          <Button 
            onClick={handleRunTest}
            className="gap-2"
            size="lg"
          >
            <Play className="w-4 h-4" />
            Run Test
          </Button>
        )}
      </div>
    </div>
  );
};

export default NewTest;
