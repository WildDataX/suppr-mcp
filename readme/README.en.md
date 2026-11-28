# suppr-mcp

[![npm](https://img.shields.io/npm/v/suppr-mcp.svg)](https://www.npmjs.com/package/suppr-mcp)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](../LICENSE)
[![MCP](https://img.shields.io/badge/Model_Context_Protocol-stdio_%7C_HTTP-000000.svg)](https://modelcontextprotocol.io)
[![Node](https://img.shields.io/badge/node-%3E%3D18-339933.svg)](https://nodejs.org)

[简体中文](../README.md) · **English**

[Website](https://suppr.wilddata.cn) · [Pricing](https://suppr.wilddata.cn/pricing/api-credits) · [Developer docs](https://suppr.wilddata.cn/developers) · [API keys](https://suppr.wilddata.cn/api-keys)

> **Keywords:** pubmed search, biomedical literature search, semantic paper search, real citations, pmid, doi, impact factor, document translation, translate pdf keep layout, scanned pdf ocr translation, scientific formula translation, mcp server, model context protocol, claude mcp, cursor mcp, codex mcp

**Search real PubMed papers in plain language; translate whole documents without breaking the layout.** An MCP server for [Suppr (超能文献)](https://suppr.wilddata.cn): ask research questions in English or Chinese to retrieve verifiable PubMed metadata (PMID, DOI, abstract, journal, impact factor, citation count — zero hallucinated references), and translate whole files (PDF including scanned PDFs via automatic OCR, DOCX, PPTX, XLSX, HTML, TXT up to 300MB) with two-column layouts, tables, images, and LaTeX math formulas preserved in place. Works in Claude Code, Claude Desktop, Codex, Cursor, Windsurf, Cline, VS Code, and any other MCP client.

```bash
claude mcp add suppr -s user -e SUPPR_API_KEY=sk-your_key -- npx -y suppr-mcp
```

## Try asking

- "Find clinical trials from the last 3 years on GLP-1 receptor agonists in HFpEF, with titles, PMIDs, DOIs, journals, years, and impact factors."
- "Use `deep` search mode to gather the 15 most relevant papers on how metformin modulates *Akkermansia muciniphila* in the gut microbiome."
- "Verify whether every reference in my draft manuscript actually exists on PubMed and fill in missing PMIDs and DOIs."
- "Translate `~/Documents/nejm-paper.pdf` into Simplified Chinese (`zh-cn`) with math formula optimization and full-document terminology consistency enabled."
- "Translate this scanned archival PDF `./archive-1998.pdf` into English."
- "Check the progress of translation task `02a6c6d1-...` and give me the download link when it finishes."
- "Stop that running translation task and refund the reserved credits."

## Features

- **Literature search (`basic` & `deep`)** — Ask in plain Chinese or English, no Boolean syntax or MeSH memorization required.
  - **`basic` (default)**: Fast semantic retrieval + AI relevance filtering (`5 + 0.25 × topk` credits, rounded up; `5` credits flat when `auto_select: false`).
  - **`deep`**: Multi-perspective query decomposition and cross-route reranking for complex mechanisms and literature reviews (`15 + 0.5 × topk` credits, rounded up; AI filtering always enabled).
  - **Unified `topk` (`1`–`100`, default `20`)**: Candidate recall budget; returns up to `topk` high-relevance papers after AI filtering.
- **Layout-preserving document translation (up to 300MB)** — PDF, DOCX, PPTX, XLSX, HTML, and TXT come back in their original format.
  - **Scanned PDFs**: Automatically OCR-recognized and translated (`30` credits/page); files with no translatable text are rejected before charging (`code: 9331`).
  - **PDF math formulas**: `optimize_math_formula: true` (`+10` credits/page on text-layer PDFs, no page limit; ignored free of charge on scanned PDFs).
  - **Terminology consistency**: `keep_entity_consistency: true` unifies domain terms and proper nouns across the entire document.
  - **152 languages**: Auto-detect source language (`from_lang: "auto"`) and translate into 152 languages (`zh-cn`, `zh-tw`, `en`, `ja`, `ko`, `de`, `fr`, etc.).
  - **Automatic refund**: Failed or stopped (`stop_translation`) jobs automatically refund reserved credits.

## Get a key

Sign up and create an API key (`sk-...`) at <https://suppr.wilddata.cn/api-keys>.

Save it once per machine in `~/.config/suppr/.env` (also shared with [suppr-skills](https://github.com/WildDataX/suppr-skills)):

```bash
mkdir -p ~/.config/suppr && (umask 077 && echo 'SUPPR_API_KEY=sk-your_key' > ~/.config/suppr/.env)
```

`SUPPR_API_KEY` in the environment is checked first; `~/.config/suppr/.env` is read when the environment variable is unset. Without a key the server still starts cleanly and lists its tools.

## Install

<details open>
<summary><b>Claude Code</b></summary>

```bash
claude mcp add suppr -s user -e SUPPR_API_KEY=sk-your_key -- npx -y suppr-mcp
```
</details>

<details>
<summary><b>OpenAI Codex</b></summary>

```bash
codex mcp add suppr --env SUPPR_API_KEY=sk-your_key -- npx -y suppr-mcp
```
</details>

<details>
<summary><b>Claude Desktop, Cursor, Windsurf, Cline, and JSON-configured clients</b></summary>

```json
{
  "mcpServers": {
    "suppr": {
      "command": "npx",
      "args": ["-y", "suppr-mcp"],
      "env": { "SUPPR_API_KEY": "sk-your_key" }
    }
  }
}
```
</details>

<details>
<summary><b>Remote HTTP MCP (no local Node.js required)</b></summary>

```bash
claude mcp add --transport http suppr https://api.suppr.wilddata.cn/mcp -s user --header "Authorization: Bearer sk-your_key"
```
</details>

## Tools

| Tool | What it does |
| --- | --- |
| `search_documents` | Search PubMed and academic literature in natural language (`basic` or `deep` mode) and return verifiable metadata (PMID, DOI, abstract, journal, impact factor, citations). |
| `create_translation` | Start a layout-preserving document translation job from a local `file_path` or public `file_url`. |
| `get_translation` | Check job status (`INIT` / `PROGRESS` / `DONE` / `ERROR`), progress, and `target_file_url`. |
| `list_translations` | List historical translation jobs with pagination. |
| `stop_translation` | Stop a queued or running translation job and automatically refund reserved credits. |

## Links

- [Suppr](https://suppr.wilddata.cn) · [API Pricing](https://suppr.wilddata.cn/pricing/api-credits) · [Developer docs](https://suppr.wilddata.cn/developers)
- Machine-readable docs: [llms.txt](https://suppr.wilddata.cn/llms.txt) · [docs.md](https://suppr.wilddata.cn/developers/docs.md) · [OpenAPI 3.0](https://api.suppr.wilddata.cn/v1/openapi.json)
- [suppr-skills](https://github.com/WildDataX/suppr-skills) — the same capabilities packaged as Agent Skills

## License

[MIT](../LICENSE) © WildData
