import { MenuItem } from '../types/sidebar';

/**
 * Uniform canonical menu dataset shared 1:1 across all 4 sidebar folders.
 * Only the visual theme, layout grammar, and interactive accents differ per sidebar.
 */
export const UNIFORM_MENU_ITEMS: MenuItem[] = [
  // Alerts / Quick Group
  {
    id: 'inbox',
    label: 'Inbox',
    icon: 'inbox',
    group: 'alerts',
    badge: '12',
    badgeTone: 'neutral',
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: 'bell',
    group: 'alerts',
    badge: '15+',
    badgeTone: 'neutral',
    statusDot: true,
  },

  // Workspace Main Group
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: 'dashboard',
    group: 'workspace',
  },
  {
    id: 'ai',
    label: 'AI',
    icon: 'sparkles',
    group: 'workspace',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    icon: 'analytics',
    group: 'workspace',
    children: [
      { id: 'analytics-overview', label: 'Overview' },
      { id: 'analytics-reports', label: 'Reports' },
      { id: 'analytics-conversions', label: 'Conversions' },
    ],
  },
  {
    id: 'orders',
    label: 'Orders',
    icon: 'orders',
    group: 'workspace',
    badge: '8',
    badgeTone: 'mint',
  },
  {
    id: 'schedules',
    label: 'Schedules',
    icon: 'calendar',
    group: 'workspace',
    badge: '3',
    badgeTone: 'peach',
    hasQuickAdd: true,
  },
  {
    id: 'finance',
    label: 'Finance',
    icon: 'finance',
    group: 'workspace',
    children: [
      { id: 'finance-earnings', label: 'Earnings' },
      { id: 'finance-refunds', label: 'Refunds' },
      { id: 'finance-invoices', label: 'Invoices' },
      { id: 'finance-payouts', label: 'Payouts' },
    ],
  },
  {
    id: 'customers',
    label: 'Customers',
    icon: 'customers',
    group: 'workspace',
    children: [
      { id: 'customers-directory', label: 'Directory' },
      { id: 'customers-segments', label: 'Segments' },
      { id: 'customers-retention', label: 'Retention' },
    ],
  },

  // System / Utility Group
  {
    id: 'preferences',
    label: 'Preferences',
    icon: 'settings',
    group: 'utility',
    children: [
      { id: 'pref-general', label: 'General' },
      { id: 'pref-themes', label: 'Themes' },
      { id: 'pref-security', label: 'Security' },
    ],
  },
  {
    id: 'help',
    label: 'Help',
    icon: 'help',
    group: 'utility',
  },
  {
    id: 'trash',
    label: 'Trash',
    icon: 'trash',
    group: 'utility',
  },
];

export interface DashboardMetric {
  label: string;
  value: string;
  delta: string;
  positive: boolean;
}

export interface DashboardRow {
  id: string;
  subject: string;
  owner: string;
  status: 'Completed' | 'Pending' | 'Review' | 'Active';
  amount: string;
  updated: string;
}

export interface DashboardPageContent {
  title: string;
  breadcrumb: string;
  description: string;
  metrics: DashboardMetric[];
  chartSeries: number[];
  chartLabels: string[];
  rows: DashboardRow[];
}

