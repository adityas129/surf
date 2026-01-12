// Realistic synthetic test data for enterprise ITSM testing

export type Priority = "High" | "Medium" | "Low";
export type BusinessUnit = "Engineering" | "Sales" | "Customer Support" | "Marketing" | "Finance";
export type StandardCategory = "Security" | "Productivity";

export interface UserFlow {
  id: string;
  name: string;
  priority: Priority;
  businessUnit: BusinessUnit | StandardCategory;
  applications: string[];
  isStandard?: boolean;
}

export interface DeviceConfiguration {
  id: string;
  name: string;
  os: string;
  osVersion: string;
  globalProtectVersion: string;
  zoomVersion: string;
  digitalGuardianVersion: string;
  cortexXdrVersion: string;
}

export interface Network {
  id: string;
  name: string;
  region: string;
  type: "cellular" | "wifi" | "corporate" | "restricted";
}

export interface Application {
  id: string;
  name: string;
  category: "productivity" | "security" | "communication" | "development" | "business";
}

// Applications used across the enterprise
export const applications: Application[] = [
  { id: "salesforce", name: "Salesforce", category: "business" },
  { id: "jira", name: "Jira", category: "development" },
  { id: "outlook", name: "Outlook", category: "communication" },
  { id: "slack", name: "Slack", category: "communication" },
  { id: "zoom", name: "Zoom", category: "communication" },
  { id: "teams", name: "Microsoft Teams", category: "communication" },
  { id: "confluence", name: "Confluence", category: "productivity" },
  { id: "github", name: "GitHub", category: "development" },
  { id: "servicenow", name: "ServiceNow", category: "business" },
  { id: "workday", name: "Workday", category: "business" },
  { id: "vscode", name: "VS Code", category: "development" },
  { id: "figma", name: "Figma", category: "productivity" },
  { id: "notion", name: "Notion", category: "productivity" },
  { id: "asana", name: "Asana", category: "productivity" },
  { id: "hubspot", name: "HubSpot", category: "business" },
  { id: "zendesk", name: "Zendesk", category: "business" },
  { id: "datadog", name: "Datadog", category: "development" },
  { id: "aws-console", name: "AWS Console", category: "development" },
  { id: "gcp-console", name: "GCP Console", category: "development" },
  { id: "okta", name: "Okta", category: "security" },
  { id: "1password", name: "1Password", category: "security" },
  { id: "gmail", name: "Gmail", category: "communication" },
  { id: "google-drive", name: "Google Drive", category: "productivity" },
  { id: "dropbox", name: "Dropbox", category: "productivity" },
  { id: "box", name: "Box", category: "productivity" },
];

// Networks for testing
export const networks: Network[] = [
  { id: "corporate-hq", name: "Corporate HQ", region: "US", type: "corporate" },
  { id: "corporate-emea", name: "Corporate EMEA", region: "EU", type: "corporate" },
  { id: "corporate-apac", name: "Corporate APAC", region: "APAC", type: "corporate" },
  { id: "airplane-wifi", name: "Airplane Wi-Fi", region: "Global", type: "restricted" },
  { id: "hotel-wifi", name: "Hotel Wi-Fi", region: "Global", type: "wifi" },
  { id: "coffee-shop", name: "Coffee Shop Wi-Fi", region: "Global", type: "wifi" },
  { id: "tmobile-us", name: "T-Mobile 5G", region: "US", type: "cellular" },
  { id: "att-us", name: "AT&T 5G", region: "US", type: "cellular" },
  { id: "verizon-us", name: "Verizon 5G", region: "US", type: "cellular" },
  { id: "rogers-ca", name: "Rogers 5G", region: "CA", type: "cellular" },
  { id: "bell-ca", name: "Bell 5G", region: "CA", type: "cellular" },
  { id: "ee-uk", name: "EE 5G", region: "UK", type: "cellular" },
  { id: "vodafone-eu", name: "Vodafone 5G", region: "EU", type: "cellular" },
  { id: "ntt-jp", name: "NTT Docomo 5G", region: "JP", type: "cellular" },
  { id: "ipv6-only", name: "IPv6-Only Network", region: "Global", type: "restricted" },
  { id: "customer-vpn", name: "Customer VPN Tunnel", region: "Global", type: "restricted" },
  { id: "guest-wifi", name: "Guest Wi-Fi", region: "Global", type: "wifi" },
  { id: "home-fiber", name: "Home Fiber", region: "Global", type: "wifi" },
];

