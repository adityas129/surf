/**
 * Network Simulator - Applies network rules to E2B sandboxes
 *
 * This module handles:
 * - iptables rules for blocking domains and ports
 * - Traffic control (tc) for latency, packet loss, bandwidth throttling
 * - DNS configuration
 * - Captive portal simulation
 * - Proxy configuration
 */

import { Sandbox } from "@e2b/desktop";
import { logDebug, logError, logInfo, logWarning } from "@/lib/logger";
import { NetworkConfig } from "@/lib/test-runner";

// ============================================================================
// Types
// ============================================================================

export interface NetworkSimulatorResult {
  success: boolean;
  appliedRules: AppliedRule[];
  errors: string[];
  warnings: string[];
}

export interface AppliedRule {
  type:
    | "iptables"
    | "tc"
    | "dns"
    | "hosts"
    | "proxy"
    | "captive_portal"
    | "firewall";
  rule: string;
  success: boolean;
  error?: string;
}

export interface CaptivePortalState {
  enabled: boolean;
  authenticated: boolean;
  portalUrl: string;
  redirectUrl: string;
}

export interface NetworkSimulatorOptions {
  /** Apply rules with sudo (default: true) */
  useSudo?: boolean;
  /** Dry run - don't actually apply rules (default: false) */
  dryRun?: boolean;
  /** Primary network interface (default: "eth0") */
  networkInterface?: string;
  /** Timeout for each command in ms (default: 10000) */
  commandTimeout?: number;
}

// ============================================================================
// Network Simulator Class
// ============================================================================

export class NetworkSimulator {
  private sandbox: Sandbox;
  private options: Required<NetworkSimulatorOptions>;
  private appliedRules: AppliedRule[] = [];
  private captivePortalState: CaptivePortalState | null = null;

  constructor(sandbox: Sandbox, options: NetworkSimulatorOptions = {}) {
    this.sandbox = sandbox;
    this.options = {
      useSudo: options.useSudo ?? true,
      dryRun: options.dryRun ?? false,
      networkInterface: options.networkInterface ?? "eth0",
      commandTimeout: options.commandTimeout ?? 10000,
    };
  }

  /**
   * Apply full network configuration
   */
  async applyConfig(config: NetworkConfig): Promise<NetworkSimulatorResult> {
    const errors: string[] = [];
    const warnings: string[] = [];
    this.appliedRules = [];

    logInfo(
      "NetworkSimulator",
      `Applying network configuration: ${config.name}`
    );

    // 1. Apply iptables rules for blocked domains
    if (config.blocked_domains && config.blocked_domains.length > 0) {
      const result = await this.applyBlockedDomains(config.blocked_domains);
      if (!result.success) {
        errors.push(...(result.errors || []));
      }
    }

    // 2. Apply custom iptables rules
    if (config.iptables_rules && config.iptables_rules.length > 0) {
      const result = await this.applyIptablesRules(config.iptables_rules);
      if (!result.success) {
        errors.push(...(result.errors || []));
      }
    }

    // 3. Apply firewall rules
    if (config.firewall) {
      const result = await this.applyFirewallRules(config.firewall);
      if (!result.success) {
        errors.push(...(result.errors || []));
      }
    }

    // 4. Apply traffic control (latency, packet loss, bandwidth)
    const tcResult = await this.applyTrafficControl({
      latencyMs: config.latency_ms,
      latencyJitterMs: (config as unknown as Record<string, number>)
        .latency_jitter_ms,
      packetLossPercent: config.packet_loss_percent,
      bandwidth: config.bandwidth,
    });
    if (!tcResult.success) {
      // tc failures are often non-critical, add as warnings
      warnings.push(...(tcResult.errors || []));
    }

    // 5. Configure DNS
    if (config.dns) {
      const result = await this.configureDns(config.dns);
      if (!result.success) {
        warnings.push(...(result.errors || []));
      }
    }

    // 6. Configure proxy
    if (config.proxy?.enabled) {
      const result = await this.configureProxy(config.proxy);
      if (!result.success) {
        warnings.push(...(result.errors || []));
      }
    }

    // 7. Setup captive portal if enabled
    if (config.captive_portal?.enabled) {
      const result = await this.setupCaptivePortal(config.captive_portal);
      if (!result.success) {
        warnings.push(...(result.errors || []));
      }
    }

    const success = errors.length === 0;

    logInfo(
      "NetworkSimulator",
      `Network configuration applied: ${this.appliedRules.filter((r) => r.success).length} rules succeeded, ${errors.length} errors, ${warnings.length} warnings`
    );

    return {
      success,
      appliedRules: this.appliedRules,
      errors,
      warnings,
    };
  }

