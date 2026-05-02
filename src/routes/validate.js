const express = require("express");
const { validateConfig } = require("../schema/configValidator");
const { analyzeWithLLM, getAvailableModels, OPENAI_MODELS } = require("../services/llmService");

const router = express.Router();

router.post("/validate", async (req, res) => {
  try {
    const config = req.body.config || req.body;
    const model = req.body.model || "gpt-3.5-turbo";

    const schemaResult = validateConfig(config);

    if (!schemaResult.valid) {
      return res.json({
        schema_validation: schemaResult,
        llm_feedback: {
          analysis: "Schema validation failed. Fix the configuration errors before LLM analysis.",
          suggested_actions: ["Fix the schema errors listed above"],
          confidence: null,
        },
      });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    const isOpenAI = OPENAI_MODELS.includes(model);

    if (isOpenAI && !apiKey) {
      return res.status(500).json({
        error: "OPENAI_API_KEY is not configured on the server.",
      });
    }

    const llmFeedback = await analyzeWithLLM(config, apiKey, model);

    res.json({
      schema_validation: schemaResult,
      llm_feedback: llmFeedback,
    });
  } catch (err) {
    console.error("Validation error:", err.message);

    if (err.status === 401 || err.code === "invalid_api_key") {
      return res.status(401).json({
        error: "Invalid OpenAI API key. Check your configuration.",
      });
    }

    res.status(500).json({ error: err.message || "Internal server error during validation." });
  }
});

router.get("/models", async (_req, res) => {
  try {
    const models = await getAvailableModels();
    res.json(models);
  } catch {
    res.json({ openai: [], ollama: [] });
  }
});

module.exports = router;
