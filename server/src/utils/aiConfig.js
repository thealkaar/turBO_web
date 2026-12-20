let resolvedModelCache = null;

export function getAiConfig() {
  const groqKey = process.env.GROQ_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const genericKey = process.env.AI_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim();
  const apiKey = groqKey || geminiKey || genericKey;

  if (!apiKey) return null;

  const isGroq = Boolean(groqKey) || apiKey.startsWith('gsk_');
  const isGemini = !isGroq && (Boolean(geminiKey) || apiKey.startsWith('AIza'));

  const provider = isGroq ? 'groq' : isGemini ? 'gemini' : 'openai-compatible';

  const defaultBaseUrl = isGroq
    ? 'https://api.groq.com/openai/v1'
    : isGemini
    ? 'https://generativelanguage.googleapis.com/v1beta/openai'
    : 'https://api.openai.com/v1';

  const defaultModel = isGroq
    ? 'llama-3.1-8b-instant'
    : isGemini
    ? 'gemini-2.0-flash'
    : 'gpt-4o-mini';

  const configuredModel = process.env.AI_MODEL?.trim() || defaultModel;

  return {
    provider,
    apiKey,
    baseUrl: (process.env.AI_BASE_URL?.trim() || defaultBaseUrl).replace(/\/+$/, ''),
    model: resolvedModelCache?.forKey === apiKey ? resolvedModelCache.model : configuredModel,
  };
}

async function discoverFallbackModel(ai) {
  try {
    const res = await fetch(`${ai.baseUrl}/models`, {
      headers: { Authorization: `Bearer ${ai.apiKey}` },
    });
    if (!res.ok) return null;
    const json = await res.json();
    const ids = (json?.data || []).map((m) => m.id).filter(Boolean);

    const chatCandidates = ids.filter(
      (id) => !/whisper|tts|guard|embed|moderation|audio|vision-preview/i.test(id)
    );
    const preferredOrder = [
      /llama-3\.3-70b/i,
      /llama-3\.1-8b-instant/i,
      /llama-3\.1/i,
      /llama3/i,
      /qwen/i,
      /gemma/i,
      /mixtral/i,
      /gpt/i,
      /gemini/i,
    ];

    for (const pattern of preferredOrder) {
      const match = chatCandidates.find((id) => pattern.test(id));
      if (match) return match;
    }
    return chatCandidates[0] || null;
  } catch {
    return null;
  }
}

export async function callChatCompletion({ messages, temperature = 0.7, timeoutMs = 25_000 }) {
  const ai = getAiConfig();
  if (!ai) return null;

  async function send(modelName) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(`${ai.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ai.apiKey}`,
        },
        body: JSON.stringify({ model: modelName, temperature, messages }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  try {
    let model = ai.model;
    let res = await send(model);

    if (res.status === 404) {
      const fallback = await discoverFallbackModel(ai);
      if (fallback && fallback !== model) {
        console.warn(`[divshi] Model "${model}" unavailable; switching to "${fallback}".`);
        resolvedModelCache = { forKey: ai.apiKey, model: fallback };
        model = fallback;
        res = await send(model);
      }
    }

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.warn(`[divshi] LLM request failed (${res.status} ${ai.provider}/${model}): ${errText.slice(0, 200)}`);
      return null;
    }

    const data = await res.json();
    return data?.choices?.[0]?.message?.content?.trim() || null;
  } catch (err) {
    console.warn(`[divshi] LLM error (${ai.provider}/${ai.model}):`, err.message);
    return null;
  }
}
