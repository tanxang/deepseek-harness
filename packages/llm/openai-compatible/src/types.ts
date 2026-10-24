/**
 * Configuration and protocol types for the OpenAI-compatible LLM adapter.
 *
 * @module @deepseek-ai/dsh-llm-openai-compatible/types
 */

/** Validated plugin configuration for OpenAI-compatible endpoints. */
export interface OpenAiCompatibleConfig {
  /** Base URL of the OpenAI-compatible API endpoint (defaults to https://api.openai.com/v1). */
  baseUrl?: string
  /** API key for authenticating requests (optional, defaults to empty or environment). */
  apiKey?: string
  /** Default model name to use when none is specified (defaults to gpt-4o). */
  model?: string
}
