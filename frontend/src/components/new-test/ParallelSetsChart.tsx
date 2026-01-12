import { useState, useMemo } from "react";
import { Users, Monitor, Wifi, Code2, TrendingUp, Headphones, Megaphone, DollarSign, Shield, Zap } from "lucide-react";

interface ParallelSetsChartProps {
  userFlows: { id: string; name: string; businessUnit: string }[];
  devices: { id: string; name: string; os: string }[];
  networks: { id: string; name: string; type: string }[];
}

// Icons for categories
const businessUnitIcons: Record<string, React.ElementType> = {
  Engineering: Code2,
  Sales: TrendingUp,
  "Customer Support": Headphones,
  Marketing: Megaphone,
  Finance: DollarSign,
  Security: Shield,
  Productivity: Zap,
};

const osIcons: Record<string, string> = {
  Windows: "W",
  macOS: "M",
  Linux: "L",
  iOS: "i",
  Android: "A",
};

const networkTypeIcons: Record<string, string> = {
  corporate: "C",
  cellular: "4G",
  wifi: "Wi",
  restricted: "R",
};

// Pastel color palette for categories (using hsla for opacity support)
const categoryColors: Record<string, { solid: string; faint: string }> = {
  // Business Units - pastel tones
  Engineering: { solid: "hsl(221, 50%, 55%)", faint: "hsla(221, 50%, 55%, 0.1)" },
  Sales: { solid: "hsl(262, 45%, 58%)", faint: "hsla(262, 45%, 58%, 0.1)" },
  "Customer Support": { solid: "hsl(142, 40%, 50%)", faint: "hsla(142, 40%, 50%, 0.1)" },
  Marketing: { solid: "hsl(25, 55%, 55%)", faint: "hsla(25, 55%, 55%, 0.1)" },
  Finance: { solid: "hsl(350, 50%, 58%)", faint: "hsla(350, 50%, 58%, 0.1)" },
  Security: { solid: "hsl(199, 50%, 50%)", faint: "hsla(199, 50%, 50%, 0.1)" },
  Productivity: { solid: "hsl(47, 55%, 50%)", faint: "hsla(47, 55%, 50%, 0.1)" },
  // OS types - pastel tones
  Windows: { solid: "hsl(199, 50%, 50%)", faint: "hsla(199, 50%, 50%, 0.1)" },
  macOS: { solid: "hsl(0, 0%, 45%)", faint: "hsla(0, 0%, 45%, 0.1)" },
  Linux: { solid: "hsl(25, 55%, 55%)", faint: "hsla(25, 55%, 55%, 0.1)" },
  iOS: { solid: "hsl(0, 0%, 50%)", faint: "hsla(0, 0%, 50%, 0.1)" },
  Android: { solid: "hsl(142, 40%, 50%)", faint: "hsla(142, 40%, 50%, 0.1)" },
  // Network types - pastel tones
  corporate: { solid: "hsl(221, 50%, 55%)", faint: "hsla(221, 50%, 55%, 0.1)" },
  cellular: { solid: "hsl(142, 40%, 50%)", faint: "hsla(142, 40%, 50%, 0.1)" },
  wifi: { solid: "hsl(262, 45%, 58%)", faint: "hsla(262, 45%, 58%, 0.1)" },
  restricted: { solid: "hsl(350, 50%, 58%)", faint: "hsla(350, 50%, 58%, 0.1)" },
};

interface HoverInfo {
  type: "flow" | "device" | "network";
  key: string;
  count: number;
  x: number;
  y: number;
}

