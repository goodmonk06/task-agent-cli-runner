// ============================================================================
// Core Domain Types
// ============================================================================

export interface TaskDefinition {
  id: string;
  name: string;
  description: string;
  promptTemplate: string;
  tools?: string[];
  config?: Record<string, any>;
  // Phase 3 additions
  version?: string;
  author?: string;
  category?: string;
  tags?: string[];
  createdAt?: string;
  updatedAt?: string;
  templateId?: string; // If created from a template
  workspaceId?: string; // For multi-tenancy
  metadata?: Record<string, any>;
}

export interface TaskRun {
  id: string;
  taskId: string;
  startedAt: string;
  finishedAt?: string;
  status: 'running' | 'completed' | 'failed' | 'cancelled' | 'pending';
  inputJson: Record<string, any>;
  outputText?: string;
  logJson?: Record<string, any>;
  // Phase 3 additions
  workspaceId?: string;
  parentRunId?: string; // For task chains
  retryCount?: number;
  priority?: number;
  timeout?: number;
  cost?: number; // Calculated cost in USD
  contextId?: string; // Reference to execution context
}

export interface LLMConfig {
  provider: 'openai' | 'anthropic';
  model?: string;
  apiKey?: string;
  maxTokens?: number;
  temperature?: number;
}

// ============================================================================
// Phase 3: Extended Domain Types
// ============================================================================

/**
 * Reusable task template with parameter schema
 */
export interface TaskTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  promptTemplate: string;
  parameterSchema: Record<string, ParameterDefinition>;
  tools: string[];
  config: Record<string, any>;
  author: string;
  version: string;
  tags: string[];
  exampleInputs?: Record<string, any>[];
  createdAt: string;
  updatedAt: string;
}

export interface ParameterDefinition {
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  description: string;
  required: boolean;
  default?: any;
  validation?: Record<string, any>;
}

/**
 * Task category for organization
 */
export interface TaskCategory {
  id: string;
  name: string;
  description: string;
  icon?: string;
  parentId?: string; // For hierarchical categories
  sortOrder?: number;
}

/**
 * Flexible tagging system
 */
export interface TaskTag {
  id: string;
  name: string;
  color?: string;
  description?: string;
}

/**
 * Workspace for multi-tenancy
 */
export interface Workspace {
  id: string;
  name: string;
  description?: string;
  ownerId: string;
  members?: WorkspaceMember[];
  settings: WorkspaceSettings;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceMember {
  userId: string;
  role: 'owner' | 'admin' | 'member' | 'viewer';
  joinedAt: string;
}

export interface WorkspaceSettings {
  defaultProvider?: 'openai' | 'anthropic';
  budgetLimit?: number;
  allowedTools?: string[];
  requireApproval?: boolean;
}

/**
 * Task scheduling
 */
export interface TaskSchedule {
  id: string;
  taskId: string;
  name: string;
  cronExpression: string;
  timezone: string;
  enabled: boolean;
  input: Record<string, any>;
  workspaceId?: string;
  nextRunAt?: string;
  lastRunAt?: string;
  lastRunStatus?: 'success' | 'failure';
  createdAt: string;
  updatedAt: string;
}

/**
 * Task chain (workflow)
 */
export interface TaskChain {
  id: string;
  name: string;
  description: string;
  steps: TaskChainStep[];
  workspaceId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskChainStep {
  id: string;
  taskId: string;
  order: number;
  inputMapping?: Record<string, string>; // Map from previous step outputs
  condition?: TaskChainCondition;
  onError?: 'stop' | 'continue' | 'retry';
  retryCount?: number;
}

export interface TaskChainCondition {
  type: 'always' | 'if_success' | 'if_failure' | 'if_output_contains';
  value?: any;
}

/**
 * Execution context for rich input
 */
export interface ExecutionContext {
  id: string;
  name: string;
  variables: Record<string, any>;
  files?: ContextFile[];
  previousResults?: Record<string, any>;
  workspaceId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContextFile {
  name: string;
  path: string;
  content?: string;
  encoding?: string;
}

/**
 * Approval workflow
 */
export interface TaskApproval {
  id: string;
  taskRunId: string;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  requestedBy: string;
  requestedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  notes?: string;
  expiresAt?: string;
}

/**
 * Cost tracking
 */
export interface CostRecord {
  id: string;
  taskRunId: string;
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  cost: number; // in USD
  workspaceId?: string;
  recordedAt: string;
}

// ============================================================================
// Adapter Interfaces
// ============================================================================

/**
 * LLM Provider interface for plugin system
 */
export interface ILLMProvider {
  name: string;
  complete(prompt: string, config: LLMConfig): Promise<LLMResponse>;
  validateConfig(config: LLMConfig): boolean;
  calculateCost?(tokens: { input: number; output: number }, model: string): number;
}

export interface LLMResponse {
  text: string;
  tokensUsed?: {
    input: number;
    output: number;
    total: number;
  };
  metadata?: Record<string, any>;
}

/**
 * Tool adapter interface
 */
export interface IToolAdapter {
  name: string;
  description: string;
  execute(params: Record<string, any>): Promise<ToolResult>;
  validateParams(params: Record<string, any>): boolean;
}

export interface ToolResult {
  success: boolean;
  data?: any;
  error?: string;
  metadata?: Record<string, any>;
}

/**
 * Notification adapter interface
 */
export interface INotificationAdapter {
  name: string;
  send(notification: Notification): Promise<void>;
}

export interface Notification {
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'error' | 'success';
  data?: Record<string, any>;
}

/**
 * Storage adapter interface
 */
export interface IStorageAdapter<T> {
  create(item: T): Promise<T>;
  getById(id: string): Promise<T | null>;
  update(id: string, item: Partial<T>): Promise<T>;
  delete(id: string): Promise<boolean>;
  find(query: Record<string, any>): Promise<T[]>;
}

// ============================================================================
// Event Types
// ============================================================================

export type DomainEventType =
  | 'task.created'
  | 'task.updated'
  | 'task.deleted'
  | 'task_run.started'
  | 'task_run.completed'
  | 'task_run.failed'
  | 'task_run.cancelled'
  | 'tool.invoked'
  | 'provider.called'
  | 'approval.requested'
  | 'approval.approved'
  | 'approval.rejected';

export interface DomainEvent<T = any> {
  id: string;
  type: DomainEventType;
  timestamp: string;
  data: T;
  workspaceId?: string;
  userId?: string;
}

export interface IEventHandler<T = any> {
  eventType: DomainEventType;
  handle(event: DomainEvent<T>): Promise<void>;
}
