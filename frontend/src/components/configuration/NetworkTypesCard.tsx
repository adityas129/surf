import { useState } from "react";
import { Wifi, ChevronDown, Check } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

interface NetworkOption {
  id: string;
  label: string;
  carriers?: { id: string; label: string }[];
}

const networkOptions: NetworkOption[] = [
  { id: "airplane-wifi", label: "Airplane Wi-Fi" },
  {
    id: "us-carriers",
    label: "US Carriers",
    carriers: [
      { id: "tmobile", label: "T-Mobile" },
      { id: "att", label: "AT&T" },
      { id: "verizon", label: "Verizon" },
    ],
  },
  {
    id: "canada-carriers",
    label: "Canada Carriers",
    carriers: [
      { id: "rogers", label: "Rogers" },
      { id: "bell", label: "Bell" },
    ],
  },
  {
    id: "australia-carriers",
    label: "Australia Carriers",
    carriers: [
      { id: "telstra", label: "Telstra" },
      { id: "optus", label: "Optus" },
    ],
  },
  {
    id: "japan-carriers",
    label: "Japan Carriers",
    carriers: [
      { id: "ntt-docomo", label: "NTT Docomo" },
      { id: "softbank", label: "SoftBank" },
      { id: "kddi", label: "KDDI" },
    ],
  },
  { id: "customer-networks", label: "Customer networks with non-default routes" },
  { id: "ipv6-only", label: "IPv6-only networks" },
];

export function NetworkTypesCard() {
  const [selectedNetworks, setSelectedNetworks] = useState<string[]>([]);
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);

  const toggleNetwork = (id: string) => {
    setSelectedNetworks(prev =>
      prev.includes(id) ? prev.filter(n => n !== id) : [...prev, id]
    );
  };

  const toggleGroup = (groupId: string) => {
    setExpandedGroups(prev =>
      prev.includes(groupId) ? prev.filter(g => g !== groupId) : [...prev, groupId]
    );
  };

  const toggleAllCarriers = (option: NetworkOption) => {
    if (!option.carriers) return;
    
    const allCarrierIds = option.carriers.map(c => c.id);
    const allSelected = allCarrierIds.every(id => selectedNetworks.includes(id));
    
    if (allSelected) {
      setSelectedNetworks(prev => prev.filter(n => !allCarrierIds.includes(n)));
    } else {
      setSelectedNetworks(prev => [...new Set([...prev, ...allCarrierIds])]);
    }
  };

  const isGroupFullySelected = (option: NetworkOption) => {
    if (!option.carriers) return false;
    return option.carriers.every(c => selectedNetworks.includes(c.id));
  };

  const isGroupPartiallySelected = (option: NetworkOption) => {
    if (!option.carriers) return false;
    const selected = option.carriers.filter(c => selectedNetworks.includes(c.id));
    return selected.length > 0 && selected.length < option.carriers.length;
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
                <Wifi className="w-4 h-4 text-accent-foreground" />
              </div>
              Network Types
            </CardTitle>
            <CardDescription className="mt-2">
              Select network conditions to simulate during testing.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-1">
          {networkOptions.map((option) => (
            option.carriers ? (
              <Collapsible
                key={option.id}
                open={expandedGroups.includes(option.id)}
                onOpenChange={() => toggleGroup(option.id)}
              >
                <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent/50 transition-colors">
                  <Checkbox
                    id={option.id}
                    checked={isGroupFullySelected(option)}
                    onCheckedChange={() => toggleAllCarriers(option)}
                    className={cn(
                      isGroupPartiallySelected(option) && "data-[state=unchecked]:bg-primary/30 data-[state=unchecked]:border-primary"
                    )}
                  />
                  <CollapsibleTrigger className="flex items-center justify-between flex-1 text-left">
                    <label
                      htmlFor={option.id}
                      className="text-sm font-medium cursor-pointer flex-1"
                    >
                      {option.label}
                    </label>
                    <ChevronDown className={cn(
                      "w-4 h-4 text-muted-foreground transition-transform",
                      expandedGroups.includes(option.id) && "rotate-180"
                    )} />
                  </CollapsibleTrigger>
                </div>
                <CollapsibleContent>
                  <div className="ml-10 space-y-1 pb-2">
                    {option.carriers.map((carrier) => (
                      <div
                        key={carrier.id}
                        className="flex items-center gap-3 p-2 rounded-lg hover:bg-accent/50 transition-colors"
                      >
                        <Checkbox
                          id={carrier.id}
                          checked={selectedNetworks.includes(carrier.id)}
                          onCheckedChange={() => toggleNetwork(carrier.id)}
                        />
                        <label
                          htmlFor={carrier.id}
                          className="text-sm cursor-pointer"
                        >
                          {carrier.label}
                        </label>
                      </div>
                    ))}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            ) : (
              <div
                key={option.id}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent/50 transition-colors"
              >
                <Checkbox
                  id={option.id}
                  checked={selectedNetworks.includes(option.id)}
                  onCheckedChange={() => toggleNetwork(option.id)}
                />
                <label
                  htmlFor={option.id}
                  className="text-sm font-medium cursor-pointer"
                >
                  {option.label}
                </label>
              </div>
            )
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