// 33 Device Configurations
export const deviceConfigurations: DeviceConfiguration[] = [
  // Windows configurations
  { id: "win-1", name: "Windows 11 Pro - Latest", os: "Windows", osVersion: "11 23H2", globalProtectVersion: "6.2.1", zoomVersion: "5.17.5", digitalGuardianVersion: "8.1.0", cortexXdrVersion: "8.3.0" },
  { id: "win-2", name: "Windows 11 Pro - Previous", os: "Windows", osVersion: "11 22H2", globalProtectVersion: "6.2.0", zoomVersion: "5.17.0", digitalGuardianVersion: "8.0.5", cortexXdrVersion: "8.2.1" },
  { id: "win-3", name: "Windows 11 Enterprise", os: "Windows", osVersion: "11 23H2", globalProtectVersion: "6.2.1", zoomVersion: "5.17.5", digitalGuardianVersion: "8.1.0", cortexXdrVersion: "8.3.0" },
  { id: "win-4", name: "Windows 10 22H2 - Standard", os: "Windows", osVersion: "10 22H2", globalProtectVersion: "6.1.4", zoomVersion: "5.16.10", digitalGuardianVersion: "7.9.2", cortexXdrVersion: "8.1.0" },
  { id: "win-5", name: "Windows 10 22H2 - Legacy GP", os: "Windows", osVersion: "10 22H2", globalProtectVersion: "6.0.8", zoomVersion: "5.16.10", digitalGuardianVersion: "7.9.2", cortexXdrVersion: "8.1.0" },
  { id: "win-6", name: "Windows 10 21H2 - EOL Soon", os: "Windows", osVersion: "10 21H2", globalProtectVersion: "6.0.5", zoomVersion: "5.15.0", digitalGuardianVersion: "7.8.0", cortexXdrVersion: "8.0.0" },
  { id: "win-7", name: "Windows 11 - Beta GP", os: "Windows", osVersion: "11 23H2", globalProtectVersion: "6.3.0-beta", zoomVersion: "5.17.5", digitalGuardianVersion: "8.1.0", cortexXdrVersion: "8.3.0" },
  { id: "win-8", name: "Windows Server 2022", os: "Windows Server", osVersion: "2022", globalProtectVersion: "6.2.1", zoomVersion: "N/A", digitalGuardianVersion: "8.1.0", cortexXdrVersion: "8.3.0" },
  { id: "win-9", name: "Windows 11 ARM", os: "Windows", osVersion: "11 23H2 ARM", globalProtectVersion: "6.2.1", zoomVersion: "5.17.5", digitalGuardianVersion: "8.1.0", cortexXdrVersion: "8.3.0" },
  { id: "win-10", name: "Windows 10 LTSC", os: "Windows", osVersion: "10 LTSC 2021", globalProtectVersion: "6.1.4", zoomVersion: "5.16.10", digitalGuardianVersion: "7.9.2", cortexXdrVersion: "8.1.0" },

  // macOS configurations
  { id: "mac-1", name: "macOS Sonoma - Latest", os: "macOS", osVersion: "14.3", globalProtectVersion: "6.2.1", zoomVersion: "5.17.5", digitalGuardianVersion: "8.1.0", cortexXdrVersion: "8.3.0" },
  { id: "mac-2", name: "macOS Sonoma - Previous", os: "macOS", osVersion: "14.2", globalProtectVersion: "6.2.0", zoomVersion: "5.17.0", digitalGuardianVersion: "8.0.5", cortexXdrVersion: "8.2.1" },
  { id: "mac-3", name: "macOS Ventura - Latest", os: "macOS", osVersion: "13.6", globalProtectVersion: "6.2.1", zoomVersion: "5.17.5", digitalGuardianVersion: "8.1.0", cortexXdrVersion: "8.3.0" },
  { id: "mac-4", name: "macOS Ventura - Standard", os: "macOS", osVersion: "13.5", globalProtectVersion: "6.1.4", zoomVersion: "5.16.10", digitalGuardianVersion: "7.9.2", cortexXdrVersion: "8.1.0" },
  { id: "mac-5", name: "macOS Monterey", os: "macOS", osVersion: "12.7", globalProtectVersion: "6.0.8", zoomVersion: "5.16.10", digitalGuardianVersion: "7.9.2", cortexXdrVersion: "8.0.0" },
  { id: "mac-6", name: "macOS Sonoma M3", os: "macOS", osVersion: "14.3 (M3)", globalProtectVersion: "6.2.1", zoomVersion: "5.17.5", digitalGuardianVersion: "8.1.0", cortexXdrVersion: "8.3.0" },
  { id: "mac-7", name: "macOS Sonoma M2", os: "macOS", osVersion: "14.3 (M2)", globalProtectVersion: "6.2.1", zoomVersion: "5.17.5", digitalGuardianVersion: "8.1.0", cortexXdrVersion: "8.3.0" },
  { id: "mac-8", name: "macOS Sonoma M1", os: "macOS", osVersion: "14.3 (M1)", globalProtectVersion: "6.2.1", zoomVersion: "5.17.5", digitalGuardianVersion: "8.1.0", cortexXdrVersion: "8.3.0" },
  { id: "mac-9", name: "macOS Sonoma Intel", os: "macOS", osVersion: "14.3 (Intel)", globalProtectVersion: "6.2.1", zoomVersion: "5.17.5", digitalGuardianVersion: "8.1.0", cortexXdrVersion: "8.3.0" },
  { id: "mac-10", name: "macOS Beta", os: "macOS", osVersion: "15.0 Beta", globalProtectVersion: "6.3.0-beta", zoomVersion: "5.17.5", digitalGuardianVersion: "8.1.0", cortexXdrVersion: "8.3.0" },

  // Linux configurations
  { id: "linux-1", name: "Ubuntu 22.04 LTS", os: "Linux", osVersion: "Ubuntu 22.04", globalProtectVersion: "6.2.1", zoomVersion: "5.17.5", digitalGuardianVersion: "8.0.0", cortexXdrVersion: "8.2.0" },
  { id: "linux-2", name: "Ubuntu 20.04 LTS", os: "Linux", osVersion: "Ubuntu 20.04", globalProtectVersion: "6.1.4", zoomVersion: "5.16.10", digitalGuardianVersion: "7.9.0", cortexXdrVersion: "8.0.0" },
  { id: "linux-3", name: "RHEL 9", os: "Linux", osVersion: "RHEL 9.3", globalProtectVersion: "6.2.1", zoomVersion: "5.17.5", digitalGuardianVersion: "8.0.0", cortexXdrVersion: "8.2.0" },
  { id: "linux-4", name: "RHEL 8", os: "Linux", osVersion: "RHEL 8.9", globalProtectVersion: "6.1.4", zoomVersion: "5.16.10", digitalGuardianVersion: "7.9.0", cortexXdrVersion: "8.0.0" },
  { id: "linux-5", name: "Fedora 39", os: "Linux", osVersion: "Fedora 39", globalProtectVersion: "6.2.1", zoomVersion: "5.17.5", digitalGuardianVersion: "8.0.0", cortexXdrVersion: "8.2.0" },

  // iOS configurations
  { id: "ios-1", name: "iOS 17 - iPhone 15 Pro", os: "iOS", osVersion: "17.3", globalProtectVersion: "6.2.1", zoomVersion: "5.17.5", digitalGuardianVersion: "N/A", cortexXdrVersion: "N/A" },
  { id: "ios-2", name: "iOS 17 - iPhone 14", os: "iOS", osVersion: "17.3", globalProtectVersion: "6.2.1", zoomVersion: "5.17.5", digitalGuardianVersion: "N/A", cortexXdrVersion: "N/A" },
  { id: "ios-3", name: "iOS 16 - iPhone 13", os: "iOS", osVersion: "16.7", globalProtectVersion: "6.1.4", zoomVersion: "5.16.10", digitalGuardianVersion: "N/A", cortexXdrVersion: "N/A" },
  { id: "ios-4", name: "iPadOS 17 - iPad Pro", os: "iPadOS", osVersion: "17.3", globalProtectVersion: "6.2.1", zoomVersion: "5.17.5", digitalGuardianVersion: "N/A", cortexXdrVersion: "N/A" },

  // Android configurations
  { id: "android-1", name: "Android 14 - Pixel 8", os: "Android", osVersion: "14", globalProtectVersion: "6.2.1", zoomVersion: "5.17.5", digitalGuardianVersion: "N/A", cortexXdrVersion: "N/A" },
  { id: "android-2", name: "Android 14 - Samsung S24", os: "Android", osVersion: "14 (OneUI 6)", globalProtectVersion: "6.2.1", zoomVersion: "5.17.5", digitalGuardianVersion: "N/A", cortexXdrVersion: "N/A" },
  { id: "android-3", name: "Android 13 - Pixel 7", os: "Android", osVersion: "13", globalProtectVersion: "6.1.4", zoomVersion: "5.16.10", digitalGuardianVersion: "N/A", cortexXdrVersion: "N/A" },
  { id: "android-4", name: "Android 13 - Samsung S23", os: "Android", osVersion: "13 (OneUI 5)", globalProtectVersion: "6.1.4", zoomVersion: "5.16.10", digitalGuardianVersion: "N/A", cortexXdrVersion: "N/A" },
];

