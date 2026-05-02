const OpenAI = require("openai");
const { isOllamaAvailable, getOllamaModels, chatWithOllama } = require("./ollamaService");

const SYSTEM_PROMPT = `You are a senior game designer reviewing configuration parameters for a mobile puzzle game.
Your goal is to identify balance issues, design risks, and player-experience problems in a single level configuration.

## Configuration fields
| Field       | Type    | Description                                                |
|-------------|---------|-------------------------------------------------------------|
| level       | integer | Progression number (1 = first level; higher = harder)       |
| difficulty  | string  | "easy", "medium", or "hard"                                 |
| reward      | number  | In-game currency granted on completion                      |
| time_limit  | number  | Seconds the player has to finish the level                  |

## Balancing reference (soft guidelines — use judgment, not hard cutoffs)
| Difficulty | Typical reward | Typical time_limit |
|------------|----------------|--------------------|
| easy       | 100 – 500      | 30 – 120 s         |
| medium     | 500 – 2 000    | 20 – 60 s          |
| hard       | 2 000 – 5 000  | 10 – 30 s          |

## Analysis checklist (evaluate each)
1. **Reward vs. difficulty mismatch** — Is the reward too high or too low for the stated difficulty?
2. **Time pressure** — Is the time_limit too tight (frustrating) or too generous (no challenge) for the difficulty?
3. **Progression coherence** — Does the level number make sense with the difficulty? (e.g., level 1 should not be hard)
4. **Economy impact** — Could this config allow currency farming or create inflation if many players reach it?
5. **Player experience** — Would a typical player find this level fair and fun, or frustrating and confusing?

## Response rules
- Return ONLY a single JSON object — no markdown fences, no explanation outside the JSON.
- Use this exact schema:
{
  "analysis": "<2-4 sentence summary covering the most important findings>",
  "suggested_actions": ["<concrete action 1>", "<concrete action 2>"],
  "confidence": <float 0-1, where 1 = certain the config has issues, 0 = uncertain>
}
- If the configuration looks balanced, say so and return an empty suggested_actions array.
- Keep suggested_actions specific and actionable (include numbers when possible).`;

const DEFAULT_MODEL = "gpt-3.5-turbo";

const OPENAI_MODELS = [
  "gpt-4o",
  "gpt-4o-mini",
  "gpt-4-turbo",
  "gpt-4",
  "gpt-3.5-turbo",
];

function buildUserMessage(config) {
  return `Analyze this game level configuration:\n${JSON.stringify(config, null, 2)}`;
}

function extractJSON(text) {
  // Try 1: parse the entire text as JSON
  try {
    return JSON.parse(text);
  } catch {}

  // Try 2: extract from markdown code fences (```json ... ```)
  const fenceMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/i);
  if (fenceMatch) {
    try {
      return JSON.parse(fenceMatch[1]);
    } catch {}
  }

  // Try 3: find the first { ... } block in the text
  const braceStart = text.indexOf("{");
  const braceEnd = text.lastIndexOf("}");
  if (braceStart !== -1 && braceEnd > braceStart) {
    try {
      return JSON.parse(text.slice(braceStart, braceEnd + 1));
    } catch {}
  }

  return null;
}

function parseResponse(content, modelUsed) {
  const parsed = extractJSON(content);
  if (parsed) {
    return {
      analysis: parsed.analysis || "No analysis provided.",
      suggested_actions: Array.isArray(parsed.suggested_actions)
        ? parsed.suggested_actions.map((a) => (typeof a === "string" ? a : a.action || JSON.stringify(a)))
        : [],
      confidence: typeof parsed.confidence === "number" ? parsed.confidence : null,
      model_used: modelUsed,
    };
  }

  return {
    analysis: content,
    suggested_actions: [],
    confidence: null,
    model_used: modelUsed,
  };
}

async function analyzeWithOpenAI(config, apiKey, model) {
  const selectedModel = OPENAI_MODELS.includes(model) ? model : DEFAULT_MODEL;
  const client = new OpenAI({ apiKey });

  const response = await client.chat.completions.create({
    model: selectedModel,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: buildUserMessage(config) },
    ],
    temperature: 0.3,
    max_tokens: 500,
  });

  const content = response.choices[0].message.content.trim();
  return parseResponse(content, selectedModel);
}

async function analyzeWithOllama(config, model) {
  const content = await chatWithOllama(model, SYSTEM_PROMPT, buildUserMessage(config));
  return parseResponse(content, model);
}

async function analyzeWithLLM(config, apiKey, model = DEFAULT_MODEL) {
  const isOpenAIModel = OPENAI_MODELS.includes(model);

  if (isOpenAIModel) {
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is required for OpenAI models.");
    }
    return analyzeWithOpenAI(config, apiKey, model);
  }

  // Assume it's an Ollama model
  const ollamaUp = await isOllamaAvailable();
  if (!ollamaUp) {
    throw new Error(
      `Ollama is not running. Start it with "ollama serve" or select an OpenAI model.`
    );
  }
  return analyzeWithOllama(config, model);
}

async function getAvailableModels() {
  const models = { openai: [], ollama: [] };

  if (process.env.OPENAI_API_KEY) {
    models.openai = [...OPENAI_MODELS];
  }

  const localModelsEnabled = process.env.ENABLE_LOCAL_MODELS !== "false";
  if (localModelsEnabled) {
    models.ollama = await getOllamaModels();
  }

  return models;
}

module.exports = {
  analyzeWithLLM,
  getAvailableModels,
  SYSTEM_PROMPT,
  OPENAI_MODELS,
  parseResponse,
  buildUserMessage,
};
