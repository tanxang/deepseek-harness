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

  it('parses cached tokens from usage stream chunks', async () => {
    const adapter = new OpenAiCompatibleAdapter({
      baseUrl: 'https://api.openai.com/v1',
      apiKey: 'test-key',
    })
    const sseResponse = [
      'data: {"choices":[{"delta":{"content":"Hi"}}]}',
      'data: {"choices":[{"delta":{}}],"usage":{"prompt_tokens":100,"completion_tokens":5,"total_tokens":105,"prompt_tokens_details":{"cached_tokens":80}}}',
      'data: [DONE]',
    ].join('\n\n')

    const originalFetch = globalThis.fetch
    globalThis.fetch = async () => new Response(new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(sseResponse))
        controller.close()
      },
    }), { status: 200, headers: { 'Content-Type': 'text/event-stream' } })

    try {
      const chunks = []
      for await (const chunk of adapter.stream({
        provider: 'openai-compatible',
        model: 'gpt-4o',
        messages: [],
      })) {
        chunks.push(chunk)
      }
      const usageChunk = chunks.find(c => c.type === 'usage')
      expect(usageChunk).toBeDefined()
      if (usageChunk && usageChunk.type === 'usage') {
        expect(usageChunk.usage.cacheReadTokens).toBe(80)
        expect(usageChunk.usage.inputTokens).toBe(100)
      }
    } finally {
      globalThis.fetch = originalFetch
    }
  })
})