// User flows for each business unit (167 total across 5 business units = ~33 each, plus 25 standard)
export const userFlows: UserFlow[] = [
  // ==================== ENGINEERING (34 flows) ====================
  { id: "eng-1", name: "Clone private repository from GitHub", priority: "High", businessUnit: "Engineering", applications: ["github", "vscode"] },
  { id: "eng-2", name: "Push code changes to remote branch", priority: "High", businessUnit: "Engineering", applications: ["github", "vscode"] },
  { id: "eng-3", name: "Create and merge pull request", priority: "High", businessUnit: "Engineering", applications: ["github"] },
  { id: "eng-4", name: "Run local development server", priority: "High", businessUnit: "Engineering", applications: ["vscode"] },
  { id: "eng-5", name: "Connect to staging database via SSH tunnel", priority: "High", businessUnit: "Engineering", applications: ["vscode"] },
  { id: "eng-6", name: "Deploy to production via CI/CD pipeline", priority: "High", businessUnit: "Engineering", applications: ["github", "aws-console"] },
  { id: "eng-7", name: "Access AWS Console and manage EC2 instances", priority: "High", businessUnit: "Engineering", applications: ["aws-console"] },
  { id: "eng-8", name: "View and query Datadog dashboards", priority: "Medium", businessUnit: "Engineering", applications: ["datadog"] },
  { id: "eng-9", name: "Create Jira ticket from VS Code", priority: "Medium", businessUnit: "Engineering", applications: ["jira", "vscode"] },
  { id: "eng-10", name: "Review code in GitHub web interface", priority: "Medium", businessUnit: "Engineering", applications: ["github"] },
  { id: "eng-11", name: "Access GCP Console for cloud resources", priority: "High", businessUnit: "Engineering", applications: ["gcp-console"] },
  { id: "eng-12", name: "Run npm install with private registry", priority: "Medium", businessUnit: "Engineering", applications: ["vscode"] },
  { id: "eng-13", name: "Debug production issue via remote session", priority: "High", businessUnit: "Engineering", applications: ["datadog", "aws-console"] },
  { id: "eng-14", name: "Access internal documentation wiki", priority: "Medium", businessUnit: "Engineering", applications: ["confluence"] },
  { id: "eng-15", name: "Join engineering standup via Zoom", priority: "Medium", businessUnit: "Engineering", applications: ["zoom", "slack"] },
  { id: "eng-16", name: "Share screen during code review", priority: "Medium", businessUnit: "Engineering", applications: ["zoom"] },
  { id: "eng-17", name: "Post build status to Slack channel", priority: "Low", businessUnit: "Engineering", applications: ["slack", "github"] },
  { id: "eng-18", name: "Access secrets manager for API keys", priority: "High", businessUnit: "Engineering", applications: ["aws-console"] },
  { id: "eng-19", name: "Run database migrations in staging", priority: "High", businessUnit: "Engineering", applications: ["vscode"] },
  { id: "eng-20", name: "View error logs in CloudWatch", priority: "Medium", businessUnit: "Engineering", applications: ["aws-console"] },
  { id: "eng-21", name: "Access container registry", priority: "Medium", businessUnit: "Engineering", applications: ["aws-console", "gcp-console"] },
  { id: "eng-22", name: "Run automated test suite", priority: "High", businessUnit: "Engineering", applications: ["github", "vscode"] },
  { id: "eng-23", name: "Access Kubernetes dashboard", priority: "Medium", businessUnit: "Engineering", applications: ["aws-console"] },
  { id: "eng-24", name: "Review Datadog alerts and metrics", priority: "Medium", businessUnit: "Engineering", applications: ["datadog"] },
  { id: "eng-25", name: "Update sprint board in Jira", priority: "Medium", businessUnit: "Engineering", applications: ["jira"] },
  { id: "eng-26", name: "Access internal package repository", priority: "Medium", businessUnit: "Engineering", applications: ["vscode"] },
  { id: "eng-27", name: "SSH into bastion host", priority: "High", businessUnit: "Engineering", applications: [] },
  { id: "eng-28", name: "Access Redis cluster dashboard", priority: "Low", businessUnit: "Engineering", applications: ["aws-console"] },
  { id: "eng-29", name: "Review architecture diagrams in Figma", priority: "Low", businessUnit: "Engineering", applications: ["figma"] },
  { id: "eng-30", name: "Join incident response bridge call", priority: "High", businessUnit: "Engineering", applications: ["zoom", "slack", "datadog"] },
  { id: "eng-31", name: "Access API documentation portal", priority: "Low", businessUnit: "Engineering", applications: ["confluence"] },
  { id: "eng-32", name: "Run load testing from local machine", priority: "Medium", businessUnit: "Engineering", applications: ["vscode"] },
  { id: "eng-33", name: "Access feature flag management system", priority: "Medium", businessUnit: "Engineering", applications: [] },
  { id: "eng-34", name: "Review security scan results", priority: "Medium", businessUnit: "Engineering", applications: ["github"] },

  // ==================== SALES (34 flows) ====================
  { id: "sales-1", name: "Update opportunity in Salesforce", priority: "High", businessUnit: "Sales", applications: ["salesforce"] },
  { id: "sales-2", name: "Log call notes in Salesforce", priority: "High", businessUnit: "Sales", applications: ["salesforce"] },
  { id: "sales-3", name: "Create quote/proposal in Salesforce CPQ", priority: "High", businessUnit: "Sales", applications: ["salesforce"] },
  { id: "sales-4", name: "Access Salesforce from airplane Wi-Fi", priority: "High", businessUnit: "Sales", applications: ["salesforce"] },
  { id: "sales-5", name: "Access Salesforce from IPv6-only network", priority: "Medium", businessUnit: "Sales", applications: ["salesforce"] },
  { id: "sales-6", name: "Join customer call via Zoom", priority: "High", businessUnit: "Sales", applications: ["zoom"] },
  { id: "sales-7", name: "Share screen during sales demo", priority: "High", businessUnit: "Sales", applications: ["zoom", "salesforce"] },
  { id: "sales-8", name: "Access Gmail for customer correspondence", priority: "High", businessUnit: "Sales", applications: ["gmail"] },
  { id: "sales-9", name: "Send proposal via email attachment", priority: "High", businessUnit: "Sales", applications: ["gmail", "google-drive"] },
  { id: "sales-10", name: "Access HubSpot for lead management", priority: "Medium", businessUnit: "Sales", applications: ["hubspot"] },
  { id: "sales-11", name: "Update deal stage in HubSpot", priority: "Medium", businessUnit: "Sales", applications: ["hubspot"] },
  { id: "sales-12", name: "Access customer portal for contract status", priority: "Medium", businessUnit: "Sales", applications: ["salesforce"] },
  { id: "sales-13", name: "Schedule meeting via Outlook calendar", priority: "Medium", businessUnit: "Sales", applications: ["outlook"] },
  { id: "sales-14", name: "Post deal update in Slack channel", priority: "Low", businessUnit: "Sales", applications: ["slack"] },
  { id: "sales-15", name: "Access sales playbook in Confluence", priority: "Low", businessUnit: "Sales", applications: ["confluence"] },
  { id: "sales-16", name: "Download customer presentation from Box", priority: "Medium", businessUnit: "Sales", applications: ["box"] },
  { id: "sales-17", name: "Upload signed contract to Salesforce", priority: "High", businessUnit: "Sales", applications: ["salesforce"] },
  { id: "sales-18", name: "Access competitor intelligence dashboard", priority: "Medium", businessUnit: "Sales", applications: [] },
  { id: "sales-19", name: "Generate sales report from Salesforce", priority: "Medium", businessUnit: "Sales", applications: ["salesforce"] },
  { id: "sales-20", name: "View revenue forecast dashboard", priority: "Medium", businessUnit: "Sales", applications: ["salesforce"] },
  { id: "sales-21", name: "Access LinkedIn Sales Navigator", priority: "Medium", businessUnit: "Sales", applications: [] },
  { id: "sales-22", name: "Record Zoom meeting for training", priority: "Low", businessUnit: "Sales", applications: ["zoom"] },
  { id: "sales-23", name: "Access Gong for call recordings", priority: "Medium", businessUnit: "Sales", applications: [] },
  { id: "sales-24", name: "Update territory map in Salesforce", priority: "Low", businessUnit: "Sales", applications: ["salesforce"] },
  { id: "sales-25", name: "Access DocuSign for contract signing", priority: "High", businessUnit: "Sales", applications: [] },
  { id: "sales-26", name: "Send bulk email campaign via HubSpot", priority: "Medium", businessUnit: "Sales", applications: ["hubspot"] },
  { id: "sales-27", name: "Join weekly sales team meeting", priority: "Medium", businessUnit: "Sales", applications: ["zoom", "slack"] },
  { id: "sales-28", name: "Access pricing calculator", priority: "Medium", businessUnit: "Sales", applications: ["salesforce"] },
  { id: "sales-29", name: "Download product spec sheets", priority: "Low", businessUnit: "Sales", applications: ["google-drive", "box"] },
  { id: "sales-30", name: "Access commission statement in Workday", priority: "Medium", businessUnit: "Sales", applications: ["workday"] },
  { id: "sales-31", name: "Create custom Salesforce report", priority: "Low", businessUnit: "Sales", applications: ["salesforce"] },
  { id: "sales-32", name: "Access mobile CRM app on cellular", priority: "High", businessUnit: "Sales", applications: ["salesforce"] },
  { id: "sales-33", name: "View account hierarchy in Salesforce", priority: "Low", businessUnit: "Sales", applications: ["salesforce"] },
  { id: "sales-34", name: "Access regional sales dashboard", priority: "Medium", businessUnit: "Sales", applications: ["salesforce"] },

  // ==================== CUSTOMER SUPPORT (33 flows) ====================
  { id: "cs-1", name: "Create new support ticket in Zendesk", priority: "High", businessUnit: "Customer Support", applications: ["zendesk"] },
  { id: "cs-2", name: "Update ticket status and resolution", priority: "High", businessUnit: "Customer Support", applications: ["zendesk"] },
  { id: "cs-3", name: "Access customer account in Salesforce", priority: "High", businessUnit: "Customer Support", applications: ["salesforce", "zendesk"] },
  { id: "cs-4", name: "SSH into customer environment for debugging", priority: "High", businessUnit: "Customer Support", applications: [] },
  { id: "cs-5", name: "Join customer troubleshooting call", priority: "High", businessUnit: "Customer Support", applications: ["zoom"] },
  { id: "cs-6", name: "Share screen to guide customer", priority: "High", businessUnit: "Customer Support", applications: ["zoom"] },
  { id: "cs-7", name: "Access knowledge base in Confluence", priority: "Medium", businessUnit: "Customer Support", applications: ["confluence"] },
  { id: "cs-8", name: "Escalate ticket to engineering via Jira", priority: "High", businessUnit: "Customer Support", applications: ["jira", "zendesk"] },
  { id: "cs-9", name: "Post customer update in Slack", priority: "Medium", businessUnit: "Customer Support", applications: ["slack"] },
  { id: "cs-10", name: "Access ServiceNow for internal IT issues", priority: "Medium", businessUnit: "Customer Support", applications: ["servicenow"] },
  { id: "cs-11", name: "Send customer follow-up email", priority: "Medium", businessUnit: "Customer Support", applications: ["gmail", "outlook"] },
  { id: "cs-12", name: "Access remote desktop for customer system", priority: "High", businessUnit: "Customer Support", applications: [] },
  { id: "cs-13", name: "View customer usage metrics", priority: "Medium", businessUnit: "Customer Support", applications: ["datadog"] },
  { id: "cs-14", name: "Access customer logs in CloudWatch", priority: "High", businessUnit: "Customer Support", applications: ["aws-console"] },
  { id: "cs-15", name: "Create bug report from customer issue", priority: "Medium", businessUnit: "Customer Support", applications: ["jira"] },
  { id: "cs-16", name: "Access customer contract details", priority: "Medium", businessUnit: "Customer Support", applications: ["salesforce"] },
  { id: "cs-17", name: "Update knowledge base article", priority: "Low", businessUnit: "Customer Support", applications: ["confluence"] },
  { id: "cs-18", name: "Access chat support queue", priority: "High", businessUnit: "Customer Support", applications: ["zendesk"] },
  { id: "cs-19", name: "Transfer call to specialist team", priority: "Medium", businessUnit: "Customer Support", applications: ["zoom"] },
  { id: "cs-20", name: "Record customer call for QA", priority: "Low", businessUnit: "Customer Support", applications: ["zoom"] },
  { id: "cs-21", name: "Access SLA dashboard", priority: "Medium", businessUnit: "Customer Support", applications: ["zendesk"] },
  { id: "cs-22", name: "Generate customer support report", priority: "Low", businessUnit: "Customer Support", applications: ["zendesk"] },
  { id: "cs-23", name: "Access customer health score", priority: "Medium", businessUnit: "Customer Support", applications: ["salesforce"] },
  { id: "cs-24", name: "Schedule customer check-in meeting", priority: "Low", businessUnit: "Customer Support", applications: ["outlook", "zoom"] },
  { id: "cs-25", name: "Access API documentation for customer", priority: "Medium", businessUnit: "Customer Support", applications: ["confluence"] },
  { id: "cs-26", name: "Run diagnostic script on customer data", priority: "High", businessUnit: "Customer Support", applications: [] },
  { id: "cs-27", name: "Access customer feature request board", priority: "Low", businessUnit: "Customer Support", applications: ["jira"] },
  { id: "cs-28", name: "View customer NPS responses", priority: "Low", businessUnit: "Customer Support", applications: ["zendesk"] },
  { id: "cs-29", name: "Access training materials for new product", priority: "Low", businessUnit: "Customer Support", applications: ["confluence"] },
  { id: "cs-30", name: "Update customer contact information", priority: "Low", businessUnit: "Customer Support", applications: ["salesforce", "zendesk"] },
  { id: "cs-31", name: "Access incident management system", priority: "High", businessUnit: "Customer Support", applications: ["servicenow"] },
  { id: "cs-32", name: "Create customer onboarding ticket", priority: "Medium", businessUnit: "Customer Support", applications: ["zendesk", "jira"] },
  { id: "cs-33", name: "Access customer backup configuration", priority: "High", businessUnit: "Customer Support", applications: ["aws-console"] },

  // ==================== MARKETING (33 flows) ====================
  { id: "mkt-1", name: "Create campaign in HubSpot", priority: "High", businessUnit: "Marketing", applications: ["hubspot"] },
  { id: "mkt-2", name: "Design landing page in Figma", priority: "High", businessUnit: "Marketing", applications: ["figma"] },
  { id: "mkt-3", name: "Upload creative assets to Google Drive", priority: "Medium", businessUnit: "Marketing", applications: ["google-drive"] },
  { id: "mkt-4", name: "Schedule social media posts", priority: "Medium", businessUnit: "Marketing", applications: [] },
  { id: "mkt-5", name: "Access analytics dashboard", priority: "High", businessUnit: "Marketing", applications: [] },
  { id: "mkt-6", name: "Send email campaign via HubSpot", priority: "High", businessUnit: "Marketing", applications: ["hubspot"] },
  { id: "mkt-7", name: "View campaign performance metrics", priority: "High", businessUnit: "Marketing", applications: ["hubspot"] },
  { id: "mkt-8", name: "Access Salesforce for lead attribution", priority: "Medium", businessUnit: "Marketing", applications: ["salesforce", "hubspot"] },
  { id: "mkt-9", name: "Create presentation in Google Slides", priority: "Medium", businessUnit: "Marketing", applications: ["google-drive"] },
  { id: "mkt-10", name: "Join marketing team standup", priority: "Medium", businessUnit: "Marketing", applications: ["zoom", "slack"] },
  { id: "mkt-11", name: "Access brand guidelines in Confluence", priority: "Low", businessUnit: "Marketing", applications: ["confluence"] },
  { id: "mkt-12", name: "Review website traffic in Google Analytics", priority: "High", businessUnit: "Marketing", applications: [] },
  { id: "mkt-13", name: "Access SEO tool dashboard", priority: "Medium", businessUnit: "Marketing", applications: [] },
  { id: "mkt-14", name: "Upload video to YouTube channel", priority: "Medium", businessUnit: "Marketing", applications: [] },
  { id: "mkt-15", name: "Access webinar platform for event", priority: "High", businessUnit: "Marketing", applications: ["zoom"] },
  { id: "mkt-16", name: "Create content in Notion", priority: "Medium", businessUnit: "Marketing", applications: ["notion"] },
  { id: "mkt-17", name: "Review competitor ads dashboard", priority: "Low", businessUnit: "Marketing", applications: [] },
  { id: "mkt-18", name: "Access customer testimonial database", priority: "Low", businessUnit: "Marketing", applications: ["salesforce"] },
  { id: "mkt-19", name: "Share campaign brief in Slack", priority: "Low", businessUnit: "Marketing", applications: ["slack"] },
  { id: "mkt-20", name: "Access event management platform", priority: "Medium", businessUnit: "Marketing", applications: [] },
  { id: "mkt-21", name: "Update pricing page content", priority: "High", businessUnit: "Marketing", applications: [] },
  { id: "mkt-22", name: "Access customer survey results", priority: "Medium", businessUnit: "Marketing", applications: [] },
  { id: "mkt-23", name: "Create case study document", priority: "Medium", businessUnit: "Marketing", applications: ["google-drive", "figma"] },
  { id: "mkt-24", name: "Access press release archive", priority: "Low", businessUnit: "Marketing", applications: ["confluence"] },
  { id: "mkt-25", name: "Review email A/B test results", priority: "Medium", businessUnit: "Marketing", applications: ["hubspot"] },
  { id: "mkt-26", name: "Access influencer database", priority: "Low", businessUnit: "Marketing", applications: [] },
  { id: "mkt-27", name: "Create ads in Google Ads", priority: "High", businessUnit: "Marketing", applications: [] },
  { id: "mkt-28", name: "Access LinkedIn Ads dashboard", priority: "Medium", businessUnit: "Marketing", applications: [] },
  { id: "mkt-29", name: "Download stock images for campaign", priority: "Low", businessUnit: "Marketing", applications: [] },
  { id: "mkt-30", name: "Access marketing budget tracker", priority: "Medium", businessUnit: "Marketing", applications: ["google-drive"] },
  { id: "mkt-31", name: "Create demo video script", priority: "Medium", businessUnit: "Marketing", applications: ["notion", "google-drive"] },
  { id: "mkt-32", name: "Access product roadmap for messaging", priority: "Medium", businessUnit: "Marketing", applications: ["jira", "confluence"] },
  { id: "mkt-33", name: "Generate MQL report from HubSpot", priority: "High", businessUnit: "Marketing", applications: ["hubspot", "salesforce"] },

  // ==================== FINANCE (33 flows) ====================
  { id: "fin-1", name: "Access Workday for payroll processing", priority: "High", businessUnit: "Finance", applications: ["workday"] },
  { id: "fin-2", name: "View financial reports in Workday", priority: "High", businessUnit: "Finance", applications: ["workday"] },
  { id: "fin-3", name: "Process expense reports", priority: "High", businessUnit: "Finance", applications: ["workday"] },
  { id: "fin-4", name: "Access Salesforce for revenue data", priority: "High", businessUnit: "Finance", applications: ["salesforce"] },
  { id: "fin-5", name: "Generate quarterly financial report", priority: "High", businessUnit: "Finance", applications: ["workday"] },
  { id: "fin-6", name: "Access banking portal", priority: "High", businessUnit: "Finance", applications: [] },
  { id: "fin-7", name: "Review vendor invoices in Workday", priority: "Medium", businessUnit: "Finance", applications: ["workday"] },
  { id: "fin-8", name: "Access audit documentation in Box", priority: "High", businessUnit: "Finance", applications: ["box"] },
  { id: "fin-9", name: "Send payment confirmations via email", priority: "Medium", businessUnit: "Finance", applications: ["outlook"] },
  { id: "fin-10", name: "Join board meeting via Zoom", priority: "High", businessUnit: "Finance", applications: ["zoom"] },
  { id: "fin-11", name: "Access budget planning spreadsheets", priority: "Medium", businessUnit: "Finance", applications: ["google-drive"] },
  { id: "fin-12", name: "Review revenue recognition in Salesforce", priority: "High", businessUnit: "Finance", applications: ["salesforce"] },
  { id: "fin-13", name: "Process employee reimbursements", priority: "Medium", businessUnit: "Finance", applications: ["workday"] },
  { id: "fin-14", name: "Access tax filing documents", priority: "High", businessUnit: "Finance", applications: ["box"] },
  { id: "fin-15", name: "Generate AP aging report", priority: "Medium", businessUnit: "Finance", applications: ["workday"] },
  { id: "fin-16", name: "Access procurement system", priority: "Medium", businessUnit: "Finance", applications: ["workday"] },
  { id: "fin-17", name: "Review contract terms in Salesforce", priority: "Medium", businessUnit: "Finance", applications: ["salesforce"] },
  { id: "fin-18", name: "Access compliance documentation", priority: "High", businessUnit: "Finance", applications: ["confluence", "box"] },
  { id: "fin-19", name: "Post financial update in Slack", priority: "Low", businessUnit: "Finance", applications: ["slack"] },
  { id: "fin-20", name: "Access employee stock plan portal", priority: "Medium", businessUnit: "Finance", applications: [] },
  { id: "fin-21", name: "Review commission calculations", priority: "Medium", businessUnit: "Finance", applications: ["salesforce", "workday"] },
  { id: "fin-22", name: "Access wire transfer system", priority: "High", businessUnit: "Finance", applications: [] },
  { id: "fin-23", name: "Generate cash flow forecast", priority: "High", businessUnit: "Finance", applications: ["workday"] },
  { id: "fin-24", name: "Access subsidiary financial data", priority: "Medium", businessUnit: "Finance", applications: ["workday"] },
  { id: "fin-25", name: "Review intercompany transactions", priority: "Medium", businessUnit: "Finance", applications: ["workday"] },
  { id: "fin-26", name: "Access benefits administration portal", priority: "Medium", businessUnit: "Finance", applications: ["workday"] },
  { id: "fin-27", name: "Generate headcount report", priority: "Low", businessUnit: "Finance", applications: ["workday"] },
  { id: "fin-28", name: "Access 401k administration portal", priority: "Low", businessUnit: "Finance", applications: [] },
  { id: "fin-29", name: "Review travel expense policy", priority: "Low", businessUnit: "Finance", applications: ["confluence"] },
  { id: "fin-30", name: "Access insurance claims portal", priority: "Low", businessUnit: "Finance", applications: [] },
  { id: "fin-31", name: "Generate depreciation report", priority: "Medium", businessUnit: "Finance", applications: ["workday"] },
  { id: "fin-32", name: "Access fixed assets register", priority: "Medium", businessUnit: "Finance", applications: ["workday"] },
  { id: "fin-33", name: "Review month-end close checklist", priority: "High", businessUnit: "Finance", applications: ["asana", "confluence"] },

  // ==================== SECURITY STANDARD FLOWS (13 flows) ====================
  { id: "sec-1", name: "Block access to gambling websites", priority: "High", businessUnit: "Security", applications: [], isStandard: true },
  { id: "sec-2", name: "Prevent printing of sensitive documents", priority: "High", businessUnit: "Security", applications: [], isStandard: true },
  { id: "sec-3", name: "Enforce MFA for all SaaS applications", priority: "High", businessUnit: "Security", applications: ["okta"], isStandard: true },
  { id: "sec-4", name: "Block USB storage device access", priority: "High", businessUnit: "Security", applications: [], isStandard: true },
  { id: "sec-5", name: "Prevent data exfiltration via cloud storage", priority: "High", businessUnit: "Security", applications: ["google-drive", "dropbox", "box"], isStandard: true },
  { id: "sec-6", name: "Block access to unauthorized VPN services", priority: "High", businessUnit: "Security", applications: [], isStandard: true },
  { id: "sec-7", name: "Enforce password complexity requirements", priority: "High", businessUnit: "Security", applications: ["okta"], isStandard: true },
  { id: "sec-8", name: "Block cryptocurrency mining websites", priority: "Medium", businessUnit: "Security", applications: [], isStandard: true },
  { id: "sec-9", name: "Prevent screen capture of sensitive data", priority: "Medium", businessUnit: "Security", applications: [], isStandard: true },
  { id: "sec-10", name: "Block personal email access on corporate devices", priority: "Medium", businessUnit: "Security", applications: [], isStandard: true },
  { id: "sec-11", name: "Enforce disk encryption verification", priority: "High", businessUnit: "Security", applications: [], isStandard: true },
  { id: "sec-12", name: "Block access to social media during work hours", priority: "Low", businessUnit: "Security", applications: [], isStandard: true },
  { id: "sec-13", name: "Prevent clipboard data leakage", priority: "Medium", businessUnit: "Security", applications: [], isStandard: true },

  // ==================== PRODUCTIVITY STANDARD FLOWS (12 flows) ====================
  { id: "prod-1", name: "Join Zoom meeting with screen sharing", priority: "High", businessUnit: "Productivity", applications: ["zoom"], isStandard: true },
  { id: "prod-2", name: "Send image attachment in Slack", priority: "Medium", businessUnit: "Productivity", applications: ["slack"], isStandard: true },
  { id: "prod-3", name: "Access Microsoft Teams for collaboration", priority: "High", businessUnit: "Productivity", applications: ["teams"], isStandard: true },
  { id: "prod-4", name: "Share files via Google Drive link", priority: "Medium", businessUnit: "Productivity", applications: ["google-drive"], isStandard: true },
  { id: "prod-5", name: "Edit documents in real-time collaboration", priority: "Medium", businessUnit: "Productivity", applications: ["google-drive", "notion"], isStandard: true },
  { id: "prod-6", name: "Access calendar and schedule meetings", priority: "High", businessUnit: "Productivity", applications: ["outlook", "gmail"], isStandard: true },
  { id: "prod-7", name: "Download large files from cloud storage", priority: "Medium", businessUnit: "Productivity", applications: ["google-drive", "dropbox", "box"], isStandard: true },
  { id: "prod-8", name: "Access corporate intranet portal", priority: "Medium", businessUnit: "Productivity", applications: [], isStandard: true },
  { id: "prod-9", name: "Use video conferencing with virtual background", priority: "Low", businessUnit: "Productivity", applications: ["zoom", "teams"], isStandard: true },
  { id: "prod-10", name: "Access project management boards", priority: "Medium", businessUnit: "Productivity", applications: ["asana", "jira"], isStandard: true },
  { id: "prod-11", name: "Send encrypted email attachments", priority: "Medium", businessUnit: "Productivity", applications: ["outlook", "gmail"], isStandard: true },
  { id: "prod-12", name: "Access time tracking application", priority: "Low", businessUnit: "Productivity", applications: [], isStandard: true },
];