  /**
   * Block domains by adding them to /etc/hosts and creating iptables rules
   */
  async applyBlockedDomains(
    domains: string[]
  ): Promise<{ success: boolean; errors?: string[] }> {
    const errors: string[] = [];
    logInfo("NetworkSimulator", `Blocking ${domains.length} domains`);

    // Separate wildcard and exact domains
    const exactDomains = domains.filter((d) => !d.includes("*"));
    const wildcardDomains = domains.filter((d) => d.includes("*"));

    // 1. Add exact domains to /etc/hosts (most reliable method)
    if (exactDomains.length > 0) {
      const hostsEntries = exactDomains.map((d) => `127.0.0.1 ${d}`).join("\n");

      try {
        const cmd = this.options.useSudo
          ? `echo '${hostsEntries}' | sudo tee -a /etc/hosts > /dev/null`
          : `echo '${hostsEntries}' >> /etc/hosts`;

        if (!this.options.dryRun) {
          await this.runCommand(cmd);
        }

        this.appliedRules.push({
          type: "hosts",
          rule: `Block ${exactDomains.length} domains via /etc/hosts`,
          success: true,
        });
      } catch (error) {
        const errorMsg = `Failed to update /etc/hosts: ${error instanceof Error ? error.message : "Unknown error"}`;
        errors.push(errorMsg);
        this.appliedRules.push({
          type: "hosts",
          rule: `Block domains via /etc/hosts`,
          success: false,
          error: errorMsg,
        });
      }
    }

    // 2. Create iptables rules for each domain (blocks at network level)
    for (const domain of exactDomains) {
      try {
        // Resolve domain to IP and block
        const iptablesRule = `-A OUTPUT -d ${domain} -j REJECT --reject-with icmp-host-unreachable`;

        if (!this.options.dryRun) {
          await this.runCommand(
            `${this.options.useSudo ? "sudo " : ""}iptables ${iptablesRule}`
          );
        }

        this.appliedRules.push({
          type: "iptables",
          rule: iptablesRule,
          success: true,
        });
      } catch (error) {
        // iptables failures for domain names are common if DNS resolution fails
        // This is acceptable as /etc/hosts blocking is the primary method
        logDebug(
          "NetworkSimulator",
          `iptables rule for ${domain} failed (using /etc/hosts instead)`
        );
      }
    }

    // 3. For wildcard domains, we need dnsmasq or iptables string matching
    if (wildcardDomains.length > 0) {
      for (const wildcardDomain of wildcardDomains) {
        // Convert wildcard to regex-compatible pattern for iptables string match
        const pattern = wildcardDomain.replace("*.", "");

        try {
          // Use iptables string extension to match domain in DNS queries
          const iptablesRule = `-A OUTPUT -p udp --dport 53 -m string --string "${pattern}" --algo bm -j REJECT`;

          if (!this.options.dryRun) {
            await this.runCommand(
              `${this.options.useSudo ? "sudo " : ""}iptables ${iptablesRule}`
            );
          }

          this.appliedRules.push({
            type: "iptables",
            rule: iptablesRule,
            success: true,
          });
        } catch (error) {
          const errorMsg = `Failed to block wildcard domain ${wildcardDomain}: ${error instanceof Error ? error.message : "Unknown error"}`;
          logWarning("NetworkSimulator", errorMsg);
          this.appliedRules.push({
            type: "iptables",
            rule: `Block wildcard ${wildcardDomain}`,
            success: false,
            error: errorMsg,
          });
        }
      }
    }

    return { success: errors.length === 0, errors };
  }

