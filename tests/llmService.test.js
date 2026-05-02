const { parseResponse, buildUserMessage, OPENAI_MODELS, SYSTEM_PROMPT } = require("../src/services/llmService");

describe("llmService", () => {
  describe("SYSTEM_PROMPT", () => {
    test("includes JSON response schema", () => {
      expect(SYSTEM_PROMPT).toContain('"analysis"');
      expect(SYSTEM_PROMPT).toContain('"suggested_actions"');
      expect(SYSTEM_PROMPT).toContain('"confidence"');
    });

    test("includes balancing guidelines", () => {
      expect(SYSTEM_PROMPT).toContain("easy");
      expect(SYSTEM_PROMPT).toContain("medium");
      expect(SYSTEM_PROMPT).toContain("hard");
    });
  });

  describe("OPENAI_MODELS", () => {
    test("includes standard models", () => {
      expect(OPENAI_MODELS).toContain("gpt-3.5-turbo");
      expect(OPENAI_MODELS).toContain("gpt-4o");
    });

    test("does not include non-existent models", () => {
      expect(OPENAI_MODELS).not.toContain("llama3.1:latest");
    });
  });

  describe("buildUserMessage", () => {
    test("includes JSON representation of config", () => {
      const config = { level: 1, difficulty: "easy", reward: 100, time_limit: 30 };
      const message = buildUserMessage(config);
      expect(message).toContain('"level": 1');
      expect(message).toContain('"difficulty": "easy"');
    });
  });

  describe("parseResponse", () => {
    test("parses valid JSON response", () => {
      const json = JSON.stringify({
        analysis: "Config looks good.",
        suggested_actions: ["No changes needed"],
        confidence: 0.9,
      });
      const result = parseResponse(json, "gpt-3.5-turbo");
      expect(result.analysis).toBe("Config looks good.");
      expect(result.suggested_actions).toEqual(["No changes needed"]);
      expect(result.confidence).toBe(0.9);
      expect(result.model_used).toBe("gpt-3.5-turbo");
    });

    test("handles markdown-wrapped JSON", () => {
      const json = "```json\n" + JSON.stringify({
        analysis: "Reward is too high.",
        suggested_actions: ["Lower reward"],
        confidence: 0.85,
      }) + "\n```";
      const result = parseResponse(json, "llama3.1:latest");
      expect(result.analysis).toBe("Reward is too high.");
      expect(result.confidence).toBe(0.85);
      expect(result.model_used).toBe("llama3.1:latest");
    });

    test("extracts JSON from response with extra text", () => {
      const json = JSON.stringify({
        analysis: "Config looks fine.",
        suggested_actions: [],
        confidence: 0.7,
      });
      const messy = "Here is my analysis:\n```json\n" + json + "\n```\nHope this helps!";
      const result = parseResponse(messy, "llama3.2:1b");
      expect(result.analysis).toBe("Config looks fine.");
      expect(result.confidence).toBe(0.7);
    });

    test("handles object-style suggested_actions from local models", () => {
      const json = JSON.stringify({
        analysis: "Issues found.",
        suggested_actions: [
          { action: "Reduce reward", confidence: 0.8 },
          { action: "Increase time", confidence: 0.7 },
        ],
        confidence: 0.9,
      });
      const result = parseResponse(json, "llama3.2:1b");
      expect(result.suggested_actions).toEqual(["Reduce reward", "Increase time"]);
    });

    test("extracts JSON embedded in plain text (no fences)", () => {
      const text = 'Here is the result: {"analysis": "Good config.", "suggested_actions": [], "confidence": 0.5} end.';
      const result = parseResponse(text, "mistral:latest");
      expect(result.analysis).toBe("Good config.");
      expect(result.confidence).toBe(0.5);
    });

    test("handles plain text (non-JSON) gracefully", () => {
      const result = parseResponse("This is not JSON at all.", "gpt-4");
      expect(result.analysis).toBe("This is not JSON at all.");
      expect(result.suggested_actions).toEqual([]);
      expect(result.confidence).toBeNull();
    });

    test("handles missing fields in JSON", () => {
      const json = JSON.stringify({ analysis: "Some analysis" });
      const result = parseResponse(json, "gpt-4o");
      expect(result.analysis).toBe("Some analysis");
      expect(result.suggested_actions).toEqual([]);
      expect(result.confidence).toBeNull();
    });

    test("handles non-numeric confidence", () => {
      const json = JSON.stringify({
        analysis: "Test",
        suggested_actions: [],
        confidence: "high",
      });
      const result = parseResponse(json, "gpt-4o");
      expect(result.confidence).toBeNull();
    });

    test("uses fallback analysis when analysis is empty", () => {
      const json = JSON.stringify({
        analysis: "",
        suggested_actions: [],
        confidence: 0.5,
      });
      const result = parseResponse(json, "gpt-4o");
      expect(result.analysis).toBe("No analysis provided.");
    });
  });
});
