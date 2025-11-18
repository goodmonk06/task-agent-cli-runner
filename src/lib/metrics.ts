import logger from './logger';

/**
 * Simple metrics collection utility
 * For now, this logs metrics but can be extended to send to external services
 */

interface MetricLabels {
  [key: string]: string | number;
}

class MetricsCollector {
  private counters: Map<string, number> = new Map();
  private gauges: Map<string, number> = new Map();
  private histograms: Map<string, number[]> = new Map();

  /**
   * Increment a counter
   */
  incrementCounter(name: string, labels?: MetricLabels, value: number = 1): void {
    const key = this.buildKey(name, labels);
    const current = this.counters.get(key) || 0;
    this.counters.set(key, current + value);

    logger.debug(`Counter incremented: ${key} = ${current + value}`);
  }

  /**
   * Set a gauge value
   */
  setGauge(name: string, value: number, labels?: MetricLabels): void {
    const key = this.buildKey(name, labels);
    this.gauges.set(key, value);

    logger.debug(`Gauge set: ${key} = ${value}`);
  }

  /**
   * Record a histogram value (for timing, sizes, etc.)
   */
  recordHistogram(name: string, value: number, labels?: MetricLabels): void {
    const key = this.buildKey(name, labels);
    const values = this.histograms.get(key) || [];
    values.push(value);
    this.histograms.set(key, values);

    logger.debug(`Histogram recorded: ${key} = ${value}`);
  }

  /**
   * Record execution time
   */
  recordTiming(name: string, durationMs: number, labels?: MetricLabels): void {
    this.recordHistogram(`${name}_duration_ms`, durationMs, labels);
  }

  /**
   * Get all counters
   */
  getCounters(): Map<string, number> {
    return new Map(this.counters);
  }

  /**
   * Get all gauges
   */
  getGauges(): Map<string, number> {
    return new Map(this.gauges);
  }

  /**
   * Get histogram statistics
   */
  getHistogramStats(name: string, labels?: MetricLabels): {
    count: number;
    sum: number;
    avg: number;
    min: number;
    max: number;
  } | null {
    const key = this.buildKey(name, labels);
    const values = this.histograms.get(key);

    if (!values || values.length === 0) {
      return null;
    }

    const sum = values.reduce((a, b) => a + b, 0);
    const count = values.length;
    const avg = sum / count;
    const min = Math.min(...values);
    const max = Math.max(...values);

    return { count, sum, avg, min, max };
  }

  /**
   * Reset all metrics
   */
  reset(): void {
    this.counters.clear();
    this.gauges.clear();
    this.histograms.clear();
    logger.info('Metrics reset');
  }

  /**
   * Print metrics summary
   */
  printSummary(): void {
    console.log('\n=== Metrics Summary ===');

    if (this.counters.size > 0) {
      console.log('\nCounters:');
      this.counters.forEach((value, key) => {
        console.log(`  ${key}: ${value}`);
      });
    }

    if (this.gauges.size > 0) {
      console.log('\nGauges:');
      this.gauges.forEach((value, key) => {
        console.log(`  ${key}: ${value}`);
      });
    }

    if (this.histograms.size > 0) {
      console.log('\nHistograms:');
      this.histograms.forEach((values, key) => {
        const stats = this.getHistogramStats(key);
        if (stats) {
          console.log(`  ${key}:`);
          console.log(`    count: ${stats.count}`);
          console.log(`    avg: ${stats.avg.toFixed(2)}`);
          console.log(`    min: ${stats.min}`);
          console.log(`    max: ${stats.max}`);
        }
      });
    }

    console.log('\n');
  }

  private buildKey(name: string, labels?: MetricLabels): string {
    if (!labels || Object.keys(labels).length === 0) {
      return name;
    }

    const labelPairs = Object.entries(labels)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}="${v}"`)
      .join(',');

    return `${name}{${labelPairs}}`;
  }
}

// Singleton instance
export const metrics = new MetricsCollector();

/**
 * Decorator to measure execution time of async functions
 */
export function measureAsync<T extends (...args: any[]) => Promise<any>>(
  metricName: string,
  labels?: MetricLabels
) {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const start = Date.now();
      try {
        const result = await originalMethod.apply(this, args);
        const duration = Date.now() - start;
        metrics.recordTiming(metricName, duration, labels);
        return result;
      } catch (error) {
        const duration = Date.now() - start;
        metrics.recordTiming(metricName, duration, { ...labels, status: 'error' });
        throw error;
      }
    };

    return descriptor;
  };
}
