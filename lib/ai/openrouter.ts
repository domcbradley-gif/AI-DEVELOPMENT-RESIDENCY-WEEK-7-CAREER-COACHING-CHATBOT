// Server-only AI gateway. OpenAI-compatible, so it works with OpenRouter,
// Groq, or any equivalent provider by setting AI_BASE_URL. The key never
// leaves the server.
export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export function isModelReady(): boolean {
  return Boolean(process.env.OPENROUTER_API_KEY);
}

export async function callModel(
  messages: ChatMessage[],
  opts: { model?: string } = {}
): Promise<string> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error("AI API key not set");
  const url =
    process.env.AI_BASE_URL ?? "https://openrouter.ai/api/v1/chat/completions";
  const model =
    opts.model ?? process.env.OPENROUTER_MODEL ?? "openai/gpt-4o-mini";

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model, messages, temperature: 0.2 }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`AI gateway error ${res.status}: ${detail.slice(0, 200)}`);
  }
  const data = await res.json();
  return data?.choices?.[0]?.message?.content ?? "";
}