  /**
   * Apply custom iptables rules
   */
  async applyIptablesRules(
    rules: string[]
  ): Promise<{ success: boolean; errors?: string[] }> {
    const errors: string[] = [];
    logInfo("NetworkSimulator", `Applying ${rules.length} iptables rules`);

    for (const rule of rules) {
      try {
        const cmd = `${this.options.useSudo ? "sudo " : ""}iptables ${rule}`;

        if (!this.options.dryRun) {
          await this.runCommand(cmd);
        }

        this.appliedRules.push({
          type: "iptables",
          rule,
          success: true,
        });
      } catch (error) {
        const errorMsg = `Failed to apply iptables rule "${rule}": ${error instanceof Error ? error.message : "Unknown error"}`;
        errors.push(errorMsg);
        this.appliedRules.push({
          type: "iptables",
          rule,
          success: false,
          error: errorMsg,
        });
      }
    }

    return { success: errors.length === 0, errors };
  }

  /**
   * Apply firewall rules from config
   */
  async applyFirewallRules(firewall: NetworkConfig["firewall"]): Promise<{
    success: boolean;
    errors?: string[];
  }> {
    if (!firewall) return { success: true };

    const errors: string[] = [];
    logInfo("NetworkSimulator", `Applying firewall rules`);

    // Set default policy
    if (firewall.default_policy === "deny") {
      try {
        await this.runCommand(
          `${this.options.useSudo ? "sudo " : ""}iptables -P OUTPUT DROP`
        );
        await this.runCommand(
          `${this.options.useSudo ? "sudo " : ""}iptables -P INPUT DROP`
        );
        // Always allow loopback
        await this.runCommand(
          `${this.options.useSudo ? "sudo " : ""}iptables -A INPUT -i lo -j ACCEPT`
        );
        await this.runCommand(
          `${this.options.useSudo ? "sudo " : ""}iptables -A OUTPUT -o lo -j ACCEPT`
        );
        // Allow established connections
        await this.runCommand(
          `${this.options.useSudo ? "sudo " : ""}iptables -A INPUT -m state --state ESTABLISHED,RELATED -j ACCEPT`
        );
        await this.runCommand(
          `${this.options.useSudo ? "sudo " : ""}iptables -A OUTPUT -m state --state ESTABLISHED,RELATED -j ACCEPT`
        );

        this.appliedRules.push({
          type: "firewall",
          rule: "Default policy: DENY",
          success: true,
        });
      } catch (error) {
        const errorMsg = `Failed to set default policy: ${error instanceof Error ? error.message : "Unknown error"}`;
        errors.push(errorMsg);
      }
    }

    // Apply individual rules
    for (const rule of firewall.rules || []) {
      const ports = rule.port ? [rule.port] : rule.ports || [];
      const protocol = rule.protocol.toLowerCase();
      const action = rule.action === "block" ? "REJECT" : "ACCEPT";

      for (const port of ports) {
        try {
          const directions: Array<"INPUT" | "OUTPUT"> = [];
          if (rule.direction === "inbound" || rule.direction === "both") {
            directions.push("INPUT");
          }
          if (rule.direction === "outbound" || rule.direction === "both") {
            directions.push("OUTPUT");
          }

          for (const chain of directions) {
            const iptablesRule = `-A ${chain} -p ${protocol} --dport ${port} -j ${action}`;

            if (!this.options.dryRun) {
              await this.runCommand(
                `${this.options.useSudo ? "sudo " : ""}iptables ${iptablesRule}`
              );
            }

            this.appliedRules.push({
              type: "firewall",
              rule: `${rule.description || `${action} ${protocol}/${port} ${chain}`}`,
              success: true,
            });
          }
        } catch (error) {
          const errorMsg = `Failed to apply firewall rule for port ${port}: ${error instanceof Error ? error.message : "Unknown error"}`;
          errors.push(errorMsg);
          this.appliedRules.push({
            type: "firewall",
            rule: `${rule.description || `${action} ${protocol}/${port}`}`,
            success: false,
            error: errorMsg,
          });
        }
      }
    }

    return { success: errors.length === 0, errors };
  }

