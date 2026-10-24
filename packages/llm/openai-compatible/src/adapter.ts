/**
 * OpenAI-compatible HTTP and SSE streaming adapter implementation.
 *
 * @module @deepseek-ai/dsh-llm-openai-compatible/adapter
 */

import { brandString } from '@deepseek-ai/dsh-brand'
import {
  LlmAdapter,
  LlmError,
  type FinishReason,
  type GenerateOptions,
  type LlmModelInfo,
  type LlmProviderInfo,
  type LlmResolvedModelInfo,
  type StreamChunk,
  type TokenUsage,
  type ToolCallId,
} from '@deepseek-ai/dsh-llm'
import type { OpenAiCompatibleConfig } from './types.ts'

/**
 * Parse an SSE readable stream into trimmed data payloads.
 * @param stream - Readable byte stream from the fetch response.
 * @returns Async generator yielding SSE data payloads.
 */
async function* parseSseStream(stream: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      for (const line of lines) {
        const trimmed = line.trim()
        if (trimmed.startsWith('data:')) {
          const data = trimmed.slice(5).trim()
          if (data.length > 0) yield data
        }
      }
    }
    const tail = buffer.trim()
    if (tail.startsWith('data:')) {
      const data = tail.slice(5).trim()
      if (data.length > 0) yield data
    }
  } finally {
    reader.releaseLock()
  }
}

/**
 * Serialize GenerateOptions messages into OpenAI chat completion message format.
 * @param options - Assembled LLM generation options.
 * @returns Array of wire-format message objects.
 */
function serializeMessages(options: GenerateOptions): Array<Record<string, unknown>> {
  const wire: Array<Record<string, unknown>> = []
  if (options.system) {
    wire.push({ role: 'system', content: options.system })
  }
  for (const message of options.messages) {
    if (typeof message.content === 'string') {
      wire.push({ role: message.role, content: message.content })
      continue
    }
    let text = ''
    const toolCalls: Array<Record<string, unknown>> = []
    for (const block of message.content) {
      if (block.type === 'text') {
        text += block.text
      } else if (block.type === 'tool-call') {
        toolCalls.push({
          id: block.id,
          type: 'function',
          function: {
            name: block.name,
            arguments: block.arguments,
          },
        })
      }
    }
    if (message.role === 'assistant' && toolCalls.length > 0) {
      wire.push({
        role: 'assistant',
        content: text.length > 0 ? text : null,
        tool_calls: toolCalls,
      })
    } else {
      wire.push({
        role: message.role,
        content: text,
      })
    }
  }
  return wire
}

/**
 * Format tool schemas into OpenAI tools structure.
 * @param options - Assembled generation options.
 * @returns Tools array if present, otherwise undefined.
 */
function formatTools(options: GenerateOptions): Array<Record<string, unknown>> | undefined {
  if (!options.tools || options.tools.length === 0) return undefined
  return options.tools.map(tool => ({
    type: 'function',
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    },
  }))
}

/**
 * LlmAdapter implementation connecting to any standard OpenAI-compatible `/chat/completions` endpoint.
 */
export class OpenAiCompatibleAdapter extends LlmAdapter {
  private readonly baseUrl: string
  private readonly apiKey: string
  private readonly defaultModel: string

  /**
   * @param config - Validated endpoint configuration.
   */
  constructor(config: OpenAiCompatibleConfig) {
    super()
    this.baseUrl = config.baseUrl?.replace(/\/+$/u, '') || 'https://api.openai.com/v1'
    this.apiKey = config.apiKey ?? ''
    this.defaultModel = config.model ?? 'gpt-4o'
  }

  /**
   * @param provider - Route identity.
   * @returns Metadata for provider display.
   */
  override providerInfo(provider: string): LlmProviderInfo {
    return { id: provider, name: 'OpenAI Compatible' }
  }

  /**
   * @param provider - Route identity.
   * @returns Advertised models.
   */
  override listModels(provider: string): Promise<readonly LlmModelInfo[]> {
    return Promise.resolve([
      {
        provider,
        id: this.defaultModel,
        name: this.defaultModel,
        description: 'Configured OpenAI-compatible model',
      },
    ])
  }

  /**
   * @param provider - Route identity.
   * @param model - Model name.
   * @param _signal - Optional abort signal.
   * @returns Resolved model metadata.
   */
  override resolveModel(
    provider: string,
    model: string,
    _signal?: AbortSignal,
  ): Promise<LlmResolvedModelInfo> {
    return Promise.resolve({
      provider,
      id: model,
      name: model,
      context: {
        contextWindow: 128_000,
        maxTokens: 4096,
      },
    })
  }

