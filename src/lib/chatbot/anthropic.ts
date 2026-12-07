/**
 * Cliente mínimo de la Messages API de Anthropic con streaming (sin dependencias).
 * La clave vive solo en el servidor: ANTHROPIC_API_KEY (sin prefijo PUBLIC_).
 */

const API_URL = "https://api.anthropic.com/v1/messages";

export function getEnv(name: string): string {
  const fromVite = (import.meta.env as Record<string, string | undefined> | undefined)?.[name];
  if (fromVite) return fromVite;
  return typeof process !== "undefined" ? process.env?.[name] || "" : "";
}

export interface StreamResult {
  content: any[];
  stopReason: string | null;
}

export async function streamClaude(
  body: Record<string, unknown>,
  onText: (delta: string) => void,
  signal?: AbortSignal,
): Promise<StreamResult> {
  const apiKey = getEnv("ANTHROPIC_API_KEY");
  if (!apiKey) throw new Error("Falta ANTHROPIC_API_KEY en el servidor.");

  const response = await fetch(API_URL, {
    method: "POST",
    signal,
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({ ...body, stream: true }),
  });

  if (!response.ok || !response.body) {
    const detail = await response.text().catch(() => "");
    throw Object.assign(new Error(`Anthropic HTTP ${response.status}: ${detail.slice(0, 300)}`), {
      status: response.status,
    });
  }

  const blocks: any[] = [];
  let stopReason: string | null = null;
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const handle = (event: any) => {
    switch (event.type) {
      case "content_block_start": {
        const block = { ...event.content_block };
        if (block.type === "text") block.text = "";
        if (block.type === "tool_use") block._json = "";
        if (block.type === "thinking") block.thinking = block.thinking || "";
        blocks[event.index] = block;
        break;
      }
      case "content_block_delta": {
        const block = blocks[event.index];
        const delta = event.delta;
        if (!block) break;
        if (delta.type === "text_delta") {
          block.text += delta.text;
          onText(delta.text);
        } else if (delta.type === "input_json_delta") {
          block._json += delta.partial_json;
        } else if (delta.type === "thinking_delta") {
          block.thinking += delta.thinking;
        } else if (delta.type === "signature_delta") {
          block.signature = (block.signature || "") + delta.signature;
        }
        break;
      }
      case "content_block_stop": {
        const block = blocks[event.index];
        if (block?.type === "tool_use") {
          try {
            block.input = block._json ? JSON.parse(block._json) : {};
          } catch {
            block.input = {};
          }
          delete block._json;
        }
        break;
      }
      case "message_delta":
        stopReason = event.delta?.stop_reason ?? stopReason;
        break;
      case "error":
        throw new Error(event.error?.message || "Error de streaming de Anthropic.");
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let split: number;
    while ((split = buffer.indexOf("\n\n")) !== -1) {
      const raw = buffer.slice(0, split);
      buffer = buffer.slice(split + 2);
      const data = raw
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trim())
        .join("");
      if (!data) continue;
      try {
        handle(JSON.parse(data));
      } catch (error: any) {
        if (error?.message && !(error instanceof SyntaxError)) throw error;
      }
    }
  }

  return { content: blocks.filter(Boolean), stopReason };
}
