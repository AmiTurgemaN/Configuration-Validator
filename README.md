# Configuration Validator with AI Review

A Node.js microservice that validates game level configurations using JSON schema validation (ajv) and AI-powered analysis via OpenAI or local Ollama models.

## Features

- **Schema Validation** — Validates configuration fields (`level`, `difficulty`, `reward`, `time_limit`) using ajv
- **LLM Analysis** — Sends configurations to an LLM for game-design feedback and risk identification
- **Model Selection** — Choose between OpenAI models (GPT-3.5 Turbo, GPT-4o, etc.) or any locally installed Ollama model
- **Local Model Support** — Auto-detects Ollama models; no Ollama required (gracefully optional)
- **Confidence Scoring** — Returns a confidence measure (0–1) on the LLM's analysis
- **Web UI** — Simple, responsive browser interface for interactive testing
- **Docker Support** — Dockerfile included for containerized deployment (including the UI)
- **Unit Tests** — Jest test suite covering schema validation, LLM response parsing, and Ollama integration

## Prerequisites

- Node.js 18+ (recommended: 20)
- An OpenAI API key ([get one here](https://platform.openai.com/api-keys)) — *or* Ollama for local-only usage

## Installation

```bash
git clone <repo-url>
cd configuration-validator
npm install
```

## Configure the LLM API Key

Create a `.env` file in the project root:

```bash
cp .env.example .env
```

Edit `.env` and set your OpenAI API key:

```env
OPENAI_API_KEY=sk-your-api-key-here
PORT=3000

# Optional: enable/disable local models via Ollama (default: true)
# ENABLE_LOCAL_MODELS=true
```

> **Note:** OpenAI models only appear in the UI when `OPENAI_API_KEY` is set. Local Ollama models only appear when Ollama is running and `ENABLE_LOCAL_MODELS` is not `false`. If no models are available, the UI shows "No models available" and disables the dropdown.

## Local Models with Ollama (Optional)

You can use **free, local LLMs** instead of (or alongside) OpenAI by installing [Ollama](https://ollama.com/download).

### Setup

1. **Download and install Ollama**: https://ollama.com/download
2. **Pull a model** (recommended: `gemma3:4b` — 3.3 GB, good balance of size and quality):
   ```bash
   ollama pull gemma3:4b
   ```
3. **Start the Ollama server** (if not already running):
   ```bash
   ollama serve
   ```

That's it — the service automatically detects all locally installed Ollama models and shows them in the UI dropdown.

### Recommended local models

| Model | Size | Quality | Notes |
|-------|------|---------|-------|
| **gemma3:4b** | 3.3 GB | Good | Best small model — reliable game balance analysis |
| llama3.1:8b | 4.7 GB | Very good | Larger but more capable |
| mistral:7b | 4.1 GB | Very good | Fast, strong reasoning |
| llama3.2:1b | 1.3 GB | Poor | Too small for reliable analysis — use only for testing connectivity |

### Notes

- Ollama is completely optional. If it's not installed or not running, Ollama models won't appear in the UI.
- Set `ENABLE_LOCAL_MODELS=false` in `.env` to hide local Ollama models entirely (even if Ollama is running).
- OpenAI models only appear when `OPENAI_API_KEY` is configured.
- You can use Ollama *without* an OpenAI API key if you only want local models.
- Any model you've pulled with `ollama pull` will be auto-detected.
- If no providers are configured, the UI shows "No models available" and disables validation.
- To customize the Ollama URL (e.g., running on another machine), set in `.env`:
  ```env
  OLLAMA_BASE_URL=http://your-host:11434
  ```

## Running the Service

```bash
# Production
npm start

# Development (auto-restart on changes)
npm run dev
```

The server starts at `http://localhost:3000`.

- **Web UI**: Open `http://localhost:3000` in your browser
- **API**: `POST http://localhost:3000/api/validate`

## Running Tests

```bash
npm test
```

## API Endpoints

### `POST /api/validate`

Validates a game level configuration.

**Request Body:**

```json
{
  "config": {
    "level": 12,
    "difficulty": "easy",
    "reward": 5000,
    "time_limit": 60
  },
  "model": "gpt-3.5-turbo"
}
```

The `model` field is optional (defaults to `gpt-3.5-turbo`). Use any OpenAI model name or a local Ollama model name (e.g., `gemma3:4b`).

**Response:**

```json
{
  "schema_validation": {
    "valid": true,
    "errors": []
  },
  "llm_feedback": {
    "analysis": "The reward value of 5000 seems disproportionately high for an easy level...",
    "suggested_actions": [
      "Reduce reward to 100-500 for easy difficulty",
      "Increase difficulty if you wish to keep a high reward"
    ],
    "confidence": 0.92,
    "model_used": "gpt-3.5-turbo"
  }
}
```

### `GET /api/models`

Returns available models grouped by provider (only includes providers that are configured):

```json
{
  "openai": ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "gpt-4", "gpt-3.5-turbo"],
  "ollama": ["gemma3:4b"]
}
```

- `openai` is empty if `OPENAI_API_KEY` is not set
- `ollama` is empty if Ollama is not running or `ENABLE_LOCAL_MODELS=false`


### `GET /api/health`

Health check endpoint.

## Example Commands

### Using an OpenAI model

```bash
curl -X POST http://localhost:3000/api/validate \
  -H "Content-Type: application/json" \
  -d '{"config": {"level": 12, "time_limit": 60, "reward": 5000, "difficulty": "easy"}, "model": "gpt-3.5-turbo"}'
```

### Using a local Ollama model

```bash
curl -X POST http://localhost:3000/api/validate \
  -H "Content-Type: application/json" \
  -d '{"config": {"level": 5, "time_limit": 10, "reward": 500, "difficulty": "hard"}, "model": "gemma3:4b"}'
```

### Direct body (no wrapper)

```bash
curl -X POST http://localhost:3000/api/validate \
  -H "Content-Type: application/json" \
  -d '{"level": 1, "time_limit": 120, "reward": 100, "difficulty": "easy"}'
```

### Invalid configuration (missing fields)

```bash
curl -X POST http://localhost:3000/api/validate \
  -H "Content-Type: application/json" \
  -d '{"level": 1, "reward": 100}'
```

## Docker

The Docker setup uses **two compose files** and a **start script** (`start.js`) that reads `ENABLE_LOCAL_MODELS` from `.env`:

- `docker-compose.yml` — base (app only)
- `docker-compose.local-models.yml` — override (adds Ollama + auto-pulls gemma3:4b)

### Option 1: With local models (recommended)

Set `ENABLE_LOCAL_MODELS=true` in `.env`, then:

```bash
npm run docker:up
```

This starts the app + Ollama containers and auto-pulls `gemma3:4b`. The app is at `http://localhost:3000`. Models are persisted in a Docker volume (`ollama_data`).

### Option 2: OpenAI only (no Ollama containers)

Set `ENABLE_LOCAL_MODELS=false` in `.env`, then:

```bash
npm run docker:up
```

Only the app container starts — no Ollama image is downloaded.

### Docker npm scripts

| Script | Description |
|--------|-------------|
| `npm run docker:up` | Start containers |
| `npm run docker:up:build` | Rebuild and start |
| `npm run docker:down` | Stop and remove containers |
| `npm run docker:restart` | Stop then start containers |

Or call `start.js` directly: `node start.js up [--build]`

### Option 3: Standalone Docker (OpenAI only or host Ollama)

```bash
docker build -t config-validator .
docker run -p 3000:3000 -e OPENAI_API_KEY=sk-your-key config-validator
```

To connect to Ollama running on the host:

```bash
docker run -p 3000:3000 \
  -e OPENAI_API_KEY=sk-your-key \
  -e OLLAMA_BASE_URL=http://host.docker.internal:11434 \
  config-validator
```

## Project Structure

```
├── src/
│   ├── server.js                # Express app entry point
│   ├── routes/
│   │   └── validate.js          # POST /api/validate & GET /api/models
│   ├── schema/
│   │   └── configValidator.js   # ajv schema definition & validation
│   └── services/
│       ├── llmService.js        # LLM routing, prompt, response parsing
│       └── ollamaService.js     # Ollama detection & communication
├── tests/
│   ├── configValidator.test.js  # Schema validation tests
│   ├── llmService.test.js       # LLM service unit tests
│   └── ollamaService.test.js    # Ollama service tests
├── public/
│   ├── index.html               # Web UI markup
│   ├── styles.css               # UI styles
│   └── app.js                   # Client-side logic
├── .env.example                 # Environment variable template
├── Dockerfile                   # Docker build configuration
├── docker-compose.yml           # Base compose (app only)
├── docker-compose.local-models.yml  # Override: adds Ollama + model pull
├── start.js                     # Docker start script (cross-platform)
├── package.json
└── README.md
```
