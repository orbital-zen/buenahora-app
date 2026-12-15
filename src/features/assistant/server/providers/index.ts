/**
 * Capa de proveedores de IA intercambiables.
 *
 * CHATBOT_PROVIDER = anthropic (defecto) | openai | qwen | custom
 *  - anthropic: Claude                       → ANTHROPIC_API_KEY
 *  - openai:    GPT                          → OPENAI_API_KEY
 *  - qwen:      Qwen en Alibaba DashScope    → DASHSCOPE_API_KEY
 *  - custom:    cualquier API compatible con OpenAI (Ollama, vLLM, LM Studio,
 *               OpenRouter, etc.)            → CHATBOT_BASE_URL (+ CHATBOT_API_KEY)
 * CHATBOT_MODEL cambia el modelo de cualquiera de ellos.
 */
import { getEnv, streamClaude } from "./anthropic";

export interface ToolCall {
  id: string;
  name: string;
  input: any;
}
export type Turn =
  | { role: "user"; text: string }
  | { role: "assistant"; text: string; toolCalls: ToolCall[] }
  | { role: "tool"; results: { id: string; content: string; isError?: boolean }[] };

export interface ToolDef {
  name: string;
  description: string;
  input_schema: any;
}
export interface LLMResult {
  text: string;
  toolCalls: ToolCall[];
}
export interface Provider {
  id: string;
  model: string;
  stream(
    system: string,
    turns: Turn[],
    tools: readonly ToolDef[],
    onText: (delta: string) => void,
    signal?: AbortSignal,
  ): Promise<LLMResult>;
}

/* -------------------------------- Anthropic -------------------------------- */

function anthropicProvider(model: string): Provider {
  return {
    id: "anthropic",
    model,
    async stream(system, turns, tools, onText, signal) {
      const messages: any[] = [];
      for (const t of turns) {
        if (t.role === "user") messages.push({ role: "user", content: t.text });
        else if (t.role === "assistant") {
          const content: any[] = [];
          if (t.text) content.push({ type: "text", text: t.text });
          for (const c of t.toolCalls) content.push({ type: "tool_use", id: c.id, name: c.name, input: c.input });
          if (content.length) messages.push({ role: "assistant", content });
        } else {
          messages.push({
            role: "user",
            content: t.results.map((r) => ({
              type: "tool_result",
              tool_use_id: r.id,
              content: r.content,
              ...(r.isError ? { is_error: true } : {}),
            })),
          });
        }
      }
      const { content } = await streamClaude(
        {
          model,
          max_tokens: 1200,
          system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
          tools: tools.map((tool, i) => (i === tools.length - 1 ? { ...tool, cache_control: { type: "ephemeral" } } : tool)),
          messages,
        },
        onText,
        signal,
      );
      return {
        text: content.filter((b) => b.type === "text").map((b) => b.text).join(""),
        toolCalls: content
          .filter((b) => b.type === "tool_use")
          .map((b) => ({ id: b.id, name: b.name, input: b.input || {} })),
      };
    },
  };
}


/** Quita bloques <think>…</think> (razonamiento interno de Qwen3/DeepSeek en algunos servidores). */
function createThinkFilter(emit: (text: string) => void) {
  const OPEN = "<think>";
  const CLOSE = "</think>";
  let inThink = false;
  let pending = "";
  const partial = (text: string, tag: string) => {
    for (let k = Math.min(tag.length - 1, text.length); k > 0; k--) {
      if (text.endsWith(tag.slice(0, k))) return k;
    }
    return 0;
  };
  return {
    push(chunk: string) {
      pending += chunk;
      while (true) {
        if (inThink) {
          const end = pending.indexOf(CLOSE);
          if (end === -1) {
            pending = pending.slice(-(CLOSE.length - 1));
            return;
          }
          pending = pending.slice(end + CLOSE.length).replace(/^\s+/, "");
          inThink = false;
        } else {
          const start = pending.indexOf(OPEN);
          if (start !== -1) {
            if (start > 0) emit(pending.slice(0, start));
            pending = pending.slice(start + OPEN.length);
            inThink = true;
            continue;
          }
          const keep = partial(pending, OPEN);
          const out = pending.slice(0, pending.length - keep);
          if (out) emit(out);
          pending = pending.slice(pending.length - keep);
          return;
        }
      }
    },
    flush() {
      if (!inThink && pending) emit(pending);
      pending = "";
    },
  };
}

/* ------------------------- Compatible con OpenAI ------------------------- */

interface OpenAIConfig {
  id: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  /** OpenAI moderno usa max_completion_tokens; el resto, max_tokens. */
  tokenParam: "max_completion_tokens" | "max_tokens";
}