const DEFAULT_CHART_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const DASHBOARD_PAGES: Record<string, DashboardPageContent> = {
  dashboard: {
    title: 'Executive Dashboard',
    breadcrumb: 'Workspace / Dashboard',
    description: 'Real-time operational metrics synchronized across your active sidebar layout.',
    metrics: [
      { label: 'Net Revenue', value: '$84,290', delta: '+14.2%', positive: true },
      { label: 'Active Orders', value: '1,428', delta: '+8.4%', positive: true },
      { label: 'Avg. Fulfillment', value: '18.4m', delta: '-3.1%', positive: true },
      { label: 'Refund Rate', value: '1.24%', delta: '+0.2%', positive: false },
    ],
    chartSeries: [42, 58, 51, 74, 68, 86, 92],
    chartLabels: DEFAULT_CHART_LABELS,
    rows: [
      { id: 'ORD-9041', subject: 'Enterprise Annual Renewal', owner: 'Northstar Retail', status: 'Completed', amount: '$12,400', updated: '4m ago' },
      { id: 'ORD-9040', subject: 'POS Terminal Bundle x14', owner: 'Kopi Nusantara', status: 'Active', amount: '$6,850', updated: '19m ago' },
      { id: 'ORD-9039', subject: 'Multi-branch Sync Add-on', owner: 'Wellora Clinic', status: 'Pending', amount: '$2,190', updated: '1h ago' },
      { id: 'ORD-9038', subject: 'Hardware Replacement Claim', owner: 'Folio Studio', status: 'Review', amount: '$480', updated: '3h ago' },
    ],
  },
  ai: {
    title: 'AI Assistant',
    breadcrumb: 'Workspace / AI',
    description: 'Automate reporting, anomaly checks, and customer summaries directly from your workspace.',
    metrics: [
      { label: 'Tasks Automated', value: '312', delta: '+28%', positive: true },
      { label: 'Avg. Latency', value: '1.1s', delta: '-14%', positive: true },
      { label: 'Hours Saved', value: '46.5h', delta: '+9.2h', positive: true },
      { label: 'Accuracy Score', value: '98.4%', delta: '+0.6%', positive: true },
    ],
    chartSeries: [36, 48, 62, 59, 76, 84, 95],
    chartLabels: DEFAULT_CHART_LABELS,
    rows: [
      { id: 'AI-204', subject: 'Weekly revenue variance summary', owner: 'Finance Copilot', status: 'Completed', amount: '0.9s', updated: '3m ago' },
      { id: 'AI-203', subject: 'Draft replies for 12 inbox threads', owner: 'Support Agent', status: 'Active', amount: '1.4s', updated: '11m ago' },
      { id: 'AI-202', subject: 'Flagged duplicate refund pattern', owner: 'Risk Guard', status: 'Review', amount: '0.8s', updated: '38m ago' },
      { id: 'AI-201', subject: 'Forecast Q4 SKU restock targets', owner: 'Inventory Planner', status: 'Completed', amount: '2.1s', updated: '2h ago' },
    ],
  },
  inbox: {
    title: 'Unified Inbox',
    breadcrumb: 'Alerts / Inbox',
    description: '12 unread customer threads, billing inquiries, and team escalations.',
    metrics: [
      { label: 'Unread Threads', value: '12', delta: '-4 today', positive: true },
      { label: 'First Response', value: '6m 12s', delta: '-18%', positive: true },
      { label: 'Resolved Today', value: '47', delta: '+12%', positive: true },
      { label: 'SLA Compliance', value: '99.1%', delta: '+0.4%', positive: true },
    ],
    chartSeries: [32, 48, 60, 44, 70, 52, 64],
    chartLabels: DEFAULT_CHART_LABELS,
    rows: [
      { id: 'MSG-412', subject: 'Invoice #INV-882 VAT adjustment', owner: 'Brooklyn Silva', status: 'Pending', amount: '$1,240', updated: '2m ago' },
      { id: 'MSG-411', subject: 'API webhook retry confirmation', owner: 'Mia de Silva', status: 'Active', amount: 'Tech', updated: '15m ago' },
      { id: 'MSG-410', subject: 'Payout schedule change request', owner: 'Ronald Richards', status: 'Review', amount: '$8,900', updated: '48m ago' },
      { id: 'MSG-409', subject: 'Seat upgrade for 25 operators', owner: 'Arjun Patel', status: 'Completed', amount: '$3,125', updated: '2h ago' },
    ],
  },
  notifications: {
    title: 'Activity & Notifications',
    breadcrumb: 'Alerts / Notifications',
    description: '15+ live system alerts, payout triggers, and threshold notifications.',
    metrics: [
      { label: 'Unread Alerts', value: '15+', delta: '3 high priority', positive: false },
      { label: 'Webhook Health', value: '99.98%', delta: 'Operational', positive: true },
      { label: 'Auto-rules Fired', value: '128', delta: '+21%', positive: true },
      { label: 'Muted Channels', value: '2', delta: 'Stable', positive: true },
    ],
    chartSeries: [64, 52, 71, 69, 80, 58, 76],
    chartLabels: DEFAULT_CHART_LABELS,
    rows: [
      { id: 'NTF-118', subject: 'Settlement batch #4402 cleared', owner: 'Treasury Bot', status: 'Completed', amount: '$34,120', updated: 'Just now' },
      { id: 'NTF-117', subject: 'Spike in checkout conversion (+24%)', owner: 'Anomaly Guard', status: 'Active', amount: '+24%', updated: '12m ago' },
      { id: 'NTF-116', subject: 'SSL certificate auto-renewed', owner: 'Edge Proxy', status: 'Completed', amount: '365d', updated: '1h ago' },
      { id: 'NTF-115', subject: 'Low inventory threshold: SKU-19', owner: 'Warehouse SG', status: 'Review', amount: '14 left', updated: '2h ago' },
    ],
  },
  orders: {
    title: 'Order Pipeline',
    breadcrumb: 'Workspace / Orders',
    description: '8 priority orders awaiting dispatch verification across regional fulfillment hubs.',
    metrics: [
      { label: 'Pending Dispatch', value: '8', delta: '2 express', positive: true },
      { label: 'Completed Week', value: '942', delta: '+11.5%', positive: true },
      { label: 'Average Basket', value: '$146.50', delta: '+4.1%', positive: true },
      { label: 'On-time Rate', value: '97.8%', delta: '+0.6%', positive: true },
    ],
    chartSeries: [45, 62, 55, 79, 84, 71, 89],
    chartLabels: DEFAULT_CHART_LABELS,
    rows: [
      { id: 'ORD-5521', subject: 'Studio Display Stand Pro', owner: 'Elena Rostova', status: 'Pending', amount: '$390', updated: '5m ago' },
      { id: 'ORD-5520', subject: 'Mechanical Switch Kit x40', owner: 'Lumen Labs', status: 'Active', amount: '$1,960', updated: '27m ago' },
      { id: 'ORD-5519', subject: 'Thermal Receipt Paper Case', owner: 'Bistro Eight', status: 'Completed', amount: '$240', updated: '1h ago' },
      { id: 'ORD-5518', subject: 'NFC Card Reader Gen-3', owner: 'Orbit Coffee', status: 'Completed', amount: '$1,120', updated: '3h ago' },
    ],
  },
  schedules: {
    title: 'Release & Shift Schedules',
    breadcrumb: 'Workspace / Schedules',
    description: '3 upcoming milestones scheduled for review, deployment, and payout batching.',
    metrics: [
      { label: 'Upcoming Events', value: '3', delta: 'Next in 2h', positive: true },
      { label: 'Team Availability', value: '94%', delta: '16 active', positive: true },
      { label: 'Scheduled Payouts', value: '4', delta: '$42,800', positive: true },
      { label: 'Completed Sprints', value: '18', delta: 'On track', positive: true },
    ],
    chartSeries: [38, 49, 64, 58, 72, 65, 80],
    chartLabels: DEFAULT_CHART_LABELS,
    rows: [
      { id: 'SCH-091', subject: 'Q4 Settlement Cutoff Window', owner: 'Finance Ops', status: 'Active', amount: '16:00 WIB', updated: 'Today' },
      { id: 'SCH-090', subject: 'Design System Token Sync', owner: 'Frontend Guild', status: 'Pending', amount: 'Tomorrow', updated: 'Tomorrow' },
      { id: 'SCH-089', subject: 'Automated Backup Verification', owner: 'Infra Team', status: 'Completed', amount: '02:00 UTC', updated: 'Yesterday' },
      { id: 'SCH-088', subject: 'Partner Onboarding Demo', owner: 'Brooklyn Silva', status: 'Review', amount: 'Friday', updated: 'In 2 days' },
    ],
  },
  'finance-refunds': {
    title: 'Refunds & Disputes',
    breadcrumb: 'Workspace / Finance / Refunds',
    description: 'Track customer refund requests, partial reversals, and gateway dispute windows.',
    metrics: [
      { label: 'Open Refunds', value: '14', delta: '-6 vs last wk', positive: true },
      { label: 'Refund Volume', value: '$2,140', delta: '1.2% of gross', positive: true },
      { label: 'Avg Resolution', value: '4.2h', delta: '-35%', positive: true },
      { label: 'Chargeback Ratio', value: '0.08%', delta: 'Healthy', positive: true },
    ],
    chartSeries: [28, 24, 31, 19, 22, 16, 14],
    chartLabels: DEFAULT_CHART_LABELS,
    rows: [
      { id: 'RFD-308', subject: 'Duplicate card authorization #9921', owner: 'Marcus Vance', status: 'Completed', amount: '$185', updated: '14m ago' },
      { id: 'RFD-307', subject: 'Partial item return — damaged box', owner: 'Sora Takahashi', status: 'Review', amount: '$92', updated: '50m ago' },
      { id: 'RFD-306', subject: 'Subscription downgrade credit', owner: 'Velo Studio', status: 'Active', amount: '$320', updated: '2h ago' },
      { id: 'RFD-305', subject: 'Canceled pre-order deposit', owner: 'Dina Larasati', status: 'Completed', amount: '$450', updated: '5h ago' },
    ],
  },
};

