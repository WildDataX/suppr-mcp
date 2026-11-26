# Suppr MCP Server | 提供文档翻译及中文搜 PubMed 的 MCP 服务 | 超能文献

> **[超能文献（Suppr）](https://suppr.wilddata.cn)** 是由 [数野科技（WildData）](https://www.wilddata.cn) 推出的 AI 驱动学术文献检索与科研辅助平台。`suppr-mcp` 将超能文献的**保版式文档翻译**与**中英文语义搜 PubMed** 能力直接接入你的 AI 编程与科研助手。

- **AI 文档翻译**：支持 PDF（含无文字层扫描版 PDF 自动 OCR 翻译）、Word（`.docx`）、Excel（`.xlsx`）、PowerPoint（`.pptx`）、TXT、HTML 等格式（单文件最高 **300MB**），支持源语言自动识别、多语种互译、有文字层 PDF 数学公式优化，以及全文专名译法统一（`keep_entity_consistency`）。
- **PubMed 学术文献检索**：无需手写布尔表达式或记忆 MeSH 词表，直接输入中文或英文自然语言问题，返回标题、摘要、DOI、PMID、影响因子、被引次数、作者机构等结构化元数据。
- **标准 MCP 协议**：开箱支持 Claude Code、Claude Desktop、Cursor、Windsurf、Codex、Cherry Studio 等任意 [Model Context Protocol](https://modelcontextprotocol.io) 客户端。

[![npm version](https://img.shields.io/npm/v/suppr-mcp)](https://www.npmjs.com/package/suppr-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

---

## 快速接入

### 1. 获取 API Key

前往 [超能文献 API 密钥管理页](https://suppr.wilddata.cn/api-keys) 注册并创建 API Key。

### 2. 在主流 Agent 客户端中配置

#### Claude Code（命令行一键添加）

```bash
claude mcp add suppr -e SUPPR_API_KEY=your_api_key_here -- npx -y suppr-mcp
```

#### Claude Desktop / Cursor / Windsurf / Cherry Studio

在客户端的 `mcpServers` 配置文件中添加：

```json
{
  "mcpServers": {
    "suppr": {
      "command": "npx",
      "args": ["-y", "suppr-mcp"],
      "env": {
        "SUPPR_API_KEY": "your_api_key_here"
      }
    }
  }
}
```

如果希望全局安装以省去首次拉取时间：

```bash
npm install -g suppr-mcp
```

然后将 `"command"` 改为 `"suppr-mcp"`（去掉 `"args"`）即可。

---

## 可用工具一览（共 5 个）

### 1. `create_translation` — 创建文档翻译任务

支持上传本地文件（`file_path`）或传入公开文档链接（`file_url`）。

**参数：**
- `file_path`（与 `file_url` 二选一）：本地待翻译文件路径
- `file_url`（与 `file_url` / `file_path` 二选一）：公开可访问的文档 URL
- `file_name`（可选）：自定义源文件名（如 `paper.pdf`）
- `to_lang`（必填）：目标语言代码（如 `zh-cn`、`en`、`ja`、`ko`）
- `from_lang`（可选）：源语言代码，默认 `auto`（自动检测）
- `optimize_math_formula`（可选）：优化数学公式（仅对有文字层的 PDF 生效，默认 `false`；无页数限制；扫描版 PDF 自动忽略且不额外收费）
- `keep_entity_consistency`（可选）：尽量统一全文专有名词与术语译法（默认 `false`）

**扫描件与空文件说明：**
- 无文字层的扫描版 PDF 会自动先识别文字再翻译（每页 30 积分；开启 `keep_entity_consistency` 另加每页 10 积分）。
- 不含可翻译文字的文件会在扣费前被拒绝（业务码 `9331`，返回具体原因），不会消耗积分。
- API 单文件大小上限为 **300MB**（免费用户网页端为 5MB，详见官网定价页）。

**示例：**
```json
{
  "file_url": "https://example.com/paper.pdf",
  "file_name": "paper.pdf",
  "from_lang": "en",
  "to_lang": "zh-cn",
  "optimize_math_formula": true,
  "keep_entity_consistency": true
}
```

**返回：**
```json
{
  "task_id": "02a6c6d1-3f70-4a5a-80bc-971d53a37bb1",
  "status": "INIT",
  "consumed_point": 453,
  "source_lang": "en",
  "target_lang": "zh-cn",
  "optimize_math_formula": true,
  "keep_entity_consistency": true
}
```

### 2. `get_translation` — 查询翻译进度与下载链接

**参数：**
- `task_id`（必填）：翻译任务 ID

**任务状态说明：**
- `INIT`：已创建，等待处理
- `PROGRESS`：翻译进行中（`progress` 为 `0`–`1` 进度）
- `DONE`：翻译完成，可从 `target_file_url` 下载译文
- `STOPPING` / `STOPPED`：正在停止或已停止（预扣积分自动退回）
- `ERROR`：任务异常失败（查看 `error_msg`，预扣积分自动退回）

### 3. `list_translations` — 分页查看历史翻译任务

**参数：**
- `offset`（可选）：分页偏移量，默认 `0`
- `limit`（可选）：每页数量（`1`–`100`），默认 `20`

### 4. `stop_translation` — 停止翻译任务并退还积分

**参数：**
- `task_id`（必填）：要停止的翻译任务 ID
- `reason`（可选）：停止原因说明

**返回：**
```json
{
  "task_id": "02a6c6d1-3f70-4a5a-80bc-971d53a37bb1",
  "status": "STOPPING",
  "refunded_points": 453,
  "message": "Stop signal sent. Points will be refunded when the task is stopped."
}
```

### 5. `search_documents` — 学术文献 AI 语义检索

**参数：**
- `query`（必填）：中文或英文自然语言查询（如 `"近三年 GLP-1 受体激动剂心血管获益临床试验"`）
- `topk`（可选）：最大返回数量（`1`–`100`，默认 `20`）
- `return_doc_keys`（可选）：按需指定返回字段数组（如 `["title", "abstract", "doi", "pmid", "publication", "pub_year", "impact_factor", "cited_by_num", "authors", "link"]`）
- `auto_select`（可选）：是否由 AI 自动优选高相关文献，默认 `true`
- `search_mode`（可选）：检索模式，支持 `"basic"`（默认，标准语义检索）或 `"deep"`（多轮深度检索，适合复杂临床机制与跨学科综述问题）

---

## 支持的语言代码

MCP 客户端对语言代码按字符串原样透传，不设本地白名单限制。默认覆盖 12 种高频语种，服务端扩展语言目录开启后支持最高 **152 种文档语言**（详见 [超能文献开发者与 API 文档中心](https://suppr.wilddata.cn/developers#languages)）。

- `auto` 仅可用于 `from_lang`（源语言自动检测），`to_lang` 必须明确指定且不能与源语言相同。
- 区分书写体系的语言请保留完整后缀，不可截断：如塞尔维亚语 `sr-latn` / `sr-cyrl`、土库曼语 `tk-latn` / `tk-cyrl`。
- 兼容历史 `zh` 代码，新接入建议显式使用 `zh-cn`（简体中文）或 `zh-tw`（繁体中文）。

常用语言代码速查：
- `zh-cn`：简体中文 | `zh-tw`：繁体中文 | `en`：英语 | `ja`：日语 | `ko`：韩语
- `fr`：法语 | `de`：德语 | `es`：西班牙语 | `ru`：俄语 | `pt`：葡萄牙语 | `it`：意大利语 | `pl`：波兰语 | `ar`：阿拉伯语

---

## 超能文献（Suppr）生态入口

| 产品与工具 | 链接 |
| --- | --- |
| 超能文献官网 | [suppr.wilddata.cn](https://suppr.wilddata.cn) |
| AI 文档翻译 | [suppr.wilddata.cn/translate](https://suppr.wilddata.cn/translate) |
| 深度研究（Deep Research） | [suppr.wilddata.cn/deep-research](https://suppr.wilddata.cn/deep-research) |
| 开发者与 API 文档 | [suppr.wilddata.cn/developers](https://suppr.wilddata.cn/developers) |
| Zotero 插件 | [WildDataX/suppr-zotero-plugin](https://github.com/WildDataX/suppr-zotero-plugin) |
| Agent Skills 插件 | [WildDataX/suppr-skills](https://github.com/WildDataX/suppr-skills) |
| 开源科研效率模板库 | [WildDataX/awesome-suppr-research-templates](https://github.com/WildDataX/awesome-suppr-research-templates) |

技术支持与合作联系：`IT@wilddata.cn`