  /**
   * Apply traffic control (tc) for latency, packet loss, and bandwidth
   */
  async applyTrafficControl(options: {
    latencyMs?: number;
    latencyJitterMs?: number;
    packetLossPercent?: number;
    bandwidth?: { download: number; upload: number };
  }): Promise<{ success: boolean; errors?: string[] }> {
    const errors: string[] = [];
    const iface = this.options.networkInterface;
    logInfo(
      "NetworkSimulator",
      `Applying traffic control on interface ${iface}`
    );

    // Build netem parameters
    const netemParams: string[] = [];

    // Latency
    if (options.latencyMs && options.latencyMs > 0) {
      if (options.latencyJitterMs && options.latencyJitterMs > 0) {
        netemParams.push(
          `delay ${options.latencyMs}ms ${options.latencyJitterMs}ms distribution normal`
        );
      } else {
        netemParams.push(`delay ${options.latencyMs}ms`);
      }
    }

    // Packet loss
    if (options.packetLossPercent && options.packetLossPercent > 0) {
      netemParams.push(`loss ${options.packetLossPercent}%`);
    }

    // Bandwidth throttling (requires tbf qdisc)
    if (options.bandwidth) {
      const downloadKbit = options.bandwidth.download * 1000; // Mbps to kbit
      netemParams.push(`rate ${downloadKbit}kbit`);
    }

    if (netemParams.length === 0) {
      logDebug("NetworkSimulator", "No traffic control parameters to apply");
      return { success: true };
    }

    try {
      // First, clear any existing qdisc
      try {
        await this.runCommand(
          `${this.options.useSudo ? "sudo " : ""}tc qdisc del dev ${iface} root 2>/dev/null || true`
        );
      } catch {
        // Ignore error if no qdisc exists
      }

      // Apply netem qdisc with all parameters
      const netemCmd = `tc qdisc add dev ${iface} root netem ${netemParams.join(" ")}`;

      if (!this.options.dryRun) {
        await this.runCommand(
          `${this.options.useSudo ? "sudo " : ""}${netemCmd}`
        );
      }

      this.appliedRules.push({
        type: "tc",
        rule: netemCmd,
        success: true,
      });

      logInfo(
        "NetworkSimulator",
        `Traffic control applied: latency=${options.latencyMs}ms, loss=${options.packetLossPercent}%, bandwidth=${options.bandwidth?.download}Mbps`
      );
    } catch (error) {
      const errorMsg = `Failed to apply traffic control: ${error instanceof Error ? error.message : "Unknown error"}`;
      errors.push(errorMsg);
      this.appliedRules.push({
        type: "tc",
        rule: "Traffic control configuration",
        success: false,
        error: errorMsg,
      });
    }

    return { success: errors.length === 0, errors };
  }

  /**
   * Configure DNS servers
   */
  async configureDns(dns: NetworkConfig["dns"]): Promise<{
    success: boolean;
    errors?: string[];
  }> {
    if (!dns) return { success: true };

    const errors: string[] = [];
    logInfo("NetworkSimulator", `Configuring DNS servers`);

    try {
      // Build resolv.conf content
      let resolvConf = "";

      // Add search domains
      if (dns.search_domains && dns.search_domains.length > 0) {
        resolvConf += `search ${dns.search_domains.join(" ")}\n`;
      }

      // Add nameservers
      for (const server of dns.servers || []) {
        resolvConf += `nameserver ${server}\n`;
      }

      if (resolvConf) {
        const cmd = this.options.useSudo
          ? `echo '${resolvConf}' | sudo tee /etc/resolv.conf > /dev/null`
          : `echo '${resolvConf}' > /etc/resolv.conf`;

        if (!this.options.dryRun) {
          await this.runCommand(cmd);
        }

        this.appliedRules.push({
          type: "dns",
          rule: `Configure ${dns.servers?.length || 0} DNS servers`,
          success: true,
        });
      }
    } catch (error) {
      const errorMsg = `Failed to configure DNS: ${error instanceof Error ? error.message : "Unknown error"}`;
      errors.push(errorMsg);
      this.appliedRules.push({
        type: "dns",
        rule: "DNS configuration",
        success: false,
        error: errorMsg,
      });
    }

    return { success: errors.length === 0, errors };
  }

