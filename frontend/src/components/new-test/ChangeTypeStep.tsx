import { useRef } from "react";
import { Monitor, Shield, Package, Settings, Upload, FileText, X, Check } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ChangeTypeData } from "@/pages/NewTest";

interface ChangeTypeStepProps {
  data: ChangeTypeData;
  onChange: (data: ChangeTypeData) => void;
}

const windowsVersions = [
  { value: "win11-24h2", label: "Windows 11 24H2" },
  { value: "win11-23h2", label: "Windows 11 23H2" },
  { value: "win11-22h2", label: "Windows 11 22H2" },
  { value: "win10-22h2", label: "Windows 10 22H2" },
  { value: "win10-21h2", label: "Windows 10 21H2" },
  { value: "win10-21h1", label: "Windows 10 21H1" },
  { value: "win10-20h2", label: "Windows 10 20H2" },
  { value: "win8.1", label: "Windows 8.1" },
  { value: "win8", label: "Windows 8" },
];

export function ChangeTypeStep({ data, onChange }: ChangeTypeStepProps) {
  const patchInputRef = useRef<HTMLInputElement>(null);
  const softwareInputRef = useRef<HTMLInputElement>(null);

  const handleTypeChange = (type: "endpoint" | "configuration") => {
    onChange({
      ...data,
      type,
      endpointSubType: type === "endpoint" ? data.endpointSubType : null,
      configAttested: type === "configuration" ? data.configAttested : false,
    });
  };

  const handleSubTypeChange = (subType: "os-update" | "security-patch" | "software-update") => {
    onChange({
      ...data,
      endpointSubType: subType,
    });
  };

  return (
    <div className="space-y-6">
      {/* Option A: Endpoint Change */}
      <Card 
        className={cn(
          "cursor-pointer transition-all",
          data.type === "endpoint" ? "ring-2 ring-primary" : "hover:border-primary/50"
        )}
        onClick={() => handleTypeChange("endpoint")}
      >
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
              <Monitor className="w-4 h-4 text-accent-foreground" />
            </div>
            Endpoint Change
          </CardTitle>
          <CardDescription>
            Test OS updates, security patches, or software updates across your endpoint fleet.
          </CardDescription>
        </CardHeader>

        {data.type === "endpoint" && (
          <CardContent className="pt-0" onClick={(e) => e.stopPropagation()}>
            <RadioGroup
              value={data.endpointSubType || ""}
              onValueChange={(v) => handleSubTypeChange(v as any)}
              className="space-y-4"
            >
              {/* OS Update */}
              <div className={cn(
                "flex items-start gap-4 p-4 rounded-lg border transition-colors",
                data.endpointSubType === "os-update" ? "border-primary bg-accent/50" : "border-border"
              )}>
                <RadioGroupItem value="os-update" id="os-update" className="mt-1" />
                <div className="flex-1 space-y-3">
                  <div className="flex items-center gap-2">
                    <Monitor className="w-4 h-4 text-muted-foreground" />
                    <Label htmlFor="os-update" className="font-medium cursor-pointer">OS Update</Label>
                  </div>
                  {data.endpointSubType === "os-update" && (
                    <Select
                      value={data.osVersion}
                      onValueChange={(v) => onChange({ ...data, osVersion: v })}
                    >
                      <SelectTrigger className="w-full max-w-xs">
                        <SelectValue placeholder="Select Windows version" />
                      </SelectTrigger>
                      <SelectContent>
                        {windowsVersions.map((v) => (
                          <SelectItem key={v.value} value={v.value}>
                            {v.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </div>

              {/* Security Patch */}
              <div className={cn(
                "flex items-start gap-4 p-4 rounded-lg border transition-colors",
                data.endpointSubType === "security-patch" ? "border-primary bg-accent/50" : "border-border"
              )}>
                <RadioGroupItem value="security-patch" id="security-patch" className="mt-1" />
                <div className="flex-1 space-y-3">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-muted-foreground" />
                    <Label htmlFor="security-patch" className="font-medium cursor-pointer">Security Patch</Label>
                  </div>
                  {data.endpointSubType === "security-patch" && (
                    <>
                      <input
                        ref={patchInputRef}
                        type="file"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) onChange({ ...data, patchFile: file });
                        }}
                      />
                      {!data.patchFile ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-2"
                          onClick={() => patchInputRef.current?.click()}
                        >
                          <Upload className="w-4 h-4" />
                          Upload patch file
                        </Button>
                      ) : (
                        <div className="flex items-center gap-2 p-2 bg-muted rounded-lg max-w-xs">
                          <FileText className="w-4 h-4 text-primary" />
                          <span className="text-sm truncate flex-1">{data.patchFile.name}</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => onChange({ ...data, patchFile: null })}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Software Update */}
              <div className={cn(
                "flex items-start gap-4 p-4 rounded-lg border transition-colors",
                data.endpointSubType === "software-update" ? "border-primary bg-accent/50" : "border-border"
              )}>
                <RadioGroupItem value="software-update" id="software-update" className="mt-1" />
                <div className="flex-1 space-y-3">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-muted-foreground" />
                    <Label htmlFor="software-update" className="font-medium cursor-pointer">Software Update</Label>
                  </div>
                  {data.endpointSubType === "software-update" && (
                    <>
                      <input
                        ref={softwareInputRef}
                        type="file"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) onChange({ ...data, softwareFile: file });
                        }}
                      />
                      {!data.softwareFile ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-2"
                          onClick={() => softwareInputRef.current?.click()}
                        >
                          <Upload className="w-4 h-4" />
                          Upload software build
                        </Button>
                      ) : (
                        <div className="flex items-center gap-2 p-2 bg-muted rounded-lg max-w-xs">
                          <FileText className="w-4 h-4 text-primary" />
                          <span className="text-sm truncate flex-1">{data.softwareFile.name}</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => onChange({ ...data, softwareFile: null })}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </RadioGroup>
          </CardContent>
        )}
      </Card>

      {/* Option B: Configuration Change */}
      <Card 
        className={cn(
          "cursor-pointer transition-all",
          data.type === "configuration" ? "ring-2 ring-primary" : "hover:border-primary/50"
        )}
        onClick={() => handleTypeChange("configuration")}
      >
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
              <Settings className="w-4 h-4 text-accent-foreground" />
            </div>
            Configuration Change
          </CardTitle>
          <CardDescription>
            Validate configuration or policy changes already applied in upstream systems.
          </CardDescription>
        </CardHeader>

        {data.type === "configuration" && (
          <CardContent className="pt-0" onClick={(e) => e.stopPropagation()}>
            <div className={cn(
              "flex items-start gap-3 p-4 rounded-lg border transition-colors",
              data.configAttested ? "border-primary bg-accent/50" : "border-border"
            )}>
              <Checkbox
                id="config-attest"
                checked={data.configAttested}
                onCheckedChange={(checked) => 
                  onChange({ ...data, configAttested: checked === true })
                }
              />
              <div className="space-y-1">
                <Label htmlFor="config-attest" className="font-medium cursor-pointer">
                  I confirm that the configuration or policy change has already been applied in upstream systems
                </Label>
                <p className="text-sm text-muted-foreground">
                  This attestation ensures the test environment accurately reflects the production changes.
                </p>
              </div>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
