# Test Report Analyzer

A lightweight browser-based tool that reads a CSV test report and uses the Claude AI API to generate a structured analysis — no build step, no dependencies.

![Screenshot placeholder](screenshot.png)

## What it does

Upload any CSV test report and get an instant AI analysis covering:

- **Overall pass/fail summary** — total tests, pass rate, failure count
- **Top failure patterns** — the most common failure categories found in the data
- **Likely root causes** — probable causes mapped to each failure pattern
- **Recommendations** — concrete, actionable steps to improve test reliability

## Project structure

```
test-report-analyzer/
├── index.html      # App shell and layout
├── style.css       # Dark theme styles
├── script.js       # CSV parsing, Claude API call, result rendering
├── config.js       # API key (gitignored — create this yourself)
├── .gitignore
└── README.md
```

## Setup

1. **Get an Anthropic API key** at [console.anthropic.com](https://console.anthropic.com).

2. **Create `config.js`** in the project folder:

   ```js
   const CLAUDE_API_KEY = 'sk-ant-...';
   ```

   This file is gitignored and will never be committed.

3. **Open `index.html`** directly in your browser — no server required.

## Usage

1. Click the upload area (or drag-and-drop) to select a `.csv` test report.
2. Click **Analyze Report**.
3. Wait a few seconds while Claude processes the file.
4. Read the structured analysis rendered in four clearly labelled sections.

## CSV format

The tool accepts any CSV with test result data. Typical columns include:

| test_name | status | duration_ms | error_message |
|-----------|--------|-------------|---------------|
| LoginTest | FAILED | 1204 | Timeout after 1000ms |
| SignupTest | PASSED | 342 | |

Column names don't need to match exactly — Claude infers meaning from the data.

## Notes

- The first 12,000 characters of the CSV are sent to the API (large files are truncated).
- The API call is made directly from the browser using `fetch`. Make sure your network allows outbound requests to `api.anthropic.com`.
- Model used: `claude-sonnet-4-20250514`
