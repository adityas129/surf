import { Upload, Wifi, Users, Key, Server, Network, Building2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { UserSimulationCard } from "@/components/configuration/UserSimulationCard";
import { DeviceSimulationCard } from "@/components/configuration/DeviceSimulationCard";
import { NetworkTypesCard } from "@/components/configuration/NetworkTypesCard";
import { AppCredentialsCard } from "@/components/configuration/AppCredentialsCard";

const Configuration = () => {
  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 text-muted-foreground text-sm mb-2">
          <Building2 className="w-4 h-4" />
          <span className="font-medium">Accenture</span>
        </div>
        <h1 className="text-2xl font-semibold text-foreground">Configuration</h1>
        <p className="text-muted-foreground mt-1">
          Define the test universe Keel can operate in.
        </p>
      </div>
      
      {/* Configuration Cards */}
      <div className="space-y-6">
        <UserSimulationCard />
        <DeviceSimulationCard />
        <NetworkTypesCard />
        <AppCredentialsCard />
      </div>
    </div>
  );
};

export default Configuration;
