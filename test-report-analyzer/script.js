// ── DOM refs ──────────────────────────────────────────────────────────────────
const apiKeyInput     = document.getElementById('apiKeyInput');
const toggleKeyBtn    = document.getElementById('toggleKeyBtn');
const csvInput        = document.getElementById('csvInput');
const uploadLabel     = document.querySelector('.upload-label');
const fileInfo        = document.getElementById('fileInfo');
const analyzeBtn      = document.getElementById('analyzeBtn');
const uploadSection   = document.getElementById('uploadSection');
const loadingSection  = document.getElementById('loadingSection');
const resultsSection  = document.getElementById('resultsSection');
const errorSection    = document.getElementById('errorSection');
const errorText       = document.getElementById('errorText');
const resetBtn        = document.getElementById('resetBtn');
const errorResetBtn   = document.getElementById('errorResetBtn');

let csvContent = '';

// ── API key toggle ────────────────────────────────────────────────────────────
toggleKeyBtn.addEventListener('click', () => {
  const isPassword = apiKeyInput.type === 'password';
  apiKeyInput.type = isPassword ? 'text' : 'password';
  toggleKeyBtn.textContent = isPassword ? '🙈' : '👁';
});

// ── File handling ─────────────────────────────────────────────────────────────
csvInput.addEventListener('change', () => {
  const file = csvInput.files[0];
  if (file) loadFile(file);
});

uploadLabel.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadLabel.classList.add('drag-over');
});

uploadLabel.addEventListener('dragleave', () => uploadLabel.classList.remove('drag-over'));

uploadLabel.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadLabel.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file && file.name.endsWith('.csv')) {
    loadFile(file);
  } else {
    showError('Please drop a valid .csv file.');
  }
});

function loadFile(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    csvContent = e.target.result;
    fileInfo.textContent = `✓ ${file.name}  (${formatBytes(file.size)})`;
    analyzeBtn.disabled = false;
  };
  reader.readAsText(file);
}

function formatBytes(bytes) {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
}

// ── Analysis ──────────────────────────────────────────────────────────────────
analyzeBtn.addEventListener('click', runAnalysis);
resetBtn.addEventListener('click', resetUI);
errorResetBtn.addEventListener('click', resetUI);

async function runAnalysis() {
  if (!csvContent) return;

  const apiKey = apiKeyInput.value.trim();
  if (!apiKey) {
    showError('Please enter your Anthropic API key before analyzing.');
    return;
  }

  show(loadingSection);
  hide(uploadSection);

  const prompt = buildPrompt(csvContent);

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 2048,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err?.error?.message || `HTTP ${response.status}`);
    }

    const data = await response.json();
    const text = data.content?.[0]?.text ?? '';
    renderResults(text);
  } catch (err) {
    showError(`Analysis failed: ${err.message}`);
  }
}

// ── Prompt builder ────────────────────────────────────────────────────────────
function buildPrompt(csv) {
  const preview = csv.length > 12000 ? csv.slice(0, 12000) + '\n[...truncated for length...]' : csv;
  return `You are a senior QA engineer analyzing a CSV test report. Analyze the data below and return a structured report with exactly four sections, each under its own heading.

CSV TEST REPORT:
\`\`\`
${preview}
\`\`\`

Return your response in this exact format — use plain text, no markdown symbols like **, *, #, or bullet dashes:

SUMMARY
Write 2-4 sentences covering total tests run, how many passed, how many failed, and the overall pass rate. Be specific with numbers.

TOP FAILURE PATTERNS
List the most common failure patterns you see in the data. Number each pattern (1. 2. 3. etc). For each, describe what it is and how often it appears.

LIKELY ROOT CAUSES
For each pattern above, identify the most probable root cause. Number them to match the patterns. Be specific — relate causes to what you see in the data.

RECOMMENDATIONS
List 3-5 concrete, actionable recommendations to fix the identified issues and improve test reliability. Number each one.`;
}

// ── Render results ────────────────────────────────────────────────────────────
function renderResults(text) {
  const sections = parseResponse(text);

  setContent('summaryContent', sections.summary);
  setContent('failuresContent', sections.failures);
  setContent('rootCausesContent', sections.rootCauses);
  setContent('recommendationsContent', sections.recommendations);

  hide(loadingSection);
  show(resultsSection);
}

function parseResponse(text) {
  const headings = {
    summary:         /^SUMMARY\s*$/im,
    failures:        /^TOP FAILURE PATTERNS\s*$/im,
    rootCauses:      /^LIKELY ROOT CAUSES\s*$/im,
    recommendations: /^RECOMMENDATIONS\s*$/im,
  };

  const keys   = Object.keys(headings);
  const indices = {};

  keys.forEach((key) => {
    const match = headings[key].exec(text);
    indices[key] = match ? match.index + match[0].length : -1;
  });

  function extract(key) {
    const start = indices[key];
    if (start === -1) return '(section not found)';
    // find the next section start after this one
    const nexts = keys
      .map((k) => indices[k])
      .filter((i) => i > start)
      .sort((a, b) => a - b);
    const end = nexts.length ? nexts[0] - 30 : text.length;
    return text.slice(start, end).trim();
  }

  return {
    summary:         extract('summary'),
    failures:        extract('failures'),
    rootCauses:      extract('rootCauses'),
    recommendations: extract('recommendations'),
  };
}

function setContent(id, text) {
  document.getElementById(id).textContent = text;
}

// ── UI helpers ────────────────────────────────────────────────────────────────
function show(el) { el.hidden = false; }
function hide(el) { el.hidden = true; }

function showError(msg) {
  hide(loadingSection);
  hide(uploadSection);
  hide(resultsSection);
  errorText.textContent = msg;
  show(errorSection);
}

function resetUI() {
  csvContent = '';
  csvInput.value = '';
  fileInfo.textContent = '';
  analyzeBtn.disabled = true;
  hide(loadingSection);
  hide(resultsSection);
  hide(errorSection);
  show(uploadSection);
}