  /**
   * Stream completions from the OpenAI-compatible endpoint.
   * @param options - Generation parameters and messages.
   * @returns Async stream of StreamChunk events.
   */
  override async *stream(options: GenerateOptions): AsyncIterable<StreamChunk> {
    const url = `${this.baseUrl}/chat/completions`
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'text/event-stream',
    }
    if (this.apiKey.length > 0) {
      headers.Authorization = `Bearer ${this.apiKey}`
    }

    const tools = formatTools(options)
    const requestBody: Record<string, unknown> = {
      model: options.model || this.defaultModel,
      messages: serializeMessages(options),
      stream: true,
      stream_options: { include_usage: true },
    }
    if (options.maxTokens !== undefined) requestBody.max_tokens = options.maxTokens
    if (options.temperature !== undefined) requestBody.temperature = options.temperature
    if (tools !== undefined) requestBody.tools = tools
    if (options.stop !== undefined && options.stop.length > 0) requestBody.stop = options.stop

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(requestBody),
      ...options.signal !== undefined ? { signal: options.signal } : {},
    })

    if (!response.ok) {
      const errText = await response.text().catch(() => '')
      throw new LlmError(`OpenAI-compatible request failed (${response.status}): ${errText}`, 'PROVIDER_ERROR')
    }
    if (!response.body) {
      throw new LlmError('OpenAI-compatible response body is empty', 'MALFORMED_RESPONSE')
    }

    let finishReason: FinishReason = { kind: 'stop' }
    let usage: TokenUsage | undefined
    let textBlockIndex: number | undefined
    let reasoningBlockIndex: number | undefined
    let currentBlockIndex = 0
    const toolCallIndices = new Map<number, number>()

    for await (const data of parseSseStream(response.body)) {
      if (data === '[DONE]') break
      let parsed: {
        choices?: Array<{
          finish_reason?: string | null
          delta?: {
            content?: string | null
            reasoning_content?: string | null
            tool_calls?: Array<{
              index?: number
              id?: string
              function?: { name?: string; arguments?: string }
            }>
          }
        }>
        usage?: {
          prompt_tokens?: number
          completion_tokens?: number
          total_tokens?: number
          prompt_tokens_details?: {
            cached_tokens?: number
          }
          prompt_cache_hit_tokens?: number
          cache_read_input_tokens?: number
        }
      }
      try {
        parsed = JSON.parse(data)
      } catch {
        continue
      }

      if (parsed.usage) {
        const cacheRead = parsed.usage.prompt_tokens_details?.cached_tokens
          ?? parsed.usage.prompt_cache_hit_tokens
          ?? parsed.usage.cache_read_input_tokens
        usage = {
          inputTokens: parsed.usage.prompt_tokens ?? 0,
          outputTokens: parsed.usage.completion_tokens ?? 0,
          totalTokens: parsed.usage.total_tokens ?? 0,
          ...cacheRead !== undefined ? { cacheReadTokens: cacheRead } : {},
        }
      }

      const choice = parsed.choices?.[0]
      if (!choice) continue

      if (choice.finish_reason) {
        switch (choice.finish_reason) {
          case 'stop': finishReason = { kind: 'stop' }; break
          case 'length': finishReason = { kind: 'max-tokens' }; break
          case 'tool_calls': finishReason = { kind: 'tool-calls' }; break
          default: finishReason = { kind: 'stop' }; break
        }
      }

      const delta = choice.delta
      if (!delta) continue

      if (delta.reasoning_content) {
        if (reasoningBlockIndex === undefined) {
          reasoningBlockIndex = currentBlockIndex++
        }
        yield {
          type: 'reasoning-delta',
          index: reasoningBlockIndex,
          text: delta.reasoning_content,
        }
      }

      if (delta.content) {
        if (textBlockIndex === undefined) {
          textBlockIndex = currentBlockIndex++
        }
        yield {
          type: 'text-delta',
          index: textBlockIndex,
          text: delta.content,
        }
      }

      if (Array.isArray(delta.tool_calls)) {
        for (const tc of delta.tool_calls) {
          const tcIndex = tc.index ?? 0
          let blockIdx = toolCallIndices.get(tcIndex)
          if (blockIdx === undefined) {
            blockIdx = currentBlockIndex++
            toolCallIndices.set(tcIndex, blockIdx)
          }
          yield {
            type: 'tool-call-delta',
            index: blockIdx,
            id: brandString<ToolCallId>(tc.id || `call_${tcIndex}`),
            ...tc.function?.name ? { name: tc.function.name } : {},
            argumentsDelta: tc.function?.arguments || '',
          }
        }
      }
    }

    if (usage) {
      yield {
        type: 'usage',
        usage,
      }
    }

    yield {
      type: 'finish',
      reason: finishReason,
    }
  }
}
