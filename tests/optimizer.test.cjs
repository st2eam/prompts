const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname, '..');
function harness(fetch) {
  const context = vm.createContext({ window: {}, document: { querySelector: () => null }, fetch, AbortSignal, setTimeout });
  vm.runInContext(fs.readFileSync(path.join(root, 'docs/optimizer/templates.js'), 'utf8'), context);
  vm.runInContext(fs.readFileSync(path.join(root, 'docs/optimizer/optimizer.js'), 'utf8'), context);
  return context.window;
}
const input = '写一篇 {{主题}} 的文章\n"quotes" \\ $& {{#helpers.toJson}}{{{originalPrompt}}}{{/helpers.toJson}} <script>alert(1)</script>';
test('all six templates preserve evidence, roles and user placeholders', () => {
  const h = harness();
  assert.equal(h.PromptOptimizerTemplates.length, 6);
  for (const template of h.PromptOptimizerTemplates) {
    const messages = h.PromptOptimizer.buildMessages(template, input);
    assert.equal(messages[0].role, 'system');
    assert.equal(messages[1].role, 'user');
    if (typeof template.content === 'string') {
      assert.equal(messages[0].content, template.content);
      assert.equal(messages[1].content, input);
    } else {
      const evidence = messages[1].content.match(/\{\s*"originalPrompt": [\s\S]*?\n\}/)[0];
      assert.equal(JSON.parse(evidence).originalPrompt, input);
      assert.ok(!messages[0].content.includes('{{=<% %>=}}'));
      if (template.id !== 'user-prompt-basic' && template.id !== 'analytical-optimize') assert.ok(messages[0].content.includes('{{...}}'));
    }
  }
});
test('successful request asks for a title and returns it alongside the unchanged result', async () => {
  const content = '  line 1\nline 2  ';
  const h = harness(async (url, options) => {
    assert.equal(url, 'https://api.deepseek.com/chat/completions');
    assert.equal(options.headers.Authorization, 'Bearer test-key');
    const body = JSON.parse(options.body);
    assert.equal(body.model, 'deepseek-flash'); assert.equal(body.stream, false);
    assert.equal(body.thinking.type, 'disabled');
    assert.equal(body.tools, undefined);
    assert.deepEqual(body.title, { enabled: true });
    return { ok: true, json: async () => ({ choices: [{ message: { content, title: '  访谈摘要  ' } }] }) };
  });
  const result = await h.PromptOptimizer.requestOptimization({
    apiKey: 'test-key', model: 'deepseek-flash', messages: [], signal: new AbortController().signal
  });
  assert.equal(result.content, content);
  assert.equal(result.title, '访谈摘要');
  assert.equal(result.searchStatus, null);
});
for (const [code, text] of [[401,'认证'],[403,'认证'],[402,'余额'],[429,'频繁'],[400,'配置'],[404,'配置'],[422,'配置'],[503,'服务'],[418,'请求失败']]) {
  test('HTTP ' + code + ' returns actionable message without provider body', async () => {
    const h = harness(async () => ({ok:false,status:code,json:()=>{throw Error('must not read provider secret');}}));
    await assert.rejects(h.PromptOptimizer.requestOptimization({apiKey:'test-key',messages:[],signal:new AbortController().signal}), new RegExp(text));
  });
}
for (const [name, json, match] of [
  ['empty', {choices:[{message:{content:' '}}]}, /未返回/],
  ['missing', {}, /未返回/],
  ['truncated', {choices:[{finish_reason:'length',message:{content:'partial'}}]}, /截断/]
]) test(name + ' result is rejected', async () => {
  const h = harness(async () => ({ok:true,json:async()=>json}));
  await assert.rejects(h.PromptOptimizer.requestOptimization({signal:new AbortController().signal}),match);
});
test('invalid JSON uses safe error', async () => {
  const h = harness(async () => ({ok:true,json:async()=>{throw Error('test-key');}}));
  await assert.rejects(h.PromptOptimizer.requestOptimization({signal:new AbortController().signal}), /格式异常/);
});
test('network failure hides original error', async () => {
  const h = harness(async () => { throw Error('test-key'); });
  await assert.rejects(h.PromptOptimizer.requestOptimization({signal:new AbortController().signal}), /网络连接或浏览器跨域/);
});
test('abort remains identifiable to UI', async () => {
  const controller = new AbortController(); controller.abort();
  const h = harness(async () => {throw new DOMException('Aborted','AbortError');});
  await assert.rejects(h.PromptOptimizer.requestOptimization({signal:controller.signal}), {name:'AbortError'});
});

const chatEndpoint = 'https://api.deepseek.com/chat/completions';
const searchEndpoint = 'https://api.deepseek.com/v1/tools/search';
const searchToolName = 'search_deepseek_web';
const searchCall = (id, query) => ({
  id, type: 'function', function: { name: searchToolName, arguments: JSON.stringify({ query }) }
});
const completion = message => Response.json({ choices: [{ message }] });
function optimizeUserPrompt(h, signal = new AbortController().signal) {
  const template = h.PromptOptimizerTemplates[0];
  const messages = h.PromptOptimizer.buildMessages(template, '用朱雀投影制作海报，保留 {{主题}}');
  return h.PromptOptimizer.requestOptimization({ apiKey: 'test-key', model: 'deepseek-flash', messages, signal, webSearch: true });
}

