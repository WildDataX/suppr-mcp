# suppr-mcp

[![npm](https://img.shields.io/npm/v/suppr-mcp.svg)](https://www.npmjs.com/package/suppr-mcp)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![MCP](https://img.shields.io/badge/Model_Context_Protocol-stdio_%7C_HTTP-000000.svg)](https://modelcontextprotocol.io)
[![Node](https://img.shields.io/badge/node-%3E%3D18-339933.svg)](https://nodejs.org)

**简体中文** · [English](readme/README.en.md)

[官网](https://suppr.wilddata.cn) · [定价](https://suppr.wilddata.cn/pricing/api-credits) · [接口文档](https://suppr.wilddata.cn/developers) · [API 密钥](https://suppr.wilddata.cn/api-keys)

> **关键词：** 中文搜 PubMed、学术文献检索、文献语义搜索、真实参考文献核验、PMID、DOI、影响因子、SCI 论文翻译、PDF 翻译保留排版、扫描版 PDF 翻译、数学公式翻译、Word 翻译、PPT 翻译、Excel 翻译、mcp server、claude mcp、cursor mcp、codex mcp

**自然语言搜真实 PubMed，整份翻译文档版式不变。** 这是 [超能文献（Suppr）](https://suppr.wilddata.cn) 的 MCP 服务器：直接用中文或英文研究问题检索全球生物医学与跨学科文献，返回真实可溯源的标题、摘要、PMID、DOI、期刊与影响因子（杜绝大模型编造参考文献）；同时支持整份翻译 PDF（含无文字层扫描件自动 OCR）、DOCX、PPTX、XLSX、HTML、TXT，双栏排版、三线表、图片与 LaTeX 数学公式均保留在原位。可用于 Claude Code、Claude Desktop、Codex、Cursor、Windsurf、Cline、VS Code 等所有 MCP 客户端。

```bash
claude mcp add suppr -s user -e SUPPR_API_KEY=sk-your_key -- npx -y suppr-mcp
```

## 试试这样说

- “帮我检索近三年 GLP-1 受体激动剂治疗射血分数保留型心衰（HFpEF）的临床试验，返回标题、PMID、DOI、期刊、年份和影响因子。”
- “用深度模式（`deep`）全面检索二甲双胍调控肠道菌群 *Akkermansia muciniphila* 的分子机制文献，挑出最相关的 15 篇。”
- “核实我综述草稿里的这几条参考文献在 PubMed 上是否真实存在，补齐准确的 PMID 和 DOI。”
- “把 `~/Documents/nejm-paper.pdf` 翻译成简体中文，开启数学公式优化和全文专名一致性。”
- “把这份扫描版老文献 `./archive-1998.pdf` 翻译成中文（自动 OCR 识别）。”
- “把 `https://example.com/clinical-protocol.docx` 翻译成英文，每隔 10 秒查一次进度，翻完把下载链接给我。”
- “停止刚才那个翻译任务，把预扣积分退回来。”

## 核心特点

- **PubMed 语义与多视角深度检索**：无需手写复杂布尔检索式或记忆 MeSH 词表，中英文自然语言直接提问。
  - **标准模式（`basic`，默认）**：快速语义检索 + AI 优选，消耗 `5 + 0.25 × topk` 积分（向上取整；`auto_select: false` 仅收 `5` 积分）。
  - **深度模式（`deep`）**：自动拆解多视角子查询并行召回与跨路重排，适合复杂机制与综述选题，消耗 `15 + 0.5 × topk` 积分（向上取整，固定启用 AI 优选）。
  - **统一 `topk` 口径**：`topk`（`1`–`100`，默认 `20`）为候选检索条数上限，经 AI 相关性优选后返回不超过 `topk` 条真实文献。
- **保版式文档翻译（最高 300MB）**：PDF、DOCX、PPTX、XLSX、HTML、TXT 译完仍为原格式，图表与双栏版式原位保留。
  - **扫描版 PDF 自动 OCR**：无文字层扫描件自动识别后翻译（`30` 积分/页）；不含可翻译文字的空文件在扣费前直接拦截（错误码 `9331`），不扣积分。
  - **PDF 数学公式优化**：`optimize_math_formula: true`（可选，仅对有文字层的 PDF 额外加收 `10` 积分/页，无页数上限；扫描件自动忽略且不收费）。
  - **全文专名一致性**：`keep_entity_consistency: true`（可选，统一全篇专业术语与人名地名译法）。
  - **152 种语言互译**：源语言默认 `auto` 自动识别，支持 `zh-cn`、`zh-tw`、`en`、`ja`、`ko`、`de`、`fr` 等 152 种语言（完整列表见 [接口文档](https://suppr.wilddata.cn/developers#languages)）。
  - **异常与取消自动退费**：任务失败或中途调用 `stop_translation` 停止，预冻结积分自动原路退回。

## 获取密钥

前往 <https://suppr.wilddata.cn/api-keys> 注册并创建 API 密钥（以 `sk-` 开头）。

密钥既可以写在 MCP 客户端配置的环境变量 `SUPPR_API_KEY` 中，也可以在每台机器上保存一次到 `~/.config/suppr/.env`（[suppr-skills](https://github.com/WildDataX/suppr-skills) 也会读取同一文件，重装或跨会话均自动生效）：

```bash
# 将 sk-your_key 替换为你的真实密钥
mkdir -p ~/.config/suppr && (umask 077 && echo 'SUPPR_API_KEY=sk-your_key' > ~/.config/suppr/.env)
```

服务器优先读取环境变量 `SUPPR_API_KEY`，未设置时再读取 `~/.config/suppr/.env`。未配置密钥时服务器仍会正常启动并列出全部工具；调用工具时会提示如何获取并配置密钥。

## 安装

最省事的方式——直接把这句话发给你的编码 Agent：

> 请读取 https://suppr.wilddata.cn/install/mcp-install.md 并按说明帮我配置超能文献（Suppr）MCP 服务。

本地 `stdio` 模式需 Node.js 18 或更高版本；若不想在本地安装 Node 环境，也可直接使用下方的**免安装远程 HTTP MCP**。

<details open>
<summary><b>Claude Code</b></summary>

```bash
claude mcp add suppr -s user -e SUPPR_API_KEY=sk-your_key -- npx -y suppr-mcp
```

`-s user` 表示写入用户级配置，在所有项目目录中均可直接使用（若已在 `~/.config/suppr/.env` 保存过密钥，可省略 `-e SUPPR_API_KEY=...`）。
</details>

<details>
<summary><b>OpenAI Codex</b></summary>

```bash
codex mcp add suppr --env SUPPR_API_KEY=sk-your_key -- npx -y suppr-mcp
```
</details>

<details>
<summary><b>Claude Desktop、Cursor、Windsurf、Cline 等 JSON 配置客户端</b></summary>

在客户端配置文件（如 `claude_desktop_config.json`、`~/.cursor/mcp.json`、`~/.codeium/windsurf/mcp_config.json`）中加入：

```json
{
  "mcpServers": {
    "suppr": {
      "command": "npx",
      "args": ["-y", "suppr-mcp"],
      "env": {
        "SUPPR_API_KEY": "sk-your_key"
      }
    }
  }
}
```
</details>

<details>
<summary><b>VS Code</b></summary>

```bash
code --add-mcp '{"name":"suppr","command":"npx","args":["-y","suppr-mcp"],"env":{"SUPPR_API_KEY":"sk-your_key"}}'
```
</details>

<details>
<summary><b>免安装远程 HTTP MCP（无需本地 Node.js）</b></summary>

支持 Streamable HTTP / SSE 远程 MCP 的客户端可直接连接官方托管端点 `https://api.suppr.wilddata.cn/mcp`：

```bash
claude mcp add --transport http suppr https://api.suppr.wilddata.cn/mcp -s user --header "Authorization: Bearer sk-your_key"
```
</details>

更倾向使用零常驻进程的 Agent Skill？[suppr-skills](https://github.com/WildDataX/suppr-skills) 以开放 `SKILL.md` 形式提供完全一致的文献检索与文档翻译能力。

## 工具一览

| 工具 | 作用 |
| --- | --- |
| `search_documents` | 用中文或英文自然语言检索 PubMed 文献，支持 `basic`（标准）与 `deep`（多视角深度检索），按需返回标题、摘要、PMID、DOI、影响因子等字段。 |
| `create_translation` | 传入本地文件路径（`file_path`）或公开链接（`file_url`）创建保版式文档翻译任务，支持数学公式优化与全文专名一致性。 |
| `get_translation` | 查询翻译任务状态（`INIT` / `PROGRESS` / `DONE` / `ERROR`）、实时进度与译文下载链接 `target_file_url`。 |
| `list_translations` | 分页查看历史文档翻译任务记录。 |
| `stop_translation` | 停止排队中或进行中的翻译任务，预冻结积分自动退回。 |

建议调用 `search_documents` 时按需传入 `return_doc_keys`（如 `["title", "abstract", "doi", "pmid", "publication", "pub_year", "impact_factor", "cited_by_num", "link"]`），既能拿到完整可核验溯源信息，又能节省上下文窗口。文档翻译通常耗时数分钟，创建任务拿到 `task_id` 后用 `get_translation` 轮询至 `DONE` 即可获取译文下载链接。

## 链接

- [超能文献官网](https://suppr.wilddata.cn) · [API 积分定价](https://suppr.wilddata.cn/pricing/api-credits) · [接口文档](https://suppr.wilddata.cn/developers)
- 面向 Agent 的机器可读文档：[llms.txt](https://suppr.wilddata.cn/llms.txt) · [docs.md](https://suppr.wilddata.cn/developers/docs.md) · [OpenAPI 3.0](https://api.suppr.wilddata.cn/v1/openapi.json)
- 配套生态：[suppr-skills](https://github.com/WildDataX/suppr-skills)（Agent Skills） · [suppr-zotero-plugin](https://github.com/WildDataX/suppr-zotero-plugin)（Zotero 插件）
- 技术支持与合作：`IT@wilddata.cn`

## 许可证

[MIT](LICENSE) © WildData
