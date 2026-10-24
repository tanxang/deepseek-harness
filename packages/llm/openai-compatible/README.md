---
description: "OpenAI-compatible LLM provider adapter for ctx.llm: connects arbitrary OpenAI-compatible /chat/completions endpoints."
kind: "package-reference"
---

# @deepseek-ai/dsh-llm-openai-compatible

English | [中文](README.zh.md)

## Summary

`dsh-llm-openai-compatible` connects any model endpoint speaking the OpenAI `/chat/completions` protocol to the DeepSeek Harness LLM seam (`ctx.llm`). It streams responses via Server-Sent Events (SSE) and maps deltas to the canonical `StreamChunk` protocol.

## Table of Contents

- [Use this package](#use-this-package)
- [Understand the implementation](#understand-the-implementation)
- [Further Exploration](#further-exploration)
- [Model Experience](#model-experience)
- [Known Limitations and Deferred Work](#known-limitations-and-deferred-work)
- [Dev Note](#dev-note)

-----

<a id="use-this-package"></a>
## Use this package

Mount the adapter in any Cordis profile bundle (such as `dsh-web-app`):

```yaml
- name: '@deepseek-ai/dsh-llm-openai-compatible'
  config:
    baseUrl: 'https://api.openai.com/v1'
    apiKey: !!js process.env.OPENAI_API_KEY
    model: 'gpt-4o'
```

| Field | Default | Meaning |
|---|---|---|
| `baseUrl` | `https://api.openai.com/v1` | Endpoint base URL |
| `apiKey` | `""` | Bearer authorization API key |
| `model` | `gpt-4o` | Default model identifier |

-----

<a id="understand-the-implementation"></a>
## Understand the implementation

Extends `LlmAdapter` from `@deepseek-ai/dsh-llm` and registers under the `openai-compatible` route name. HTTP streaming hits `POST {baseUrl}/chat/completions` with `stream: true` and parses SSE deltas.

-----

<a id="further-exploration"></a>
## Further Exploration

- [LLM streaming seam](../../../docs/subsystems/llm-streaming.md) — stream chunk contracts.

-----

<a id="model-experience"></a>
## Model Experience

### Conversation history

Passes messages formatted as OpenAI chat completion messages.

<a id="known-limitations-and-deferred-work"></a>
## Known Limitations and Deferred Work

- **Endpoint compatibility** — targets endpoints implementing standard OpenAI `/chat/completions` SSE streaming format.

<a id="dev-note"></a>
### Dev Note

Working context for maintainers.
