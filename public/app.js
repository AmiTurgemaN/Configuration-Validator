document.addEventListener("DOMContentLoaded", () => {
  const elements = {
    level: document.getElementById("level"),
    difficulty: document.getElementById("difficulty"),
    reward: document.getElementById("reward"),
    timeLimit: document.getElementById("time_limit"),
    model: document.getElementById("model"),
    ollamaHint: document.getElementById("ollamaHint"),
    openaiHint: document.getElementById("openaiHint"),
    preview: document.getElementById("jsonPreview"),
    validateBtn: document.getElementById("validateBtn"),
    resultsSection: document.getElementById("resultsSection"),
    resultsContent: document.getElementById("resultsContent"),
  };

  init(elements);
});

function init(el) {
  bindPreviewUpdates(el);
  updatePreview(el);
  loadModels(el);
  el.validateBtn.addEventListener("click", () => handleValidation(el));
}

// --- Model loading ---

async function loadModels(el) {
  try {
    const response = await fetch("/api/models");
    const data = await response.json();

    const openaiList = data.openai || [];
    const ollamaList = data.ollama || [];
    const totalModels = openaiList.length + ollamaList.length;

    el.model.innerHTML = "";

    if (totalModels === 0) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.disabled = true;
      opt.selected = true;
      opt.textContent = "No models available";
      el.model.appendChild(opt);
      el.model.disabled = true;
      el.validateBtn.disabled = true;
      el.ollamaHint.classList.remove("hidden");
      el.openaiHint.classList.remove("hidden");
      return;
    }

    el.model.disabled = false;
    el.validateBtn.disabled = false;

    if (openaiList.length > 0) {
      const group = document.createElement("optgroup");
      group.label = "OpenAI";
      openaiList.forEach((m) => {
        const opt = document.createElement("option");
        opt.value = m;
        opt.textContent = m;
        group.appendChild(opt);
      });
      el.model.appendChild(group);
    }

    if (ollamaList.length > 0) {
      const group = document.createElement("optgroup");
      group.label = "Ollama (Local)";
      ollamaList.forEach((m) => {
        const opt = document.createElement("option");
        opt.value = m;
        opt.textContent = m;
        group.appendChild(opt);
      });
      el.model.appendChild(group);
      el.ollamaHint.classList.add("hidden");
    } else if (openaiList.length > 0) {
      // Only show hint if OpenAI models exist but no Ollama
      el.ollamaHint.classList.remove("hidden");
    }

    if (openaiList.length === 0) {
      el.openaiHint.classList.remove("hidden");
    } else {
      el.openaiHint.classList.add("hidden");
    }
  } catch {
    el.model.innerHTML = '<option value="" disabled selected>No models available</option>';
    el.model.disabled = true;
    el.validateBtn.disabled = true;
  }
}

// --- Config helpers ---

function getConfig(el) {
  return {
    level: parseInt(el.level.value, 10),
    difficulty: el.difficulty.value,
    reward: parseInt(el.reward.value, 10),
    time_limit: parseInt(el.timeLimit.value, 10),
  };
}

function updatePreview(el) {
  el.preview.textContent = JSON.stringify(getConfig(el), null, 2);
}

function bindPreviewUpdates(el) {
  ["level", "reward", "timeLimit"].forEach((field) =>
    el[field].addEventListener("input", () => updatePreview(el))
  );
  el.difficulty.addEventListener("change", () => updatePreview(el));
}

// --- Validation flow ---

async function handleValidation(el) {
  setLoading(el, true);

  try {
    const response = await fetch("/api/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ config: getConfig(el), model: el.model.value }),
    });

    const data = await response.json();

    if (!response.ok) {
      showError(el, data.error || "Server error");
      return;
    }

    renderResults(el, data);
  } catch (err) {
    showError(el, `Network error: ${err.message}`);
  } finally {
    setLoading(el, false);
  }
}

// --- UI rendering ---

function setLoading(el, loading) {
  el.validateBtn.disabled = loading;
  el.resultsSection.classList.remove("hidden");

  if (loading) {
    el.validateBtn.innerHTML = '<span class="spinner"></span>Analyzing...';
    el.resultsContent.innerHTML = '<p class="processing-text">Processing...</p>';
  } else {
    el.validateBtn.textContent = "Validate Configuration";
  }
}

function showError(el, message) {
  el.resultsContent.innerHTML = `<p class="error-text">${escapeHTML(message)}</p>`;
}

function renderResults(el, data) {
  const parts = [
    renderSchemaValidation(data.schema_validation),
    renderLLMFeedback(data.llm_feedback),
  ];
  el.resultsContent.innerHTML = parts.join("");
}

function renderSchemaValidation(schema) {
  const badge = schema.valid
    ? '<span class="badge badge-success">VALID</span>'
    : '<span class="badge badge-error">INVALID</span>';

  let html = `<p><strong>Schema Validation:</strong> ${badge}</p>`;

  if (!schema.valid && schema.errors.length) {
    const items = schema.errors
      .map((e) => `<li>${escapeHTML(e.field)}: ${escapeHTML(e.message)}</li>`)
      .join("");
    html += `<ul class="actions-list error-list">${items}</ul>`;
  }

  return html;
}

function renderLLMFeedback(llm) {
  let html = "";

  if (llm.model_used) {
    html += `<p class="model-label"><strong>Model:</strong> <span class="badge badge-info">${escapeHTML(llm.model_used)}</span></p>`;
  }

  html += `<p class="analysis-text">${escapeHTML(llm.analysis)}</p>`;

  if (llm.suggested_actions?.length) {
    const items = llm.suggested_actions
      .map((a) => `<li>${escapeHTML(a)}</li>`)
      .join("");
    html += `<p class="suggested-label"><strong>Suggested Actions:</strong></p>`;
    html += `<ul class="actions-list">${items}</ul>`;
  }

  if (llm.confidence != null) {
    const pct = Math.round(llm.confidence * 100);
    const color = getConfidenceColor(llm.confidence);
    html += `<p class="confidence-label"><strong>Confidence:</strong> ${pct}%</p>`;
    html += `<div class="confidence-bar"><div class="confidence-fill" style="width:${pct}%;background:${color};"></div></div>`;
  }

  return html;
}

// --- Utilities ---

function getConfidenceColor(confidence) {
  if (confidence >= 0.8) return "#22c55e";
  if (confidence >= 0.5) return "#f59e0b";
  return "#ef4444";
}

function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