// Priority definitions with descriptions
export const priorities = [
  { id: "High", label: "High", description: "Critical business flows" },
  { id: "Medium", label: "Medium", description: "Important workflows" },
  { id: "Low", label: "Low", description: "Nice-to-have coverage" },
];

// Business unit definitions with calculated flow counts
export const businessUnits = [
  { id: "Engineering", label: "Engineering" },
  { id: "Sales", label: "Sales" },
  { id: "Customer Support", label: "Customer Support" },
  { id: "Marketing", label: "Marketing" },
  { id: "Finance", label: "Finance" },
];

// Standard categories
export const standardCategories = [
  { id: "Security", label: "Security" },
  { id: "Productivity", label: "Productivity" },
];

// Helper functions
export function getFlowsByBusinessUnit(unit: BusinessUnit | StandardCategory): UserFlow[] {
  return userFlows.filter(flow => flow.businessUnit === unit);
}

export function getFlowCountByBusinessUnit(unit: BusinessUnit | StandardCategory): number {
  return getFlowsByBusinessUnit(unit).length;
}

export function getFlowsByPriority(priority: Priority): UserFlow[] {
  return userFlows.filter(flow => flow.priority === priority);
}

export function getFlowsByApplication(appId: string): UserFlow[] {
  return userFlows.filter(flow => flow.applications.includes(appId));
}

