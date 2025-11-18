import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { LLMConfig } from '../types';

export class LLMClient {
  private config: LLMConfig;

  constructor(config: LLMConfig) {
    this.config = {
      ...config,
      apiKey: config.apiKey || this.getApiKeyFromEnv(config.provider)
    };

    if (!this.config.apiKey) {
      throw new Error(`API key not found for provider: ${config.provider}`);
    }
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
  async complete(prompt: string, tools?: string[]): Promise<{ text: string; toolsUsed: string[] }> {
    const toolsUsed: string[] = [];

    // Log which tools would be used (not implementing actual tool calls for now)
    if (tools && tools.length > 0) {
      console.log(`[LLM] Available tools: ${tools.join(', ')}`);
      toolsUsed.push(...tools);
    }

    if (this.config.provider === 'openai') {
      return this.completeWithOpenAI(prompt, toolsUsed);
    } else {
      return this.completeWithAnthropic(prompt, toolsUsed);
    }
  }

  private async completeWithOpenAI(prompt: string, toolsUsed: string[]): Promise<{ text: string; toolsUsed: string[] }> {
    const openai = new OpenAI({ apiKey: this.config.apiKey });

    const model = this.config.model || 'gpt-4';
    const maxTokens = this.config.maxTokens || 1000;
    const temperature = this.config.temperature ?? 0.7;

    try {
      const response = await openai.chat.completions.create({
        model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: maxTokens,
        temperature
      });

      const text = response.choices[0]?.message?.content || '';
      return { text, toolsUsed };
    } catch (error: any) {
      throw new Error(`OpenAI API error: ${error.message}`);
    }
  }

  private async completeWithAnthropic(prompt: string, toolsUsed: string[]): Promise<{ text: string; toolsUsed: string[] }> {
    const anthropic = new Anthropic({ apiKey: this.config.apiKey });

    const model = this.config.model || 'claude-3-5-sonnet-20241022';
    const maxTokens = this.config.maxTokens || 1000;
    const temperature = this.config.temperature ?? 0.7;

    try {
      const response = await anthropic.messages.create({
        model,
        max_tokens: maxTokens,
        temperature,
        messages: [{ role: 'user', content: prompt }]
      });

      const textContent = response.content.find(block => block.type === 'text');
      const text = textContent && textContent.type === 'text' ? textContent.text : '';

      return { text, toolsUsed };
    } catch (error: any) {
      throw new Error(`Anthropic API error: ${error.message}`);
    }
  }
}
