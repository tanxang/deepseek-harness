/**
 * OpenAI-compatible model provider plugin for the DeepSeek Harness.
 *
 * @module @deepseek-ai/dsh-llm-openai-compatible
 */

import type { Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import type {} from '@deepseek-ai/dsh-llm'
import { OpenAiCompatibleAdapter } from './adapter.ts'
import type { OpenAiCompatibleConfig } from './types.ts'

export { OpenAiCompatibleAdapter } from './adapter.ts'
export type { OpenAiCompatibleConfig } from './types.ts'

/** Plugin name recognized by Loader. */
export const name = 'llm-openai-compatible'

/** Services required on the context. */
export const inject = ['llm']

/** Schemastery configuration schema. */
export const Config: z<OpenAiCompatibleConfig> = z.object({
  baseUrl: z.string().description('Base URL of the OpenAI-compatible endpoint').default('https://api.openai.com/v1'),
  apiKey: z.string().description('API key for bearer authorization').default(''),
  model: z.string().description('Default model name').default('gpt-4o'),
})

/**
 * Register the OpenAI-compatible adapter with the LLM seam.
 * @param ctx - Cordis context containing ctx.llm.
 * @param config - Validated plugin configuration.
 */
export function apply(ctx: Context, config: OpenAiCompatibleConfig): void {
  const adapter = new OpenAiCompatibleAdapter(config)
  ctx.effect(() => {
    return ctx.llm.registerAdapter(['openai-compatible'], adapter)
  }, 'llm-openai-compatible: register adapter')
}