  /**
   * Configure proxy settings
   */
  async configureProxy(proxy: NonNullable<NetworkConfig["proxy"]>): Promise<{
    success: boolean;
    errors?: string[];
  }> {
    const errors: string[] = [];
    logInfo("NetworkSimulator", `Configuring proxy settings`);

    try {
      const envVars: string[] = [];

      if (proxy.http_proxy) {
        envVars.push(`export http_proxy="${proxy.http_proxy}"`);
        envVars.push(`export HTTP_PROXY="${proxy.http_proxy}"`);
      }

      if (proxy.https_proxy) {
        envVars.push(`export https_proxy="${proxy.https_proxy}"`);
        envVars.push(`export HTTPS_PROXY="${proxy.https_proxy}"`);
      }

      if (proxy.no_proxy && proxy.no_proxy.length > 0) {
        const noProxyList = proxy.no_proxy.join(",");
        envVars.push(`export no_proxy="${noProxyList}"`);
        envVars.push(`export NO_PROXY="${noProxyList}"`);
      }

      if (envVars.length > 0) {
        const proxyConfig = envVars.join("\n");

        // Add to /etc/environment for system-wide proxy
        const cmd = this.options.useSudo
          ? `echo '${proxyConfig}' | sudo tee -a /etc/environment > /dev/null`
          : `echo '${proxyConfig}' >> /etc/environment`;

        if (!this.options.dryRun) {
          await this.runCommand(cmd);
        }

        // Also add to current shell profile
        const profileCmd = `echo '${proxyConfig}' >> ~/.bashrc`;
        if (!this.options.dryRun) {
          await this.runCommand(profileCmd);
        }

        this.appliedRules.push({
          type: "proxy",
          rule: `Configure proxy: ${proxy.http_proxy}`,
          success: true,
        });
      }
    } catch (error) {
      const errorMsg = `Failed to configure proxy: ${error instanceof Error ? error.message : "Unknown error"}`;
      errors.push(errorMsg);
      this.appliedRules.push({
        type: "proxy",
        rule: "Proxy configuration",
        success: false,
        error: errorMsg,
      });
    }

    return { success: errors.length === 0, errors };
  }

  /**
   * Setup captive portal simulation
   */
  async setupCaptivePortal(captivePortal: NonNullable<NetworkConfig["captive_portal"]>): Promise<{
    success: boolean;
    errors?: string[];
  }> {
    const errors: string[] = [];
    logInfo("NetworkSimulator", `Setting up captive portal simulation`);

    try {
      const portalUrl = captivePortal.url || "http://captive.portal.local";
      const redirectUrl = portalUrl;

      // Create captive portal state
      this.captivePortalState = {
        enabled: true,
        authenticated: false,
        portalUrl,
        redirectUrl,
      };

      // Setup iptables rules to redirect HTTP traffic to portal
      // This simulates the captive portal behavior
      const redirectRules = [
        // Mark all HTTP traffic as needing redirect
        `-t nat -A OUTPUT -p tcp --dport 80 -j DNAT --to-destination 127.0.0.1:8080`,
        // Allow local portal
        `-A OUTPUT -d 127.0.0.1 -p tcp --dport 8080 -j ACCEPT`,
      ];

      // Create a simple HTML redirect page
      const portalHtml = `<!DOCTYPE html>
<html>
<head>
    <title>Captive Portal - Login Required</title>
    <meta http-equiv="refresh" content="0; url=${portalUrl}">
</head>
<body>
    <h1>Network Login Required</h1>
    <p>Please <a href="${portalUrl}">click here</a> to authenticate.</p>
</body>
</html>`;

      // Save the portal page
      if (!this.options.dryRun) {
        await this.runCommand(
          `${this.options.useSudo ? "sudo " : ""}mkdir -p /var/www/captive-portal`
        );
        await this.runCommand(
          `echo '${portalHtml}' | ${this.options.useSudo ? "sudo " : ""}tee /var/www/captive-portal/index.html > /dev/null`
        );

        // Start a simple HTTP server for the portal (using python)
        // Note: This runs in background
        await this.runCommand(
          `cd /var/www/captive-portal && ${this.options.useSudo ? "sudo " : ""}python3 -m http.server 8080 &`
        ).catch(() => {
          // Ignore if python is not available
          logWarning(
            "NetworkSimulator",
            "Could not start captive portal server (python3 not available)"
          );
        });
      }

      this.appliedRules.push({
        type: "captive_portal",
        rule: `Setup captive portal at ${portalUrl}`,
        success: true,
      });

      logInfo(
        "NetworkSimulator",
        `Captive portal configured: ${portalUrl}`
      );
    } catch (error) {
      const errorMsg = `Failed to setup captive portal: ${error instanceof Error ? error.message : "Unknown error"}`;
      errors.push(errorMsg);
      this.appliedRules.push({
        type: "captive_portal",
        rule: "Captive portal setup",
        success: false,
        error: errorMsg,
      });
    }

    return { success: errors.length === 0, errors };
  }

