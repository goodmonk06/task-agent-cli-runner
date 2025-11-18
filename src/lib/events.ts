import { v4 as uuidv4 } from 'uuid';
import { DomainEvent, DomainEventType, IEventHandler } from '../types';
import logger from './logger';

/**
 * Simple in-memory event bus for domain events
 */
export class EventBus {
  private handlers: Map<DomainEventType, IEventHandler[]> = new Map();
  private eventHistory: DomainEvent[] = [];
  private maxHistorySize = 1000;

  /**
   * Register an event handler
   */
  register<T = any>(handler: IEventHandler<T>): void {
    const handlers = this.handlers.get(handler.eventType) || [];
    handlers.push(handler);
    this.handlers.set(handler.eventType, handlers);

    logger.debug(`Event handler registered for: ${handler.eventType}`);
  }

  /**
   * Unregister an event handler
   */
  unregister<T = any>(handler: IEventHandler<T>): void {
    const handlers = this.handlers.get(handler.eventType) || [];
    const index = handlers.indexOf(handler);
    if (index > -1) {
      handlers.splice(index, 1);
      this.handlers.set(handler.eventType, handlers);
      logger.debug(`Event handler unregistered for: ${handler.eventType}`);
    }
  }

  /**
   * Publish an event
   */
  async publish<T = any>(
    type: DomainEventType,
    data: T,
    options?: { workspaceId?: string; userId?: string }
  ): Promise<void> {
    const event: DomainEvent<T> = {
      id: uuidv4(),
      type,
      timestamp: new Date().toISOString(),
      data,
      workspaceId: options?.workspaceId,
      userId: options?.userId
    };

    // Store in history
    this.eventHistory.push(event);
    if (this.eventHistory.length > this.maxHistorySize) {
      this.eventHistory.shift();
    }

    logger.info(`Event published: ${type}`, { eventId: event.id });

    // Get handlers for this event type
    const handlers = this.handlers.get(type) || [];

    if (handlers.length === 0) {
      logger.debug(`No handlers registered for event: ${type}`);
      return;
    }

    // Execute all handlers asynchronously
    const promises = handlers.map(async handler => {
      try {
        await handler.handle(event);
        logger.debug(`Handler executed successfully for: ${type}`);
      } catch (error: any) {
        logger.error(`Error in event handler for ${type}:`, error);
      }
    });

    await Promise.all(promises);
  }

  /**
   * Get event history
   */
  getHistory(filter?: {
    type?: DomainEventType;
    workspaceId?: string;
    limit?: number;
  }): DomainEvent[] {
    let events = [...this.eventHistory];

    if (filter?.type) {
      events = events.filter(e => e.type === filter.type);
    }

    if (filter?.workspaceId) {
      events = events.filter(e => e.workspaceId === filter.workspaceId);
    }

    if (filter?.limit) {
      events = events.slice(-filter.limit);
    }

    return events.reverse(); // Most recent first
  }

  /**
   * Clear event history
   */
  clearHistory(): void {
    this.eventHistory = [];
    logger.info('Event history cleared');
  }

  /**
   * Get statistics
   */
  getStats(): {
    totalEvents: number;
    totalHandlers: number;
    eventsByType: Record<string, number>;
  } {
    const eventsByType: Record<string, number> = {};

    for (const event of this.eventHistory) {
      eventsByType[event.type] = (eventsByType[event.type] || 0) + 1;
    }

    return {
      totalEvents: this.eventHistory.length,
      totalHandlers: Array.from(this.handlers.values()).reduce(
        (sum, handlers) => sum + handlers.length,
        0
      ),
      eventsByType
    };
  }
}

// Singleton instance
export const eventBus = new EventBus();

/**
 * Helper to create event handlers
 */
export function createEventHandler<T = any>(
  eventType: DomainEventType,
  handler: (event: DomainEvent<T>) => Promise<void>
): IEventHandler<T> {
  return {
    eventType,
    handle: handler
  };
}