/** Helper to resolve dynamic page data for any menu item or sub-item ID */
export function getDashboardPage(itemId: string): DashboardPageContent {
  if (DASHBOARD_PAGES[itemId]) {
    return DASHBOARD_PAGES[itemId];
  }

  for (const item of UNIFORM_MENU_ITEMS) {
    if (item.id === itemId) {
      return {
        title: item.label,
        breadcrumb: `${item.group === 'alerts' ? 'Alerts' : item.group === 'utility' ? 'System' : 'Workspace'} / ${item.label}`,
        description: `Viewing live workspace module for ${item.label}. Every sidebar renders this exact same uniform structure.`,
        metrics: DASHBOARD_PAGES.dashboard.metrics,
        chartSeries: [48, 61, 57, 72, 66, 81, 88],
        chartLabels: DEFAULT_CHART_LABELS,
        rows: DASHBOARD_PAGES.dashboard.rows,
      };
    }
    const child = item.children?.find((c) => c.id === itemId);
    if (child) {
      return {
        title: `${item.label} — ${child.label}`,
        breadcrumb: `Workspace / ${item.label} / ${child.label}`,
        description: `Granular view for ${child.label} inside the ${item.label} section.`,
        metrics: DASHBOARD_PAGES.dashboard.metrics,
        chartSeries: [52, 66, 61, 78, 70, 84, 91],
        chartLabels: DEFAULT_CHART_LABELS,
        rows: DASHBOARD_PAGES.dashboard.rows,
      };
    }
  }

  return DASHBOARD_PAGES.dashboard;
}

export function findMenuLabel(itemId: string): string {
  for (const item of UNIFORM_MENU_ITEMS) {
    if (item.id === itemId) return item.label;
    const child = item.children?.find((c) => c.id === itemId);
    if (child) return `${item.label} / ${child.label}`;
  }
  return 'Dashboard';
}
