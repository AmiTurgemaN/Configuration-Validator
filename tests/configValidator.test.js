const { validateConfig } = require("../src/schema/configValidator");

describe("configValidator", () => {
  describe("valid configurations", () => {
    test("accepts a complete valid config", () => {
      const result = validateConfig({
        level: 1,
        difficulty: "easy",
        reward: 100,
        time_limit: 30,
      });
      expect(result.valid).toBe(true);
      expect(result.errors).toEqual([]);
    });

    test("accepts all difficulty values", () => {
      for (const difficulty of ["easy", "medium", "hard"]) {
        const result = validateConfig({
          level: 5,
          difficulty,
          reward: 500,
          time_limit: 30,
        });
        expect(result.valid).toBe(true);
      }
    });

    test("accepts boundary values", () => {
      const result = validateConfig({
        level: 1,
        difficulty: "easy",
        reward: 1,
        time_limit: 1,
      });
      expect(result.valid).toBe(true);
    });
  });

  describe("missing required fields", () => {
    test("rejects empty object", () => {
      const result = validateConfig({});
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThanOrEqual(4);
    });

    test("rejects config missing difficulty", () => {
      const result = validateConfig({
        level: 1,
        reward: 100,
        time_limit: 30,
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: "difficulty" }),
        ])
      );
    });

    test("rejects config missing time_limit", () => {
      const result = validateConfig({
        level: 1,
        difficulty: "easy",
        reward: 100,
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: "time_limit" }),
        ])
      );
    });
  });

  describe("invalid types", () => {
    test("rejects non-integer level", () => {
      const result = validateConfig({
        level: 1.5,
        difficulty: "easy",
        reward: 100,
        time_limit: 30,
      });
      expect(result.valid).toBe(false);
    });

    test("rejects string reward", () => {
      const result = validateConfig({
        level: 1,
        difficulty: "easy",
        reward: "one hundred",
        time_limit: 30,
      });
      expect(result.valid).toBe(false);
    });

    test("rejects invalid difficulty value", () => {
      const result = validateConfig({
        level: 1,
        difficulty: "nightmare",
        reward: 100,
        time_limit: 30,
      });
      expect(result.valid).toBe(false);
    });
  });

  describe("boundary violations", () => {
    test("rejects level below 1", () => {
      const result = validateConfig({
        level: 0,
        difficulty: "easy",
        reward: 100,
        time_limit: 30,
      });
      expect(result.valid).toBe(false);
    });

    test("rejects reward below 1", () => {
      const result = validateConfig({
        level: 1,
        difficulty: "easy",
        reward: 0,
        time_limit: 30,
      });
      expect(result.valid).toBe(false);
    });

    test("rejects time_limit below 1", () => {
      const result = validateConfig({
        level: 1,
        difficulty: "easy",
        reward: 100,
        time_limit: 0,
      });
      expect(result.valid).toBe(false);
    });
  });

  describe("additional properties", () => {
    test("rejects unknown fields", () => {
      const result = validateConfig({
        level: 1,
        difficulty: "easy",
        reward: 100,
        time_limit: 30,
        extra_field: "not allowed",
      });
      expect(result.valid).toBe(false);
    });
  });
});