  /**
   * Authenticate with captive portal (for test flows)
   */
  async authenticateCaptivePortal(): Promise<boolean> {
    if (!this.captivePortalState) {
      logWarning("NetworkSimulator", "No captive portal configured");
      return false;
    }

    try {
      // Remove the redirect rules
      await this.runCommand(
        `${this.options.useSudo ? "sudo " : ""}iptables -t nat -D OUTPUT -p tcp --dport 80 -j DNAT --to-destination 127.0.0.1:8080 2>/dev/null || true`
      );

      this.captivePortalState.authenticated = true;
      logInfo("NetworkSimulator", "Captive portal authenticated");
      return true;
    } catch (error) {
      logError(
        "NetworkSimulator",
        `Failed to authenticate captive portal: ${error instanceof Error ? error.message : "Unknown error"}`
      );
      return false;
    }
  }

  /**
   * Get captive portal state
   */
  getCaptivePortalState(): CaptivePortalState | null {
    return this.captivePortalState;
  }

  /**
   * Reset network configuration (remove all applied rules)
   */
  async reset(): Promise<{ success: boolean; errors?: string[] }> {
    const errors: string[] = [];
    logInfo("NetworkSimulator", "Resetting network configuration");

    try {
      // Flush iptables rules
      await this.runCommand(
        `${this.options.useSudo ? "sudo " : ""}iptables -F`
      );
      await this.runCommand(
        `${this.options.useSudo ? "sudo " : ""}iptables -t nat -F`
      );
      await this.runCommand(
        `${this.options.useSudo ? "sudo " : ""}iptables -P INPUT ACCEPT`
      );
      await this.runCommand(
        `${this.options.useSudo ? "sudo " : ""}iptables -P OUTPUT ACCEPT`
      );

      // Remove traffic control
      await this.runCommand(
        `${this.options.useSudo ? "sudo " : ""}tc qdisc del dev ${this.options.networkInterface} root 2>/dev/null || true`
      );

      // Reset DNS (restore default)
      await this.runCommand(
        `echo "nameserver 8.8.8.8\\nnameserver 8.8.4.4" | ${this.options.useSudo ? "sudo " : ""}tee /etc/resolv.conf > /dev/null`
      );

      this.appliedRules = [];
      this.captivePortalState = null;

      logInfo("NetworkSimulator", "Network configuration reset complete");
    } catch (error) {
      const errorMsg = `Failed to reset network configuration: ${error instanceof Error ? error.message : "Unknown error"}`;
      errors.push(errorMsg);
    }

    return { success: errors.length === 0, errors };
  }

  /**
   * Get list of applied rules
   */
  getAppliedRules(): AppliedRule[] {
    return [...this.appliedRules];
  }

  /**
   * Check if a domain is blocked
   */
  async isDomainBlocked(domain: string): Promise<boolean> {
    try {
      // Try to ping the domain - if it resolves to localhost or fails, it's blocked
      const result = await this.runCommand(
        `ping -c 1 -W 2 ${domain} 2>&1 || echo "BLOCKED"`
      );
      return (
        result.includes("BLOCKED") ||
        result.includes("127.0.0.1") ||
        result.includes("unreachable")
      );
    } catch {
      return true; // Assume blocked if command fails
    }
  }

