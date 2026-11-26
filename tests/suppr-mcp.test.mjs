import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  SupprClient,
  SERVER_VERSION,
  createSupprMcpServer,
} from '../dist/index.js';

function jsonResponse(body, status = 200, statusText = 'OK') {
  return new Response(JSON.stringify(body), {
    status,
    statusText,
    headers: { 'content-type': 'application/json' },
  });
}

test('SupprClient sends JSON with keep_entity_consistency and file_name for file_url', async () => {
  const calls = [];
  const client = new SupprClient('test-key', {
    baseURL: 'https://api.suppr.wilddata.cn/',
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return jsonResponse({
        code: 0,
        msg: '',
        data: {
          task_id: 'task-1',
          status: 'INIT',
          consumed_point: 120,
          source_lang: 'en',
          target_lang: 'zh-cn',
          optimize_math_formula: true,
          keep_entity_consistency: true,
        },
      });
    },
  });

  const res = await client.createTranslation({
    file_url: 'https://example.org/paper.pdf',
    file_name: 'paper.pdf',
    from_lang: 'en',
    to_lang: 'zh-cn',
    optimize_math_formula: true,
    keep_entity_consistency: true,
  });

  assert.equal(res.task_id, 'task-1');
  assert.equal(res.keep_entity_consistency, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.suppr.wilddata.cn/v1/translations');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer test-key');
  assert.deepEqual(JSON.parse(calls[0].init.body), {
    file_url: 'https://example.org/paper.pdf',
    file_name: 'paper.pdf',
    from_lang: 'en',
    to_lang: 'zh-cn',
    optimize_math_formula: true,
    keep_entity_consistency: true,
  });
});

test('SupprClient sends multipart FormData for local file_path with boolean flags', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'suppr-mcp-test-'));
  const filePath = join(dir, 'sample.txt');
  writeFileSync(filePath, 'hello research world');

  try {
    let capturedForm;
    const client = new SupprClient('test-key', {
      fetchImpl: async (_url, init) => {
        capturedForm = init.body;
        return jsonResponse({
          code: 0,
          msg: '',
          data: {
            task_id: 'task-2',
            status: 'INIT',
            consumed_point: 5,
            source_lang: 'auto',
            target_lang: 'sr-latn',
            optimize_math_formula: false,
            keep_entity_consistency: true,
          },
        });
      },
    });

    await client.createTranslation({
      file_path: filePath,
      file_name: 'custom.txt',
      to_lang: 'sr-latn',
      optimize_math_formula: false,
      keep_entity_consistency: true,
    });

    assert.equal(capturedForm.get('file_name'), 'custom.txt');
    assert.equal(capturedForm.get('to_lang'), 'sr-latn');
    assert.equal(capturedForm.get('optimize_math_formula'), 'false');
    assert.equal(capturedForm.get('keep_entity_consistency'), 'true');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('SupprClient rejects missing or mutually exclusive file inputs and supports stopTranslation', async () => {
  const calls = [];
  const client = new SupprClient('test-key', {
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return jsonResponse({
        code: 0,
        msg: '',
        data: {
          task_id: 'task/1',
          status: 'STOPPING',
          refunded_points: 60,
        },
      });
    },
  });

  await assert.rejects(() => client.createTranslation({ to_lang: 'en' }), /Either file_path or file_url/);
  await assert.rejects(
    () =>
      client.createTranslation({
        file_path: '/tmp/a.pdf',
        file_url: 'https://example.org/a.pdf',
        to_lang: 'en',
      }),
    /not both/
  );

  const stopRes = await client.stopTranslation('task/1', '用户取消');
  assert.equal(stopRes.status, 'STOPPING');
  assert.equal(
    calls[0].url,
    'https://api.suppr.wilddata.cn/v1/translations/task%2F1/stop?reason=%E7%94%A8%E6%88%B7%E5%8F%96%E6%B6%88'
  );
  assert.equal(calls[0].init.method, 'POST');
});

test('SupprClient surfaces business code on non-zero response and registers 5 MCP tools', async () => {
  const client = new SupprClient('test-key', {
    fetchImpl: async () =>
      jsonResponse({
        code: 9331,
        msg: '文件中没有可翻译文字',
        data: null,
      }),
  });

  await assert.rejects(
    () =>
      client.createTranslation({
        file_url: 'https://example.org/empty.pdf',
        to_lang: 'zh-cn',
      }),
    /9331/
  );

  const server = createSupprMcpServer(client);
  assert.ok(server);
  assert.equal(SERVER_VERSION, '1.3.0');
  const registeredTools = Object.keys(server._registeredTools ?? {});
  assert.deepEqual(registeredTools.sort(), [
    'create_translation',
    'get_translation',
    'list_translations',
    'search_documents',
    'stop_translation',
  ]);
});

test('SupprClient forwards search_mode deep and rejects invalid search_mode', async () => {
  const calls = [];
  const client = new SupprClient('test-key', {
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return jsonResponse({
        code: 0,
        msg: '',
        data: {
          search_items: [],
          consumed_points: 20,
        },
      });
    },
  });

  const res = await client.searchDocuments({
    query: '  GLP-1 心衰  ',
    topk: 15,
    search_mode: 'deep',
  });
  assert.equal(res.consumed_points, 20);
  assert.equal(calls.length, 1);
  assert.deepEqual(JSON.parse(calls[0].init.body), {
    query: 'GLP-1 心衰',
    topk: 15,
    search_mode: 'deep',
  });

  await assert.rejects(
    () => client.searchDocuments({ query: 'test', search_mode: 'ultra' }),
    /search_mode/
  );
});