export function getStandardFlows(): UserFlow[] {
  return userFlows.filter(flow => flow.isStandard);
}

export function getBusinessUnitFlows(): UserFlow[] {
  return userFlows.filter(flow => !flow.isStandard);
}

export function calculateTestMetrics(config: {
  priorities: string[];
  applications: string[];
  businessUnits: string[];
  standardCategories: string[];
  networks: string[];
  deviceConfigurations: string[];
}) {
  // Get flows that match the selected criteria
  let matchingFlows = userFlows.filter(flow => {
    // Check priority
    if (!config.priorities.includes(flow.priority)) return false;

    // Check if flow belongs to selected business unit or standard category
    const isBusinessUnit = businessUnits.some(bu => bu.id === flow.businessUnit);
    const isStandard = standardCategories.some(sc => sc.id === flow.businessUnit);

    if (isBusinessUnit && !config.businessUnits.includes(flow.businessUnit)) return false;
    if (isStandard && !config.standardCategories.includes(flow.businessUnit)) return false;

    return true;
  });

  // Filter by applications if specific ones are selected (optional filter)
  if (config.applications.length > 0 && config.applications.length < applications.length) {
    matchingFlows = matchingFlows.filter(flow =>
      flow.applications.length === 0 || // Include flows with no specific app requirements
      flow.applications.some(app => config.applications.includes(app))
    );
  }

  const selectedDeviceCount = config.deviceConfigurations.length || deviceConfigurations.length;
  const selectedNetworkCount = config.networks.length;

  // Calculate total test combinations
  const totalCombinations = matchingFlows.length * selectedDeviceCount * selectedNetworkCount;

  // Estimate time: ~2 seconds per test combination
  const estimatedMinutes = Math.max(1, Math.round((totalCombinations * 2) / 60));

  return {
    flowCount: matchingFlows.length,
    deviceCount: selectedDeviceCount,
    networkCount: selectedNetworkCount,
    businessUnitCount: config.businessUnits.length,
    standardCategoryCount: config.standardCategories.length,
    totalCombinations,
    estimatedMinutes,
  };
}