export function ParallelSetsChart({ userFlows, devices, networks }: ParallelSetsChartProps) {
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);

  // Group data for visualization
  const groupedData = useMemo(() => {
    // Group user flows by business unit
    const flowsByBU = userFlows.reduce((acc, flow) => {
      const bu = flow.businessUnit;
      if (!acc[bu]) acc[bu] = [];
      acc[bu].push(flow);
      return acc;
    }, {} as Record<string, typeof userFlows>);

    // Group devices by OS
    const devicesByOS = devices.reduce((acc, device) => {
      const os = device.os.split(" ")[0]; // Get base OS name
      if (!acc[os]) acc[os] = [];
      acc[os].push(device);
      return acc;
    }, {} as Record<string, typeof devices>);

    // Group networks by type
    const networksByType = networks.reduce((acc, network) => {
      const type = network.type;
      if (!acc[type]) acc[type] = [];
      acc[type].push(network);
      return acc;
    }, {} as Record<string, typeof networks>);

    return { flowsByBU, devicesByOS, networksByType };
  }, [userFlows, devices, networks]);

  // Calculate dimensions
  const width = 100;
  const columnWidth = 20;
  const columnGap = (width - columnWidth * 3) / 2;

  // Get column positions
  const col1X = 0;
  const col2X = columnWidth + columnGap;
  const col3X = (columnWidth + columnGap) * 2;

  // Create category bars and calculate positions
  const createBars = (
    groups: Record<string, any[]>,
    totalItems: number
  ) => {
    const entries = Object.entries(groups).sort((a, b) => b[1].length - a[1].length);
    let yOffset = 0;
    const bars: { key: string; y: number; height: number; count: number; color: string; faintColor: string }[] = [];

    entries.forEach(([key, items]) => {
      const height = (items.length / totalItems) * 100;
      const colors = categoryColors[key] || { solid: "hsl(215, 20%, 50%)", faint: "hsla(215, 20%, 50%, 0.1)" };
      bars.push({
        key,
        y: yOffset,
        height: Math.max(height, 8), // Minimum height for icon visibility
        count: items.length,
        color: colors.solid,
        faintColor: colors.faint,
      });
      yOffset += Math.max(height, 8);
    });

    return bars;
  };

  const flowBars = createBars(groupedData.flowsByBU, userFlows.length);
  const deviceBars = createBars(groupedData.devicesByOS, devices.length);
  const networkBars = createBars(groupedData.networksByType, networks.length);

  // Generate flow paths between columns
  const generatePaths = () => {
    const paths: JSX.Element[] = [];
    let pathId = 0;

    // Calculate connection weights between categories
    flowBars.forEach((flowBar) => {
      deviceBars.forEach((deviceBar) => {
        // Path from flows to devices
        const flowCount = groupedData.flowsByBU[flowBar.key]?.length || 0;
        const deviceCount = groupedData.devicesByOS[deviceBar.key]?.length || 0;
        const weight = (flowCount * deviceCount) / (userFlows.length * devices.length);

        if (weight > 0) {
          const y1Start = flowBar.y + flowBar.height * 0.5;
          const y2Start = deviceBar.y + deviceBar.height * 0.5;

          paths.push(
            <path
              key={`flow-device-${pathId++}`}
              d={`M ${col1X + columnWidth} ${y1Start}
                  C ${col1X + columnWidth + columnGap * 0.5} ${y1Start},
                    ${col2X - columnGap * 0.5} ${y2Start},
                    ${col2X} ${y2Start}`}
              fill="none"
              stroke={flowBar.color}
              strokeWidth={Math.max(weight * 12, 0.2)}
              opacity={0.12}
              className="transition-opacity duration-200"
            />
          );
        }
      });
    });

    deviceBars.forEach((deviceBar) => {
      networkBars.forEach((networkBar) => {
        // Path from devices to networks
        const deviceCount = groupedData.devicesByOS[deviceBar.key]?.length || 0;
        const networkCount = groupedData.networksByType[networkBar.key]?.length || 0;
        const weight = (deviceCount * networkCount) / (devices.length * networks.length);

        if (weight > 0) {
          const y1Start = deviceBar.y + deviceBar.height * 0.5;
          const y2Start = networkBar.y + networkBar.height * 0.5;

          paths.push(
            <path
              key={`device-network-${pathId++}`}
              d={`M ${col2X + columnWidth} ${y1Start}
                  C ${col2X + columnWidth + columnGap * 0.5} ${y1Start},
                    ${col3X - columnGap * 0.5} ${y2Start},
                    ${col3X} ${y2Start}`}
              fill="none"
              stroke={deviceBar.color}
              strokeWidth={Math.max(weight * 12, 0.2)}
              opacity={0.12}
              className="transition-opacity duration-200"
            />
          );
        }
      });
    });

    return paths;
  };

  const handleBarHover = (
    type: "flow" | "device" | "network",
    key: string,
    count: number,
    event: React.MouseEvent
  ) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const parentRect = event.currentTarget.closest('.chart-container')?.getBoundingClientRect();
    if (parentRect) {
      setHoverInfo({
        type,
        key,
        count,
        x: rect.left - parentRect.left + rect.width / 2,
        y: rect.top - parentRect.top,
      });
    }
  };

  if (userFlows.length === 0 || devices.length === 0 || networks.length === 0) {
    return (
      <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">
        Select scope options to see test combinations
      </div>
    );
  }

  // Calculate SVG height based on number of bars
  const maxBars = Math.max(flowBars.length, deviceBars.length, networkBars.length);
  const svgHeight = Math.max(160, maxBars * 40);

  return (
    <div className="space-y-3">
      {/* Column Headers with Icons */}
      <div className="flex justify-between text-xs font-medium text-muted-foreground">
        <div style={{ width: `${columnWidth}%` }} className="flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5" />
          <span>Flows</span>
          <span className="text-foreground font-bold">{userFlows.length}</span>
        </div>
        <div style={{ width: `${columnWidth}%` }} className="flex items-center gap-1.5">
          <Monitor className="w-3.5 h-3.5" />
          <span>Devices</span>
          <span className="text-foreground font-bold">{devices.length}</span>
        </div>
        <div style={{ width: `${columnWidth}%` }} className="flex items-center gap-1.5">
          <Wifi className="w-3.5 h-3.5" />
          <span>Networks</span>
          <span className="text-foreground font-bold">{networks.length}</span>
        </div>
      </div>

      {/* Chart with icon blocks */}
      <div className="relative chart-container">
        {/* SVG for connection paths only */}
        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full" preserveAspectRatio="none" style={{ height: svgHeight }}>
          {generatePaths()}
        </svg>

        {/* Icon circles rendered as HTML for better icon rendering */}
        <div className="relative flex justify-between" style={{ height: svgHeight }}>
          {/* Flow column */}
          <div style={{ width: `${columnWidth}%` }} className="flex flex-col justify-around items-center py-2">
            {flowBars.map((bar) => {
              const Icon = businessUnitIcons[bar.key] || Users;
              return (
                <div
                  key={`flow-${bar.key}`}
                  className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer hover:opacity-70 transition-opacity border"
                  style={{
                    borderColor: bar.color,
                    backgroundColor: bar.faintColor,
                  }}
                  onMouseEnter={(e) => handleBarHover("flow", bar.key, bar.count, e)}
                  onMouseLeave={() => setHoverInfo(null)}
                >
                  <Icon className="w-4 h-4" style={{ color: bar.color }} />
                </div>
              );
            })}
          </div>

          {/* Device column */}
          <div style={{ width: `${columnWidth}%` }} className="flex flex-col justify-around items-center py-2">
            {deviceBars.map((bar) => (
              <div
                key={`device-${bar.key}`}
                className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer hover:opacity-70 transition-opacity border"
                style={{
                  borderColor: bar.color,
                  backgroundColor: bar.faintColor,
                }}
                onMouseEnter={(e) => handleBarHover("device", bar.key, bar.count, e)}
                onMouseLeave={() => setHoverInfo(null)}
              >
                <span className="font-semibold text-sm" style={{ color: bar.color }}>
                  {osIcons[bar.key] || bar.key[0]}
                </span>
              </div>
            ))}
          </div>

          {/* Network column */}
          <div style={{ width: `${columnWidth}%` }} className="flex flex-col justify-around items-center py-2">
            {networkBars.map((bar) => (
              <div
                key={`network-${bar.key}`}
                className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer hover:opacity-70 transition-opacity border"
                style={{
                  borderColor: bar.color,
                  backgroundColor: bar.faintColor,
                }}
                onMouseEnter={(e) => handleBarHover("network", bar.key, bar.count, e)}
                onMouseLeave={() => setHoverInfo(null)}
              >
                <span className="font-semibold text-xs" style={{ color: bar.color }}>
                  {networkTypeIcons[bar.key] || bar.key[0]}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Hover Tooltip */}
        {hoverInfo && (
          <div
            className="absolute z-10 px-2 py-1 text-xs bg-popover border border-border rounded shadow-md whitespace-nowrap pointer-events-none"
            style={{
              left: `${hoverInfo.x}px`,
              top: `${hoverInfo.y - 28}px`,
              transform: "translateX(-50%)",
            }}
          >
            <span className="font-medium">{hoverInfo.key}</span>
            <span className="text-muted-foreground ml-1">({hoverInfo.count})</span>
          </div>
        )}
      </div>
    </div>
  );
}
