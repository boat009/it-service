export interface User {
  id: number;
  username: string;
  fullName: string;
  email?: string;
  role: string;
  isActive: boolean;
}

export interface Application {
  id: number;
  name: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
}

export interface Issue {
  id: number;
  title: string;
  description?: string;
  applicationId: number;
  applicationName: string;
  priority: string;
  status: string;
  reportedBy: number;
  reporterName: string;
  assignedTo?: number;
  assigneeName?: string;
  testedBy?: number;
  testerName?: string;
  slaDeadline?: string;
  slaStatus: string;
  createdAt: string;
  updatedAt?: string;
  resolvedAt?: string;
  closedAt?: string;
  attachments: Attachment[];
  comments: Comment[];
  history: History[];
}

export interface Attachment {
  id: number;
  fileName: string;
  contentType?: string;
  fileSize?: number;
  uploadedByName: string;
  createdAt: string;
}

export interface Comment {
  id: number;
  comment: string;
  userId: number;
  userName: string;
  createdAt: string;
}

export interface History {
  id: number;
  oldStatus?: string;
  newStatus: string;
  comment?: string;
  userName: string;
  createdAt: string;
}

export interface SlaConfig {
  id: number;
  applicationId: number;
  applicationName: string;
  priority: string;
  responseHours: number;
  resolutionHours: number;
  isActive: boolean;
}

export interface Dashboard {
  totalIssues: number;
  openIssues: number;
  inProgressIssues: number;
  resolvedIssues: number;
  closedIssues: number;
  slaBreached: number;
  slaAtRisk: number;
  recentIssues: Issue[];
  byApplication: AppIssueSummary[];
}

export interface AppIssueSummary {
  applicationId: number;
  applicationName: string;
  total: number;
  open: number;
  inProgress: number;
  closed: number;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'] as const;
export const STATUSES = ['Open', 'Assigned', 'InProgress', 'Resolved', 'Testing', 'Review', 'UserTesting', 'Closed', 'Reopened'] as const;
export const ROLES = ['User', 'Dev', 'Lead', 'Tester', 'Admin'] as const;

export const PRIORITY_COLORS: Record<string, string> = {
  Critical: '#f5222d',
  High: '#fa8c16',
  Medium: '#1890ff',
  Low: '#52c41a',
};

export const STATUS_COLORS: Record<string, string> = {
  Open: '#1890ff',
  Assigned: '#722ed1',
  InProgress: '#fa8c16',
  Resolved: '#13c2c2',
  Testing: '#eb2f96',
  Review: '#2f54eb',
  UserTesting: '#faad14',
  Closed: '#52c41a',
  Reopened: '#f5222d',
};

export const STATUS_LABELS: Record<string, string> = {
  Open: 'Open',
  Assigned: 'Assigned',
  InProgress: 'In Progress',
  Resolved: 'Resolved',
  Testing: 'Testing',
  Review: 'Lead Review',
  UserTesting: 'User Testing',
  Closed: 'Closed',
  Reopened: 'Reopened',
};

export const SLA_COLORS: Record<string, string> = {
  OnTrack: '#52c41a',
  AtRisk: '#fa8c16',
  Breached: '#f5222d',
  'N/A': '#d9d9d9',
};
