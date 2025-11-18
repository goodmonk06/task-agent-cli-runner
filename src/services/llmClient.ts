import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { LLMConfig } from '../types';
import { LLMConfigSchema, validateData } from '../schemas';
import logger from '../lib/logger';
import { ExternalServiceError, ValidationError } from '../lib/errors';
import { metrics } from '../lib/metrics';

export class LLMClient {
  private config: LLMConfig;

  constructor(config: LLMConfig) {
    // Validate config
    const validatedConfig = validateData(LLMConfigSchema, config);

    this.config = {
      ...validatedConfig,
      apiKey: validatedConfig.apiKey || this.getApiKeyFromEnv(validatedConfig.provider)
    };

    if (!this.config.apiKey) {
      throw new ValidationError(`API key not found for provider: ${validatedConfig.provider}`);
    }

    logger.info(`LLMClient initialized with provider: ${this.config.provider}`);
  }

  private getApiKeyFromEnv(provider: 'openai' | 'anthropic'): string | undefined {
    if (provider === 'openai') {
      return process.env.OPENAI_API_KEY;
    } else {
      return process.env.ANTHROPIC_API_KEY;
    }
  }

  /**
   * Generate a completion from the LLM
   */
  async complete(prompt: string, tools?: string[]): Promise<{ text: string; toolsUsed: string[]; tokensUsed?: number }> {
    const startTime = Date.now();
    const toolsUsed: string[] = [];

    // Log which tools would be used (not implementing actual tool calls for now)
    if (tools && tools.length > 0) {
      logger.info(`Available tools: ${tools.join(', ')}`);
      toolsUsed.push(...tools);
    }

    try {
      let result;
      if (this.config.provider === 'openai') {
        result = await this.completeWithOpenAI(prompt, toolsUsed);
      } else {
        result = await this.completeWithAnthropic(prompt, toolsUsed);
      }

      const duration = Date.now() - startTime;
      metrics.recordTiming('llm_completion', duration, {
        provider: this.config.provider,
        status: 'success'
      });
      metrics.incrementCounter('llm_requests_total', {
        provider: this.config.provider,
        status: 'success'
      });

      logger.info(`LLM completion successful`, {
        provider: this.config.provider,
        durationMs: duration,
        promptLength: prompt.length,
        responseLength: result.text.length,
        tokensUsed: result.tokensUsed
      });

      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      metrics.recordTiming('llm_completion', duration, {
        provider: this.config.provider,
        status: 'error'
      });
      metrics.incrementCounter('llm_requests_total', {
        provider: this.config.provider,
        status: 'error'
      });

      logger.error(`LLM completion failed`, {
        provider: this.config.provider,
        durationMs: duration,
        error
      });

      throw error;
    }
  }

  private async completeWithOpenAI(prompt: string, toolsUsed: string[]): Promise<{ text: string; toolsUsed: string[]; tokensUsed?: number }> {
    const openai = new OpenAI({ apiKey: this.config.apiKey });

    const model = this.config.model || 'gpt-4';
    const maxTokens = this.config.maxTokens || 1000;
    const temperature = this.config.temperature ?? 0.7;

    logger.debug(`Calling OpenAI API`, { model, maxTokens, temperature });

    try {
      const response = await openai.chat.completions.create({
        model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: maxTokens,
        temperature
      });

      const text = response.choices[0]?.message?.content || '';
      const tokensUsed = response.usage?.total_tokens;

      return { text, toolsUsed, tokensUsed };
    } catch (error: any) {
      logger.error(`OpenAI API error`, { error: error.message, stack: error.stack });
      throw new ExternalServiceError('OpenAI', error.message, { error });
    }
  }

  private async completeWithAnthropic(prompt: string, toolsUsed: string[]): Promise<{ text: string; toolsUsed: string[]; tokensUsed?: number }> {
    const anthropic = new Anthropic({ apiKey: this.config.apiKey });

    const model = this.config.model || 'claude-3-5-sonnet-20241022';
    const maxTokens = this.config.maxTokens || 1000;
    const temperature = this.config.temperature ?? 0.7;

    logger.debug(`Calling Anthropic API`, { model, maxTokens, temperature });

    try {
      const response = await anthropic.messages.create({
        model,
        max_tokens: maxTokens,
        temperature,
        messages: [{ role: 'user', content: prompt }]
      });

      const textContent = response.content.find(block => block.type === 'text');
      const text = textContent && textContent.type === 'text' ? textContent.text : '';
      const tokensUsed = response.usage.input_tokens + response.usage.output_tokens;

      return { text, toolsUsed, tokensUsed };
    } catch (error: any) {
      logger.error(`Anthropic API error`, { error: error.message, stack: error.stack });
      throw new ExternalServiceError('Anthropic', error.message, { error });
    }
  }
}
