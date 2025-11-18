import { ILLMProvider, IToolAdapter, INotificationAdapter } from '../types';
import logger from '../lib/logger';

/**
 * Central registry for all adapters (plugins)
 */
export class AdapterRegistry {
  private llmProviders: Map<string, ILLMProvider> = new Map();
  private tools: Map<string, IToolAdapter> = new Map();
  private notifications: Map<string, INotificationAdapter> = new Map();

  // LLM Provider Methods
  registerLLMProvider(provider: ILLMProvider): void {
    this.llmProviders.set(provider.name.toLowerCase(), provider);
    logger.info(`LLM provider registered: ${provider.name}`);
  }

  getLLMProvider(name: string): ILLMProvider | null {
    return this.llmProviders.get(name.toLowerCase()) || null;
  }

  listLLMProviders(): string[] {
    return Array.from(this.llmProviders.keys());
  }

  // Tool Methods
  registerTool(tool: IToolAdapter): void {
    this.tools.set(tool.name.toLowerCase(), tool);
    logger.info(`Tool registered: ${tool.name}`);
  }

  getTool(name: string): IToolAdapter | null {
    return this.tools.get(name.toLowerCase()) || null;
  }

  listTools(): string[] {
    return Array.from(this.tools.keys());
  }

  // Notification Methods
  registerNotification(adapter: INotificationAdapter): void {
    this.notifications.set(adapter.name.toLowerCase(), adapter);
    logger.info(`Notification adapter registered: ${adapter.name}`);
  }

  getNotification(name: string): INotificationAdapter | null {
    return this.notifications.get(name.toLowerCase()) || null;
  }

  listNotifications(): string[] {
    return Array.from(this.notifications.keys());
  }

  // Utility Methods
  getStats(): {
    llmProviders: number;
    tools: number;
    notifications: number;
  } {
    return {
      llmProviders: this.llmProviders.size,
      tools: this.tools.size,
      notifications: this.notifications.size
    };
  }
}

// Singleton instance
export const adapterRegistry = new AdapterRegistry();