test('a prompt that needs no lookup completes with a single model request', async () => {
  const urls = [];
  const h = harness(async (url, options) => {
    urls.push(url);
    const body = JSON.parse(options.body);
    assert.equal(body.tools[0].function.name, searchToolName);
    assert.match(body.messages[0].content, /查清后不影响优化结果，直接优化/);
    assert.match(body.messages[1].content, /保留 {{主题}}/);
    return completion({ content: '保留 {{主题}} 的优化结果' });
  });
  const result = await optimizeUserPrompt(h);
  assert.deepEqual(urls, [chatEndpoint]);
  assert.equal(result.content, '保留 {{主题}} 的优化结果');
  assert.equal(result.searchStatus, null);
  assert.equal(result.title, '');
});

test('searches only the model query and submits sources as tool evidence', async () => {
  const urls = [];
  const call = searchCall('lookup-1', ' 朱雀投影 海报 ');
  const source = { title: '投影规范', url: 'https://example.com/spec', summary: ' 投影术语说明 ', content: 'Full page body' };
  const h = harness(async (url, options) => {
    urls.push(url);
    assert.equal(options.headers.Authorization, 'Bearer test-key');
    const body = JSON.parse(options.body);
    if (url === searchEndpoint) {
      assert.deepEqual(body, { query: '朱雀投影 海报', count: 5 });
      return Response.json({ results: [source, { url: 'javascript:void(0)', summary: 'invalid URL' }] });
    }
    assert.deepEqual(body.title, { enabled: true });
    if (urls.length === 1) return completion({ content: null, tool_calls: [call] });
    assert.equal(body.tool_choice, 'none');
    assert.deepEqual(body.messages.at(-2), { role: 'assistant', content: null, tool_calls: [call] });
    const evidence = body.messages.at(-1);
    assert.equal(evidence.role, 'tool');
    assert.equal(evidence.tool_call_id, call.id);
    assert.deepEqual(JSON.parse(evidence.content), { sources: [{ title: source.title, url: source.url, summary: '投影术语说明' }] });
    return completion({ content: '使用朱雀投影规范制作 {{主题}} 海报。', title: '投影海报优化' });
  });
  const result = await optimizeUserPrompt(h);
  assert.deepEqual(urls, [chatEndpoint, searchEndpoint, chatEndpoint]);
  assert.equal(result.content, '使用朱雀投影规范制作 {{主题}} 海报。');
  assert.equal(result.title, '投影海报优化');
  assert.equal(result.searchStatus, 'available');
});

for (const [name, searchResponse, message] of [
  ['empty results', () => Response.json({ results: [] }), /未找到/],
  ['search unavailable', () => new Response('Provider error', { status: 403 }), /暂不可用/]
]) test(name + ' still allows optimization', async () => {
  const urls = [];
  const h = harness(async (url, options) => {
    urls.push(url);
    if (url === searchEndpoint) return searchResponse();
    if (urls.length === 1) return completion({ tool_calls: [searchCall('lookup', '朱雀投影')] });
    const evidence = JSON.parse(options.body).messages.at(-1);
    assert.match(JSON.parse(evidence.content).error, message);
    return completion({ content: '保留原术语的优化稿' });
  });
  const result = await optimizeUserPrompt(h);
  assert.deepEqual(urls, [chatEndpoint, searchEndpoint, chatEndpoint]);
  assert.equal(result.content, '保留原术语的优化稿');
  assert.equal(result.searchStatus, 'unavailable');
});

test('search rejects invalid and credential-bearing queries without sending them', async () => {
  const urls = [];
  const toolCalls = [searchCall('too-long', '色'.repeat(129)), searchCall('credential', 'test-key 账户')];
  const h = harness(async (url, options) => {
    urls.push(url);
    if (urls.length === 1) return completion({ tool_calls: toolCalls });
    const toolMessages = JSON.parse(options.body).messages.slice(-2);
    assert.deepEqual(toolMessages.map(message => message.tool_call_id), ['too-long', 'credential']);
    assert.ok(toolMessages.every(message => JSON.parse(message.content).error));
    return completion({ content: '优化稿' });
  });
  const result = await optimizeUserPrompt(h);
  assert.deepEqual(urls, [chatEndpoint, chatEndpoint]);
  assert.equal(result.searchStatus, 'unavailable');
});

test('a transient search failure is retried once', async () => {
  const urls = [];
  const h = harness(async (url, options) => {
    urls.push(url);
    if (urls.length === 1) return completion({ title: '投影海报优化', tool_calls: [searchCall('lookup', '朱雀投影')] });
    if (url === searchEndpoint) return new Response('', { status: 429 });
    assert.equal(JSON.parse(options.body).title, undefined);
    return completion({ content: '优化稿' });
  });
  const result = await optimizeUserPrompt(h);
  assert.deepEqual(urls, [chatEndpoint, searchEndpoint, searchEndpoint, chatEndpoint]);
  assert.equal(result.title, '投影海报优化');
  assert.equal(result.searchStatus, 'unavailable');
});

test('canceling search aborts the request without a second model call', async () => {
  const controller = new AbortController();
  const urls = [];
  const h = harness(async (url, options) => {
    urls.push(url);
    if (url === searchEndpoint) {
      controller.abort();
      options.signal.throwIfAborted();
    }
    return completion({ tool_calls: [searchCall('lookup', '朱雀投影')] });
  });
  await assert.rejects(optimizeUserPrompt(h, controller.signal), { name: 'AbortError' });
  assert.deepEqual(urls, [chatEndpoint, searchEndpoint]);
});
