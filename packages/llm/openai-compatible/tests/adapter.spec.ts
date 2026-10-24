import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { LlmRuntime } from '@deepseek-ai/dsh-llm'
import { apply, OpenAiCompatibleAdapter } from '../src/index.ts'

describe('OpenAiCompatibleAdapter', () => {
  it('creates adapter instance with default configuration', async () => {
    const adapter = new OpenAiCompatibleAdapter({})
    expect(adapter.providerInfo('openai-compatible')).toEqual({
      id: 'openai-compatible',
      name: 'OpenAI Compatible',
    })
    const models = await adapter.listModels('openai-compatible')
    expect(models).toHaveLength(1)
    expect(models[0]?.id).toBe('gpt-4o')
  })

  it('registers on ctx.llm via apply()', async () => {
    const ctx = new Context()
    await ctx.plugin(LlmRuntime)
    apply(ctx, {
      baseUrl: 'https://api.openai.com/v1',
      apiKey: 'test-key',
      model: 'gpt-4o-mini',
    })
    const providers = ctx.llm.listProviders()
    expect(providers.some(p => p.id === 'openai-compatible')).toBe(true)
  })
})
