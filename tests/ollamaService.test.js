const { isOllamaAvailable, getOllamaModels, OLLAMA_BASE_URL } = require("../src/services/ollamaService");

describe("ollamaService", () => {
  describe("OLLAMA_BASE_URL", () => {
    test("defaults to localhost:11434", () => {
      expect(OLLAMA_BASE_URL).toMatch(/localhost:11434/);
    });
  });

  describe("isOllamaAvailable", () => {
    test("returns a boolean", async () => {
      const result = await isOllamaAvailable();
      expect(typeof result).toBe("boolean");
    });

    test("does not throw even if Ollama is not running", async () => {
      await expect(isOllamaAvailable()).resolves.not.toThrow();
    });
  });

  describe("getOllamaModels", () => {
    test("returns an array", async () => {
      const models = await getOllamaModels();
      expect(Array.isArray(models)).toBe(true);
    });

    test("does not throw even if Ollama is not running", async () => {
      await expect(getOllamaModels()).resolves.not.toThrow();
    });
  });
});