  /**
   * Simulate network quality issues
   */
  async simulateNetworkIssue(
    issue: "disconnect" | "high_latency" | "packet_loss",
    durationMs: number = 5000
  ): Promise<void> {
    const iface = this.options.networkInterface;

    switch (issue) {
      case "disconnect":
        logInfo("NetworkSimulator", `Simulating network disconnect for ${durationMs}ms`);
        await this.runCommand(
          `${this.options.useSudo ? "sudo " : ""}ip link set ${iface} down`
        );
        await new Promise((resolve) => setTimeout(resolve, durationMs));
        await this.runCommand(
          `${this.options.useSudo ? "sudo " : ""}ip link set ${iface} up`
        );
        break;

      case "high_latency":
        logInfo("NetworkSimulator", `Simulating high latency for ${durationMs}ms`);
        await this.runCommand(
          `${this.options.useSudo ? "sudo " : ""}tc qdisc add dev ${iface} root netem delay 2000ms`
        );
        await new Promise((resolve) => setTimeout(resolve, durationMs));
        await this.runCommand(
          `${this.options.useSudo ? "sudo " : ""}tc qdisc del dev ${iface} root 2>/dev/null || true`
        );
        break;

      case "packet_loss":
        logInfo("NetworkSimulator", `Simulating packet loss for ${durationMs}ms`);
        await this.runCommand(
          `${this.options.useSudo ? "sudo " : ""}tc qdisc add dev ${iface} root netem loss 50%`
        );
        await new Promise((resolve) => setTimeout(resolve, durationMs));
        await this.runCommand(
          `${this.options.useSudo ? "sudo " : ""}tc qdisc del dev ${iface} root 2>/dev/null || true`
        );
        break;
    }
  }

  /**
   * Run a command in the sandbox
   */
  private async runCommand(command: string): Promise<string> {
    logDebug("NetworkSimulator", `Running command: ${command}`);

    const result = await this.sandbox.commands.run(command, {
      timeoutMs: this.options.commandTimeout,
    });

    if (result.exitCode !== 0 && result.stderr) {
      throw new Error(result.stderr);
    }

    return result.stdout || "";
  }
}

// ============================================================================
// Factory function
// ============================================================================

/**
 * Create a network simulator instance for a sandbox
 */
export function createNetworkSimulator(
  sandbox: Sandbox,
  options?: NetworkSimulatorOptions
): NetworkSimulator {
  return new NetworkSimulator(sandbox, options);
}

// ============================================================================
// Utility functions
// ============================================================================

/**
 * Generate iptables rules from a network config
 */
export function generateIptablesRules(config: NetworkConfig): string[] {
  const rules: string[] = [];

  // Block domains
  for (const domain of config.blocked_domains || []) {
    if (!domain.includes("*")) {
      rules.push(`-A OUTPUT -d ${domain} -j REJECT --reject-with icmp-host-unreachable`);
    }
  }

  // Firewall rules
  if (config.firewall?.rules) {
    for (const rule of config.firewall.rules) {
      const action = rule.action === "block" ? "REJECT" : "ACCEPT";
      const ports = rule.port ? [rule.port] : rule.ports || [];

      for (const port of ports) {
        if (rule.direction === "inbound" || rule.direction === "both") {
          rules.push(`-A INPUT -p ${rule.protocol} --dport ${port} -j ${action}`);
        }
        if (rule.direction === "outbound" || rule.direction === "both") {
          rules.push(`-A OUTPUT -p ${rule.protocol} --dport ${port} -j ${action}`);
        }
      }
    }
  }

  return rules;
}

/**
 * Generate tc (traffic control) commands from a network config
 */
export function generateTcCommands(
  config: NetworkConfig,
  iface: string = "eth0"
): string[] {
  const commands: string[] = [];

  // Clear existing qdisc
  commands.push(`tc qdisc del dev ${iface} root 2>/dev/null || true`);

  // Build netem parameters
  const netemParams: string[] = [];

  if (config.latency_ms > 0) {
    const jitter = (config as unknown as Record<string, number>).latency_jitter_ms;
    if (jitter) {
      netemParams.push(`delay ${config.latency_ms}ms ${jitter}ms distribution normal`);
    } else {
      netemParams.push(`delay ${config.latency_ms}ms`);
    }
  }

  if (config.packet_loss_percent && config.packet_loss_percent > 0) {
    netemParams.push(`loss ${config.packet_loss_percent}%`);
  }

  if (config.bandwidth) {
    const rateKbit = config.bandwidth.download * 1000;
    netemParams.push(`rate ${rateKbit}kbit`);
  }

  if (netemParams.length > 0) {
    commands.push(`tc qdisc add dev ${iface} root netem ${netemParams.join(" ")}`);
  }

  return commands;
}
