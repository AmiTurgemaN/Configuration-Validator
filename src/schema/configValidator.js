const Ajv = require("ajv");

const ajv = new Ajv({ allErrors: true });

const configSchema = {
  type: "object",
  properties: {
    level: {
      type: "integer",
      minimum: 1,
    },
    difficulty: {
      type: "string",
      enum: ["easy", "medium", "hard"],
    },
    reward: {
      type: "number",
      minimum: 1,
    },
    time_limit: {
      type: "number",
      minimum: 1,
    },
  },
  required: ["level", "difficulty", "reward", "time_limit"],
  additionalProperties: false,
};

const validate = ajv.compile(configSchema);

function validateConfig(config) {
  const valid = validate(config);
  return {
    valid,
    errors: valid
      ? []
      : validate.errors.map((err) => ({
          field: err.instancePath || err.params?.missingProperty || "",
          message: err.message,
        })),
  };
}

module.exports = { validateConfig };