function openaiProvider(cfg: OpenAIConfig): Provider {
  return {
    id: cfg.id,
    model: cfg.model,
    async stream(system, turns, tools, onText, signal) {
      const messages: any[] = [{ role: "system", content: system }];
      for (const t of turns) {
        if (t.role === "user") messages.push({ role: "user", content: t.text });
        else if (t.role === "assistant") {
          const m: any = { role: "assistant", content: t.text || null };
          if (t.toolCalls.length) {
            m.tool_calls = t.toolCalls.map((c) => ({
              id: c.id,
              type: "function",
              function: { name: c.name, arguments: JSON.stringify(c.input ?? {}) },
            }));
          }
          messages.push(m);
        } else {
          for (const r of t.results) messages.push({ role: "tool", tool_call_id: r.id, content: r.content });
        }
      }

      const headers: Record<string, string> = { "content-type": "application/json" };
      if (cfg.apiKey) headers.authorization = `Bearer ${cfg.apiKey}`;

      const response = await fetch(`${cfg.baseUrl.replace(/\/$/, "")}/chat/completions`, {
        method: "POST",
        signal,
        headers,
        body: JSON.stringify({
          model: cfg.model,
          messages,
          stream: true,
          [cfg.tokenParam]: 2500,
          ...(cfg.id === "openai" && cfg.model.startsWith("gpt-5") ? {reasoning_effort:"low"} : {}),
          tools: tools.map((tool) => ({
            type: "function",
            function: { name: tool.name, description: tool.description, parameters: tool.input_schema },
          })),
        }),
      });
      if (!response.ok || !response.body) {
        const detail = await response.text().catch(() => "");
        throw new Error(`${cfg.id} HTTP ${response.status}: ${detail.slice(0, 300)}`);
      }

      let text = "";
      const think = createThinkFilter((out) => {
        text += out;
        onText(out);
      });
      const calls: { id: string; name: string; args: string }[] = [];
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      const handle = (chunk: any) => {
        const delta = chunk?.choices?.[0]?.delta;
        if (!delta) return;
        if (typeof delta.content === "string" && delta.content) think.push(delta.content);
        for (const tc of delta.tool_calls || []) {
          const i = Number(tc.index ?? 0);
          calls[i] ||= { id: "", name: "", args: "" };
          if (tc.id) calls[i].id = tc.id;
          if (tc.function?.name) calls[i].name += tc.function.name;
          if (tc.function?.arguments) calls[i].args += tc.function.arguments;
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buffer.indexOf("\n")) !== -1) {
          const line = buffer.slice(0, nl).trim();
          buffer = buffer.slice(nl + 1);
          if (!line.startsWith("data:")) continue;
          const data = line.slice(5).trim();
          if (!data || data === "[DONE]") continue;
          try {
            handle(JSON.parse(data));
          } catch {}
        }
      }

      think.flush();
      return {
        text,
        toolCalls: calls
          .filter((c) => c?.name)
          .map((c, i) => {
            let input: any = {};
            try {
              input = c.args ? JSON.parse(c.args) : {};
            } catch {}
            return { id: c.id || `call_${Date.now()}_${i}`, name: c.name, input };
          }),
      };
    },
  };
}

/* --------------------------------- fábrica --------------------------------- */

export function getProvider(connection?:{apiKey:string;model:string}): Provider | null {
  if(connection)return openaiProvider({id:"openai",apiKey:connection.apiKey,baseUrl:"https://api.openai.com/v1",model:connection.model,tokenParam:"max_completion_tokens"});
  const id = (getEnv("CHATBOT_PROVIDER") || "openai").toLowerCase();
  const model = getEnv("CHATBOT_MODEL") || (id === "openai" ? "gpt-5.4-mini" : "");

  if (!model) return null;
  switch (id) {
    case "anthropic": {
      if (!getEnv("ANTHROPIC_API_KEY")) return null;
      return anthropicProvider(model || "claude-sonnet-5-5");
    }
    case "openai": {
      const apiKey = getEnv("OPENAI_API_KEY");
      if (!apiKey) return null;
      return openaiProvider({
        id,
        apiKey,
        baseUrl: getEnv("CHATBOT_BASE_URL") || "https://api.openai.com/v1",
        model: model || "gpt-4.1-mini",
        tokenParam: "max_completion_tokens",
      });
    }
    case "qwen": {
      const apiKey = getEnv("DASHSCOPE_API_KEY");
      if (!apiKey) return null;
      return openaiProvider({
        id,
        apiKey,
        // Región internacional. En China continental: https://dashscope.aliyuncs.com/compatible-mode/v1
        baseUrl: getEnv("CHATBOT_BASE_URL") || "https://dashscope-intl.aliyuncs.com/compatible-mode/v1",
        model: model || "qwen-plus",
        tokenParam: "max_tokens",
      });
    }
    case "custom": {
      const baseUrl = getEnv("CHATBOT_BASE_URL");
      if (!baseUrl || !model) return null;
      return openaiProvider({
        id,
        apiKey: getEnv("CHATBOT_API_KEY"),
        baseUrl,
        model,
        tokenParam: "max_tokens",
      });
    }
    default:
      return null;
  }
}
