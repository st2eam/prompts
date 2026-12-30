const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

let chromium;
try { ({ chromium } = require('playwright')); }
catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND' || !error.message.startsWith("Cannot find module 'playwright'")) throw error;
}

const options = { skip: chromium ? false : 'Optional: install Playwright and Chromium to run browser tests.', timeout: 45_000 };
const origin = 'https://prompt-field.test';
const root = path.resolve(__dirname, '../docs');
const original = ' \n# Original SKILL.md\n\nUnmodified source.\n\n';
const historyPrefix = 'prompt-field.optimizer.history.v1:';
const storedHistory = page => page.evaluate(prefix => Object.keys(localStorage)
  .filter(key => key.startsWith(prefix))
  .map(key => JSON.parse(localStorage.getItem(key))), historyPrefix);
const storedConfig = page => page.evaluate(prefix => Object.keys(localStorage)
  .filter(key => !key.startsWith(prefix)), historyPrefix);

test('quick prompts include the clear language prompt', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(html, /<p class="quick-prompt-text" id="quick-clear-language">优化语言描述，使其简洁、清晰、无歧义，并尽量达到 ASD-STE100（简化技术英语）标准约80%的效果<\/p>/);
  assert.match(html, /aria-describedby="quick-clear-language"/);
});

async function setup(t, {
  width = 1440, height = 900, touch = false, blockRead = false,
  reducedMotion = 'reduce', colorScheme = 'light', isMobile = false, source = original
} = {}) {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, reducedMotion, colorScheme, isMobile });
  const pageErrors = [];
  const missingAssets = [];
  const assets = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin || !url.pathname.startsWith('/prompts/')) return route.abort();
    const file = path.resolve(root, url.pathname.slice('/prompts/'.length) || 'index.html');
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) {
      missingAssets.push(url.pathname);
      return route.fulfill({ status: 404 });
    }
    assets.push(path.basename(file));
    return route.fulfill({ path: file });
  });
  await page.addInitScript(({ source, blockRead }) => {
    const state = window.uiMock = { copies: [], denied: false, sourceCalls: [], storageWrites: 0, blockStorage: false, auth: [], mode: 'success', result: 'First result' };
    if (blockRead) Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage denied'); } });
    for (const [method, flag] of [['setItem', 'blockStorage'], ['removeItem', 'blockRemove']]) {
      const original = Storage.prototype[method];
      Storage.prototype[method] = function (...args) {
        if (method === 'setItem') state.storageWrites += 1;
        if (state[flag]) throw new Error('Storage denied');
        return original.apply(this, args);
      };
    }
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => {
      if (state.denied) throw new Error('Clipboard denied');
      state.copies.push(text);
    } } });
    window.fetch = async (url, request) => {
      if (url.startsWith('https://raw.githubusercontent.com/')) {
        state.sourceCalls.push(url);
        if (state.failSource) return new Response('', { status: 503 });
        if (state.holdSource) await new Promise(resolve => { state.finishSource = resolve; });
        return new Response(source);
      }
      if (url === 'https://api.deepseek.com/v1/tools/search') {
        state.searchRequests.push(JSON.parse(request.body));
        if (state.holdSearch) await new Promise(resolve => { state.finishSearch = resolve; });
        return Response.json({ results: [{ title: '投影规范', url: 'https://example.com/spec', summary: '术语说明' }] });
      }
      if (url === 'https://api.deepseek.com/chat/completions') {
        state.auth.push(request.headers.Authorization);
        const body = JSON.parse(request.body);
        if (!body.stream) throw new Error('Expected streaming request');
        const send = (controller, delta, finish_reason = null) => {
          const chunk = JSON.stringify({ choices: [{ index: 0, delta, finish_reason }] });
          controller.enqueue(new TextEncoder().encode(`data: ${chunk}\n\n`));
        };
        const finish = controller => {
          controller.enqueue(new TextEncoder().encode('data: [DONE]\n\n'));
          controller.close();
        };
        if (state.searchRequests && body.tools && body.tool_choice !== 'none') {
          return new Response(new ReadableStream({ start(controller) {
            if (state.searchPreamble) send(controller, { content: state.searchPreamble });
            send(controller, { tool_calls: [{
              index: 0, id: 'lookup', type: 'function', function: { name: 'search_deepseek_web', arguments: '{"query":"朱雀投影 海报"}' }
            }] }, 'tool_calls');
            finish(controller);
          } }));
        }
        if (state.mode === 'pending') await new Promise((resolve, reject) => {
          state.finishOptimization = resolve;
          request.signal.addEventListener('abort', () => reject(request.signal.reason), { once: true });
        });
        if (state.mode === 'failure') return new Response('', { status: 503 });
        return new Response(new ReadableStream({ start(controller) {
          if (state.mode === 'live') {
            state.sendDelta = content => send(controller, { content });
            state.failStream = () => controller.error(new Error('mock disconnect'));
            state.finishOptimization = () => {
              send(controller, { title: state.title }, 'stop');
              finish(controller);
            };
            request.signal.addEventListener('abort', () => controller.error(request.signal.reason), { once: true });
            return;
          }
          send(controller, { content: state.result });
          send(controller, { title: state.title }, 'stop');
          finish(controller);
        } }));
      }
      throw new Error('Unexpected URL: ' + url);
    };
  }, { source, blockRead });
  await page.goto(origin + '/prompts/');
  t.after(() => {
    assert.deepEqual(pageErrors, []);
    assert.deepEqual(missingAssets, []);
  });
  return { page, assets };
}

async function waitText(page, selector, text) {
  await page.waitForFunction(({ selector, text }) => document.querySelector(selector)?.textContent.includes(text), { selector, text });
}

async function snapshots(page, name) {
  const dest = process.env.UI_SCREENSHOTS;
  if (dest) await page.screenshot({ path: path.join(dest, name + '.png') });
}

const focused = page => page.evaluate(() => document.activeElement.id);
const card = (page, skill, action) => page.locator(`[data-id="${skill}"][data-action="${action}"]`);

test('quick prompts copy complete text and allow manual copying when access is denied', options, async t => {
  const { page } = await setup(t, { touch: true });
  const expected = [
    '避免不必要的辅助标签与说明。让布局本身发挥解形作用。',
    '用你自己的话重述你认为我的目标是什么，以及我试图解决的问题是什么',
    '优化语言描述，使其简洁、清晰、无歧义，并尽量达到 ASD-STE100（简化技术英语）标准约80%的效果'
  ];
  const section = page.getByRole('region', { name: '快捷提示词' });
  const buttons = section.getByRole('button');
  for (const width of [1440, 701, 641, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.getByRole('link', { name: '快捷提示词' }).click();
    const header = await page.locator('.topbar').boundingBox();
    assert.ok((await section.boundingBox()).y >= header.y + header.height, `covered at ${width}px`);
    assert.ok(await buttons.evaluateAll(items => items.every(item => item.offsetHeight >= 44)));
    if (width === 1440 || width === 390) await snapshots(page, width === 1440 ? 'desktop' : 'mobile');
  }
  await buttons.first().tap();
  assert.equal(await buttons.first().textContent(), '已复制');
  await buttons.nth(1).press('Enter');
  await buttons.nth(2).press('Enter');
  assert.deepEqual(await page.evaluate(() => uiMock.copies), expected);
  assert.deepEqual(await page.evaluate(() => uiMock.sourceCalls), []);

  await page.evaluate(() => { uiMock.denied = true; });
  await buttons.first().tap();
  await waitText(page, '#quick-prompts .feedback', '手动复制');
  assert.equal(await page.evaluate(() => getSelection().toString()), expected[0]);
  await page.evaluate(() => { uiMock.denied = false; });
  await buttons.first().tap();
  assert.equal(await section.locator('.is-error').count(), 0);
  assert.deepEqual(await page.evaluate(() => uiMock.copies), [...expected, expected[0]]);
});

test('GitHub Skill prompts copy the full task and repository even with previews closed', options, async t => {
  const { page } = await setup(t, { touch: true });
  assert.deepEqual(await page.locator('.topnav a').allTextContents(), ['快捷提示词', 'GitHub Skill', '技能目录']);
  const section = page.getByRole('region', { name: '常用 GitHub Skill' });
  const rows = section.getByRole('listitem');
  const repositories = [
    'larashero3-dotcom/lieflat-charts', 'op7418/Humanizer-zh',
    'microsoft/markitdown', 'tt-a1i/archify', 'excalidraw/excalidraw-mcp',
    'pbakaus/impeccable', 'GoogleChrome/modern-web-guidance'
  ];
  assert.equal(await rows.count(), repositories.length);
  assert.equal(await rows.locator('.github-project svg use[href="#github-mark"]').count(), repositories.length);
  for (const width of [1440, 821, 701, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.getByRole('link', { name: 'GitHub Skill' }).click();
    const header = await page.locator('.topbar').boundingBox();
    assert.ok(header.height <= 64, `navigation wraps at ${width}px`);
    assert.ok((await section.boundingBox()).y >= header.y + header.height, `covered at ${width}px`);
    if (width === 1440 || width === 390) await snapshots(page, 'github-' + width);
  }
  const expected = [];
  for (const [i, repository] of repositories.entries()) {
    const row = rows.nth(i);
    const url = 'https://github.com/' + repository;
    assert.equal(await row.getByRole('link').getAttribute('href'), url);
    const prompt = row.locator('.quick-prompt-text');
    assert.equal(await prompt.isVisible(), false);
    const text = await prompt.textContent();
    assert.ok(text.includes(url) && text.includes('\n'));
    expected.push(text);
    const button = row.getByRole('button');
    const width = (await button.boundingBox()).width;
    assert.equal(await button.textContent(), '复制提示词');
    await button.tap();
    assert.equal(await button.textContent(), '已复制');
    assert.equal((await button.boundingBox()).width, width);
  }
  assert.deepEqual(await page.evaluate(() => uiMock.copies), expected);
  assert.deepEqual(await page.evaluate(() => uiMock.sourceCalls), []);
  const archifyIndex = repositories.indexOf('tt-a1i/archify');
  const archify = rows.nth(archifyIndex);
  const summary = archify.locator('summary');
  await page.emulateMedia({ colorScheme: 'dark' });
  await summary.press('Enter');
  assert.equal(await archify.locator('.quick-prompt-text').innerText(), expected[archifyIndex]);
  await summary.evaluate(el => el.scrollIntoView());
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await snapshots(page, 'github-preview');
  await summary.press('Enter');
  await page.evaluate(() => { uiMock.denied = true; });
  await archify.getByRole('button').press('Enter');
  await waitText(page, '#github-skills .is-error', '手动复制');
  assert.equal(await page.evaluate(() => getSelection().toString()), expected[archifyIndex]);
  assert.equal(await archify.getByRole('button').textContent(), '复制提示词');
});

test('catalog layout, search, active filters and empty-state recovery', options, async t => {
  const { page } = await setup(t, { width: 390, height: 844, touch: true });
  await waitText(page, '#collection-count', '17 条技能');
  assert.equal(await page.evaluate(() => {
    const el = document.querySelector('#collection');
    return document.querySelector('main').firstElementChild.id === 'optimizer' && el.contains(document.querySelector('#skill-search')) && el.contains(document.querySelector('#prompt-grid'));
  }), true);
  const skillOrder = await page.locator('#prompt-grid [data-action="copy"]').evaluateAll(buttons => buttons.map(button => button.dataset.id));
  assert.deepEqual(skillOrder, [
    'photo', 'distill', 'gathered', 'print-diptych-poster', 'photo-isometric-diptych-poster',
    'photo-impressionist-impasto-diptych', 'photo-editorial-paper-diptych', 'photo-watercolor-diptych-poster',
    'xxd-panel-066', 'black-white-crayon-infographics', 'photo-minimal-geometric-diptych', 'photo-symbol-diptych-poster',
    'photo-stamp-diptych-poster', 'photo-cinematic-subtitles', 'photo-handwritten-titles', 'new-project', 'wechat-mini-program'
  ]);
  for (const [width, columns] of [[320, 1], [390, 1], [640, 1], [641, 2], [900, 2], [901, 2], [1099, 2], [1100, 3], [1440, 3]]) {
    await page.setViewportSize({ width, height: 844 });
    assert.equal(await page.locator('#prompt-grid').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length), columns);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `overflow at ${width}`);
    assert.equal(await page.locator('.topnav a[href="#collection"]').isVisible(), true);
    if (process.env.UI_SCREENSHOTS && (width === 390 || width === 1440)) {
      await page.locator('.topnav a[href="#collection"]').click();
      await page.locator('.prompt-card img').first().evaluate(img => img.decode());
      await snapshots(page, 'catalog-' + width);
    }
  }
  await page.setViewportSize({ width: 320, height: 480 });
  await page.locator('html').evaluate(el => { el.style.fontSize = '200%'; });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'overflow with 200% text sizing');
  await page.locator('html').evaluate(el => { el.style.fontSize = ''; });
  await page.setViewportSize({ width: 390, height: 844 });
  const search = page.getByRole('searchbox', { name: '搜索技能' });
  await search.fill('工程技能');
  await waitText(page, '#collection-count', '2 条技能');
  await page.getByRole('button', { name: '图像生成' }).tap();
  assert.equal(await page.getByRole('button', { name: '图像生成' }).getAttribute('aria-pressed'), 'true');
  await waitText(page, '#collection-count', '0 条技能');
  await page.getByRole('button', { name: '重置搜索' }).tap();
  await waitText(page, '#collection-count', '17 条技能');
  assert.equal(await focused(page), 'skill-search');
  assert.equal(await search.inputValue(), '');
  assert.equal(await page.getByRole('button', { name: '全部', exact: true }).getAttribute('aria-pressed'), 'true');
  await search.fill('水彩');
  assert.equal(await page.locator('#search-clear').evaluate(el => el.getBoundingClientRect().width), 44);
  for (const [query, id, author, license, imageExtension = 'jpg'] of [
    ['照片等距', 'photo-isometric-diptych-poster', 'Stefan Hillebrand（Rapidfire）', '3.0'],
    ['水彩', 'photo-watercolor-diptych-poster'],
    ['照片抽象标识', 'photo-symbol-diptych-poster'],
    ['干印图章', 'photo-stamp-diptych-poster', null, null, 'webp'],
    ['双语字幕', 'photo-cinematic-subtitles'],
    ['手写题字', 'photo-handwritten-titles'],
    ['AI 原生前端项目', 'new-project'],
    ['微信小程序与 H5', 'wechat-mini-program']
  ]) {
    await search.fill(query);
    const cover = page.locator('#prompt-grid img');
    await cover.scrollIntoViewIfNeeded();
    const imagePath = './images/' + id + '.' + imageExtension;
    assert.equal(await cover.getAttribute('src'), imagePath);
    await cover.evaluate(image => image.decode());
    await card(page, id, 'view').click();
    await page.getByText('查看示例', { exact: true }).click();
    await page.waitForFunction(() => document.querySelector('#dialog-image').naturalWidth > 0);
    assert.equal(await page.locator('#dialog-image').getAttribute('src'), imagePath);
    const credit = page.locator('#dialog-image-credit');
    if (author) {
      assert.equal(await credit.isVisible(), true);
      assert.equal(await page.locator('#dialog-image-original').textContent(), author);
      assert.equal(await page.locator('#dialog-image-license').getAttribute('href'), 'https://creativecommons.org/licenses/by-sa/' + license + '/');
    } else {
      assert.equal(await credit.isHidden(), true);
    }
    await page.keyboard.press('Escape');
  }
});

async function verifyPhotoSkill(t, id, query, snapshotName) {
  const file = `.agents/skills/${id}/SKILL.md`;
  const source = fs.readFileSync(path.resolve(root, '..', file), 'utf8');
  const { page } = await setup(t, { source });
  await page.locator('.topnav a[href="#collection"]').click();
  await page.getByRole('button', { name: '图像生成' }).click();
  await page.getByRole('searchbox', { name: '搜索技能' }).fill(query);
  await waitText(page, '#collection-count', '1 条技能');
  await page.locator('#prompt-grid img').evaluate(img => img.decode());
  await snapshots(page, snapshotName + '-card');
  await card(page, id, 'copy').click();
  await waitText(page, '#prompt-grid .feedback', '已复制');
  assert.deepEqual(await page.evaluate(() => uiMock.sourceCalls), ['https://raw.githubusercontent.com/st2eam/prompts/main/' + file]);
  assert.deepEqual(await page.evaluate(() => uiMock.copies), [source]);
  await card(page, id, 'view').click();
  await page.locator('#dialog-prompt').waitFor({ state: 'visible' });
  assert.equal(await page.locator('#dialog-source').getAttribute('href'), 'https://github.com/st2eam/prompts/blob/main/' + file);
  assert.equal(await page.locator('#dialog-prompt').inputValue(), source);
  await page.locator('#dialog-example summary').click();
  await page.waitForFunction(() => document.querySelector('#dialog-image').naturalWidth > 0);
  await page.locator('#dialog-image').scrollIntoViewIfNeeded();
  await snapshots(page, snapshotName + '-preview');
  return source;
}

test('cinematic photo card displays and copies the repository skill with its bilingual subtitle', options, async t => {
  const source = await verifyPhotoSkill(t, 'photo-cinematic-subtitles', '电影感', 'cinematic');
  assert.ok(source.includes('你好，世界。\nHello, World\n'));
});

test('handwritten title card copies the complete skill and its sample reference resolves', options, async t => {
  const id = 'photo-handwritten-titles';
  const source = await verifyPhotoSkill(t, id, '书法', 'handwritten');
  const reference = 'references/observations.md';
  assert.ok(source.includes('](' + reference + ')'));
  assert.ok(fs.statSync(path.resolve(root, '../.agents/skills', id, reference)).size > 0);
});

test('original source, exact clipboard text, lazy example, failure and focus recovery', options, async t => {
  const { page, assets } = await setup(t, { width: 390, height: 844 });
  const search = page.locator('#skill-search');
  await page.evaluate(() => { uiMock.holdSource = true; });
  await card(page, 'photo', 'copy').click();
  await waitText(page, '#prompt-grid .feedback', '读取原文');
  await page.evaluate(() => { uiMock.holdSource = false; uiMock.finishSource(); });
  await waitText(page, '#prompt-grid .feedback', '已复制');
  assert.deepEqual(await page.evaluate(() => uiMock.copies), [original]);
  await page.evaluate(() => { uiMock.denied = true; });
  await card(page, 'photo', 'copy').click();
  const recovery = card(page, 'photo', 'manual');
  await recovery.click();
  await page.waitForFunction(() => document.activeElement.id === 'dialog-prompt');
  assert.equal(await page.locator('#dialog-prompt').evaluate(el => el.selectionEnd - el.selectionStart), original.length);
  assert.equal(await page.locator('#dialog-source').getAttribute('href'), 'https://github.com/ZzzLc0405/photo-abstract-editorial/blob/main/SKILL.md');
  assert.equal(await page.evaluate(() => uiMock.sourceCalls.length), 1);
  assert.equal(await page.locator('#dialog-close').evaluate(el => el.getBoundingClientRect().height), 44);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.activeElement.matches('.card-recovery'));
  await page.evaluate(() => { uiMock.failSource = true; });
  await card(page, 'distill', 'view').click();
  await waitText(page, '#dialog-status', '原文读取失败');
  assert.equal(await page.locator('#dialog-prompt').inputValue(), '');
  await page.evaluate(() => { uiMock.failSource = false; });
  await page.locator('#dialog-retry').press('Enter');
  await page.waitForFunction(() => document.activeElement.id === 'dialog-copy');
  await page.locator('#dialog-copy').click();
  await page.locator('#dialog-manual').click();
  assert.equal(await focused(page), 'dialog-prompt');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.activeElement.dataset.id === 'distill');
  await page.evaluate(() => { uiMock.holdSource = true; });
  await card(page, 'gathered', 'view').click();
  await waitText(page, '#dialog-status', '读取原文');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('#detail-dialog').open);
  await card(page, 'photo', 'view').click();
  await page.evaluate(() => { uiMock.holdSource = false; uiMock.finishSource(); });
  assert.equal(await page.locator('#dialog-title').textContent(), '摄影记忆面板');
  await page.keyboard.press('Escape');
  await search.fill('黑白蜡笔');
  await page.locator('img[src$="-thumb.webp"]').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector('img[src$="-thumb.webp"]').naturalWidth > 0);
  await card(page, 'black-white-crayon-infographics', 'view').click();
  await page.waitForFunction(() => !document.querySelector('#dialog-copy').disabled);
  await snapshots(page, 'detail-390');
  assert.equal(assets.includes('black-white-crayon-infographics.png'), false);
  await page.getByText('查看示例', { exact: true }).click();
  await page.waitForFunction(() => document.querySelector('#dialog-image').naturalWidth > 0);
  assert.equal(assets.includes('black-white-crayon-infographics.png'), true);
});

test('optimizer groups its controls and supports keyboard template selection', options, async t => {
  const { page } = await setup(t);
  const template = page.getByRole('combobox', { name: /优化模板/ });
  const settings = page.getByRole('button', { name: 'DeepSeek 配置' });
  const count = page.locator('#optimizer-input-count');
  assert.equal(await count.isVisible(), false);
  assert.equal(await page.locator('#optimizer-clear').isDisabled(), true);
  assert.equal(await page.evaluate(() => {
    const input = document.querySelector('#optimizer-input').getBoundingClientRect();
    const output = document.querySelector('#optimizer-output').getBoundingClientRect();
    return input.y === output.y && input.height === output.height;
  }), true);
  await snapshots(page, 'optimizer-default-desktop');
  await page.getByRole('radio', { name: '用户提示词' }).press('ArrowRight');
  assert.equal(await page.getByRole('radio', { name: '系统提示词' }).getAttribute('aria-checked'), 'true');
  await template.press('ArrowDown');
  assert.equal(await template.getAttribute('aria-expanded'), 'true');
  await template.press('End');
  const lastOption = page.getByRole('option').last();
  const lastTitle = await lastOption.locator('.ds-select-option-title').textContent();
  assert.equal(await template.getAttribute('aria-activedescendant'), await lastOption.getAttribute('id'));
  await template.press('Enter');
  assert.match(await template.textContent(), new RegExp(lastTitle));
  assert.equal(await template.getAttribute('aria-expanded'), 'false');
  assert.equal(await focused(page), 'optimizer-template-trigger');
  await page.locator('#optimizer-input').fill('测试');
  assert.equal(await count.textContent(), '2 字');
  assert.equal(await page.locator('#optimizer-clear').isEnabled(), true);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await snapshots(page, 'optimizer-default-mobile');
  for (const width of [320, 390, 641]) {
    await page.setViewportSize({ width, height: 620 });
    await page.locator('html').evaluate(el => { el.style.fontSize = '200%'; });
    await settings.click();
    assert.equal(await settings.getAttribute('aria-expanded'), 'true');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `expanded settings overflow at ${width}`);
    await settings.click();
    await template.press('ArrowDown');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `template menu overflow at ${width}`);
    await template.press('Escape');
  }
});

test('the wider optimizer template menu stays inside the viewport in both modes', options, async t => {
  const { page } = await setup(t);
  const template = page.getByRole('combobox', { name: /优化模板/ });
  const menu = page.getByRole('listbox');
  const checkMenu = () => menu.evaluate(el => {
    const pageRoot = document.documentElement;
    const optimizer = document.getElementById('optimizer');
    const viewport = optimizer.open ? optimizer : pageRoot;
    const menuBox = el.getBoundingClientRect();
    return {
      wide: menuBox.width >= Math.min(352, viewport.clientWidth - 32) - 1,
      fits: menuBox.left >= 15 && menuBox.right <= viewport.clientWidth - 15,
      noHorizontalScroll: pageRoot.scrollWidth <= pageRoot.clientWidth && viewport.scrollWidth <= viewport.clientWidth
    };
  });

  for (const fullScreen of [false, true]) {
    if (fullScreen) await page.getByRole('button', { name: '全屏显示 Prompt 优化器' }).click();
    await template.press('ArrowDown');
    await menu.waitFor();
    for (const [width, height] of [[1920, 1080], [1440, 900], [1366, 768], [1280, 800], [768, 800], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(() => {
        const menu = document.getElementById('optimizer-template-listbox');
        const optimizer = document.getElementById('optimizer');
        return parseFloat(menu.style.getPropertyValue('--template-menu-max-width')) ===
          (optimizer.open ? optimizer : document.documentElement).clientWidth - 32;
      });
      assert.deepEqual(await checkMenu(), { wide: true, fits: true, noHorizontalScroll: true },
        `${fullScreen ? 'fullscreen' : 'inline'} at ${width}×${height}`);
    }
    await template.press('Escape');
  }
});

test('theme and overlay motion respect system settings and keep dismissal interactive', options, async t => {
  const { page } = await setup(t, { reducedMotion: 'no-preference', colorScheme: 'dark' });
  const bodyColor = () => page.locator('body').evaluate(el => getComputedStyle(el).backgroundColor);
  assert.equal(await bodyColor(), 'rgb(36, 43, 40)');
  await snapshots(page, 'optimizer-dark-desktop');
  await page.emulateMedia({ colorScheme: 'light' });
  assert.equal(await bodyColor(), 'rgb(245, 240, 235)');

  const template = page.getByRole('combobox', { name: /优化模板/ });
  const menu = page.locator('#optimizer-template-listbox');
  await template.click();
  assert.equal(await template.getAttribute('aria-expanded'), 'true');
  assert.equal(await menu.evaluate(el => getComputedStyle(el).borderRadius), '16px');
  assert.equal(await menu.evaluate(el => getComputedStyle(el).transitionDuration), '0.2s');
  await template.click();
  assert.equal(await template.getAttribute('aria-expanded'), 'false');
  assert.equal(await menu.evaluate(el => el.inert && el.hidden && getComputedStyle(el).pointerEvents === 'none'), true);
  await template.press('ArrowDown');
  assert.equal(await menu.evaluate(el => !el.inert && getComputedStyle(el).transitionDuration === '0s'), true);
  await template.press('Escape');

  const detail = page.locator('#detail-dialog');
  const view = card(page, 'photo', 'view');
  await view.click();
  assert.equal(await detail.evaluate(el => el.open && getComputedStyle(el).transitionDuration === '0.43s'), true);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.activeElement.dataset.action === 'view');
  assert.equal(await detail.evaluate(el => !el.open && getComputedStyle(el).pointerEvents === 'none'), true);
  await view.click();
  assert.equal(await detail.evaluate(el => el.open), true);
  await page.keyboard.press('Escape');

  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await view.click();
  assert.equal(await detail.evaluate(el => getComputedStyle(el).clipPath), 'none');
  assert.equal(await detail.evaluate(el => getComputedStyle(el).transitionDuration), '0s');
  await snapshots(page, 'detail-dark-mobile');
});

for (const { name, width, height, touch } of [
  { name: 'desktop', width: 1440, height: 900, touch: false },
  { name: 'mobile', width: 390, height: 844, touch: true }
]) {
  test(`optimizer fullscreen keeps all controls and results in one view on ${name}`, options, async t => {
    const { page } = await setup(t, { width, height, touch, isMobile: touch, reducedMotion: 'no-preference' });
    const input = page.getByRole('textbox', { name: '原始提示词' });
    const dialog = page.locator('#optimizer');
    const toolbar = dialog.locator('#optimizer-toolbar');
    const waitForExit = () => page.waitForFunction(() => !document.getElementById('optimizer').open);
    const expand = page.getByRole('button', { name: '全屏显示 Prompt 优化器', exact: true });
    const collapse = page.getByRole('button', { name: '退出 Prompt 优化器全屏', exact: true });
    const activate = button => touch ? button.tap() : button.click();
    const columnsAreAligned = () => dialog.evaluate(el => {
      const input = el.querySelector('#optimizer-input').getBoundingClientRect();
      const output = el.querySelector('#optimizer-output').getBoundingClientRect();
      return Math.abs(input.width - output.width) <= 1 && input.height === output.height && input.top === output.top;
    });
    const actionsAreAligned = () => dialog.evaluate(el => {
      const [input, result] = el.querySelectorAll('.optimizer-editor-footer');
      const start = input.querySelector('#optimizer-submit').getBoundingClientRect();
      const copy = result.querySelector('#optimizer-copy').getBoundingClientRect();
      return input.getBoundingClientRect().top === result.getBoundingClientRect().top && start.top === copy.top;
    });
    const checkFixedSize = async () => {
      assert.equal(await input.evaluate(el => getComputedStyle(el).resize), 'none');
      await input.scrollIntoViewIfNeeded();
      const box = await input.boundingBox();
      if (!touch) {
        await page.mouse.move(box.x + box.width - 3, box.y + box.height - 3);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width - 33, box.y + box.height - 63, { steps: 3 });
        await page.mouse.up();
        assert.deepEqual(await input.boundingBox(), box);
      }
      return box.height;
    };

    await input.fill('原始提示词\n第二行');
    assert.equal(await page.getByRole('dialog', { name: 'Prompt 优化器' }).count(), 0);
    assert.ok(await expand.evaluate(el => {
      const result = el.closest('#optimizer-result-card');
      const box = el.getBoundingClientRect();
      const card = result.getBoundingClientRect();
      return el.closest('.optimizer-editor-head') === result.firstElementChild &&
        box.top - card.top <= 4 && card.right - box.right <= 12;
    }));
    const inlineHeight = await checkFixedSize();
    await input.evaluate(el => el.setSelectionRange(0, 5));
    const originalField = await input.elementHandle();
    await dialog.evaluate(el => {
      el.fadeDurations = [];
      el.addEventListener('transitionend', event => {
        if (event.target === el && event.propertyName === 'opacity') el.fadeDurations.push(event.elapsedTime);
      });
    });

    if (!touch) {
      await expand.hover();
      await page.waitForFunction(() => {
        const el = document.getElementById('optimizer-fullscreen-toggle');
        return getComputedStyle(el).backgroundColor === getComputedStyle(document.querySelector('.optimizer-editors')).backgroundColor;
      });
      await page.mouse.down();
      await page.waitForFunction(() => getComputedStyle(document.activeElement).transform === 'matrix(0.92, 0, 0, 0.92, 0, 0)');
      await page.mouse.up();
    } else await activate(expand);

    assert.equal(await dialog.evaluate(el => el.matches(':modal')), true);
    assert.equal(await page.getByRole('dialog', { name: 'Prompt 优化器' }).count(), 1);
    assert.deepEqual(await dialog.boundingBox(), { x: 0, y: 0, width, height });
    assert.equal(await dialog.evaluate(el => el.scrollTop === 0 && el.contains(document.activeElement)), true);
    assert.equal(await focused(page), 'optimizer-fullscreen-toggle');
    assert.equal(await toolbar.getByRole('button', { name: '退出 Prompt 优化器全屏' }).count(), 1);
    assert.equal(await toolbar.getByRole('combobox').count(), 1);
    await page.waitForFunction(() => document.getElementById('optimizer').fadeDurations.includes(0.28));
    await snapshots(page, `fullscreen-optimizer-${name}`);
    await input.focus();
    assert.equal(await originalField.evaluate(el => el === document.activeElement && el.selectionStart === 0 && el.selectionEnd === 5), true);
    await page.keyboard.insertText('全屏编辑');
    assert.equal(await input.inputValue(), '全屏编辑\n第二行');
    assert.equal(await collapse.isVisible(), true);
    const fullscreenHeight = await checkFixedSize();
    if (!touch) {
      assert.ok(fullscreenHeight > inlineHeight);
      assert.equal(await columnsAreAligned(), true);
      assert.equal(await dialog.evaluate(el => {
        const input = el.querySelector('#optimizer-input').getBoundingClientRect();
        const history = el.querySelector('#optimizer-history').getBoundingClientRect();
        return history.right < input.left;
      }), true);
    }

    if (touch) {
      await page.setViewportSize({ width: height, height: width });
      await page.waitForFunction(({ width, height }) => {
        const box = document.getElementById('optimizer').getBoundingClientRect();
        return box.width === width && box.height === height;
      }, { width: height, height: width });
      assert.equal(await columnsAreAligned(), true);
      await page.setViewportSize({ width, height });
      const attribution = dialog.locator('.optimizer-attribution');
      await attribution.scrollIntoViewIfNeeded();
      assert.ok((await attribution.boundingBox()).y >= 0);
      assert.equal(await dialog.evaluate(el => el.scrollWidth === el.clientWidth && el.scrollTop > 0), true);
      assert.equal((await toolbar.boundingBox()).y, 0);
    }

    if (touch) await activate(collapse);
    else await page.keyboard.press('Escape');
    await waitForExit();
    assert.deepEqual(await dialog.evaluate(el => el.fadeDurations), [0.28, 0.22]);
    assert.equal(await expand.evaluate(el => el === document.activeElement), true);
    assert.equal(await input.inputValue(), '全屏编辑\n第二行');
    assert.equal((await input.boundingBox()).height, inlineHeight);

    await input.press('ControlOrMeta+z');
    assert.equal(await input.inputValue(), '原始提示词\n第二行');
    await input.press('ControlOrMeta+Shift+z');
    assert.equal(await input.inputValue(), '全屏编辑\n第二行');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await activate(expand);
    assert.equal(await dialog.evaluate(el => getComputedStyle(el).transitionDuration), '0s');
    const optimized = '将输入材料整理成两段摘要。第一段概括核心观点，第二段列出可执行的行动项。\n\n只使用材料中明确提供的事实。';
    await page.evaluate(result => { uiMock.result = result; }, optimized);
    await activate(dialog.getByRole('button', { name: 'DeepSeek 配置' }));
    await dialog.getByLabel('API Key', { exact: true }).fill('mock-key');
    await activate(dialog.getByRole('radio', { name: '系统提示词' }));
    const template = dialog.getByRole('combobox', { name: /优化模板/ });
    await activate(template);
    assert.equal(await dialog.getByRole('listbox').isVisible(), true);
    await template.press('Escape');
    assert.equal(await dialog.evaluate(el => el.open), true);
    await activate(dialog.getByRole('button', { name: '开始优化' }));
    await waitText(page, '#optimizer-status', '优化完成');
    assert.equal(await dialog.locator('#optimizer-output-content').textContent(), optimized);
    await activate(dialog.getByRole('button', { name: '复制结果' }));
    assert.deepEqual(await page.evaluate(() => uiMock.copies), [optimized]);
    assert.equal(await dialog.getByRole('button', { name: /^载入记录/ }).count(), 1);
    await activate(toolbar.getByRole('button', { name: 'DeepSeek 配置' }));
    if (touch) await dialog.locator('#optimizer-copy').scrollIntoViewIfNeeded();
    else assert.equal(await actionsAreAligned(), true);
    await snapshots(page, `fullscreen-optimizer-result-${name}`);
    if (touch) {
      await page.setViewportSize({ width: height, height: width });
      assert.equal(await columnsAreAligned(), true);
      assert.equal(await actionsAreAligned(), true);
      await dialog.locator('#optimizer-copy').scrollIntoViewIfNeeded();
      await snapshots(page, 'fullscreen-optimizer-result-landscape');
      await page.setViewportSize({ width, height });
    }
    if (touch) await page.keyboard.press('Escape');
    else await activate(collapse);
    await waitForExit();
    assert.equal(await originalField.evaluate(el => el === document.getElementById('optimizer-input')), true);
    assert.equal(await dialog.locator('#optimizer-output-content').textContent(), optimized);
  });
}

test('optimizer only saves credentials explicitly and preserves output through unsuccessful requests', options, async t => {
  const { page } = await setup(t);
  const id = name => page.locator('#optimizer-' + name);
  const status = text => waitText(page, '#optimizer-status', text);
  await id('submit').press('Enter');
  await status('请输入需要优化');
  assert.equal(await focused(page), 'optimizer-input');
  await id('input').fill('A prompt to improve');
  await id('submit').press('Enter');
  await status('API Key');
  assert.equal(await focused(page), 'optimizer-key');
  await id('key').fill('mock-key');
  await id('submit').press('Enter');
  await status('优化完成');
  assert.deepEqual(await page.evaluate(() => ({ writes: uiMock.storageWrites, auth: uiMock.auth })), { writes: 1, auth: ['Bearer mock-key'] });
  const firstHistory = await storedHistory(page);
  assert.equal(firstHistory.length, 1);
  assert.deepEqual(await storedConfig(page), []);
  await id('input').fill('');
  await id('submit').press('Enter');
  await status('请输入需要优化');
  assert.equal(await id('output-content').textContent(), 'First result');
  await id('input').fill('Try again');
  await page.evaluate(() => { uiMock.mode = 'pending'; });
  await id('submit').press('Enter');
  await status('正在优化');
  assert.equal(await focused(page), 'optimizer-cancel');
  assert.equal(await id('output-content').textContent(), 'First result');
  await id('copy').click();
  await waitText(page, '#optimizer-copy-status', '已复制');
  assert.deepEqual(await page.evaluate(() => uiMock.copies), ['First result']);
  await id('cancel').press('Enter');
  await status('请求已取消');
  assert.equal(await focused(page), 'optimizer-submit');
  await page.clock.install();
  await id('submit').press('Enter');
  await status('正在优化');
  await page.clock.fastForward(120_000);
  await status('超过 120 秒');
  await page.evaluate(() => { uiMock.mode = 'failure'; });
  await id('submit').press('Enter');
  await status('暂时不可用');
  assert.equal(await id('output-content').textContent(), 'First result');
  assert.deepEqual(await storedHistory(page), firstHistory);
  await page.evaluate(() => { uiMock.mode = 'success'; uiMock.result = 'New result'; uiMock.blockStorage = true; });
  await page.getByRole('button', { name: '保存配置' }).click();
  await waitText(page, '#optimizer-config-status', '不允许保存');
  await id('submit').press('Enter');
  await status('优化完成，但未能保存历史记录');
  assert.equal(await id('output-content').textContent(), 'New result');
  assert.deepEqual(await storedHistory(page), firstHistory);
  await page.evaluate(() => { uiMock.blockStorage = false; });
  await page.getByRole('button', { name: '保存配置' }).click();
  await waitText(page, '#optimizer-config-status', '已保存');
  await page.reload();
  await page.getByText('DeepSeek 配置', { exact: true }).click();
  assert.equal(await id('key').inputValue(), 'mock-key');
  await id('config-clear').click();
  assert.deepEqual(await storedConfig(page), []);
  assert.deepEqual(await storedHistory(page), firstHistory);
  await page.getByRole('link', { name: '技能目录' }).click();
  await page.getByRole('link', { name: 'Prompt Field 返回顶部' }).click();
  assert.equal(await page.evaluate(() => document.querySelector('#optimizer-title').getBoundingClientRect().top >= document.querySelector('.topbar').getBoundingClientRect().bottom), true);
  await snapshots(page, 'optimizer-1440');
});

test('streamed text is visible before completion, keeps the reading position, and saves the exact final result', options, async t => {
  const { page } = await setup(t, { width: 390, height: 844, touch: true });
  const id = name => page.locator('#optimizer-' + name);
  const output = id('output');
  const content = id('output-content');
  const phase = text => waitText(page, '#optimizer-output-state', text);
  const first = '  第一段 😀\n\n<em>原样保留</em>\n' + '可滚动的文本\n'.repeat(30);
  const next = '第二段\n'.repeat(40);
  const last = '  最后一段\n\n';
  const send = text => page.evaluate(value => uiMock.sendDelta(value), text);
  const atBottom = () => output.evaluate(el => el.scrollHeight - el.scrollTop - el.clientHeight <= 4);

  await id('settings-toggle').click();
  await id('key').fill('mock-key');
  await id('settings-toggle').click();
  await id('input').fill('请优化原稿');
  await page.evaluate(() => { uiMock.mode = 'live'; uiMock.title = '最后收到的标题'; });
  await id('submit').click();
  await phase('等待输出');
  await send(first);
  await phase('实时接收');
  assert.equal(await content.textContent(), first);
  const surface = content.locator('.optimizer-response-surface');
  assert.equal(await surface.getAttribute('aria-busy'), 'true');
  assert.equal(await content.locator('em').count(), 0);
  assert.equal(await atBottom(), true);
  assert.deepEqual(await storedHistory(page), []);
  await id('copy').click();
  assert.deepEqual(await page.evaluate(() => uiMock.copies), [first]);
  await output.evaluate(el => { el.scrollTop = 0; });
  await id('follow').waitFor();
  await send(next);
  await page.waitForFunction(() => document.querySelector('#optimizer-output-content').textContent.includes('第二段'));
  assert.equal(await content.textContent(), first + next);
  assert.equal(await output.evaluate(el => el.scrollTop), 0);
  await id('follow').click();
  assert.equal(await atBottom(), true);
  await page.evaluate(value => { uiMock.sendDelta(value); uiMock.finishOptimization(); }, last);
  await phase('已完成');
  assert.notEqual(await surface.getAttribute('aria-busy'), 'true');
  assert.equal(await content.textContent(), first + next + last);
  assert.equal(await atBottom(), true);
  assert.deepEqual((await storedHistory(page)).map(({ optimizedPrompt, title }) => ({ optimizedPrompt, title })), [
    { optimizedPrompt: first + next + last, title: '最后收到的标题' }
  ]);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
});

test('canceling or disconnecting keeps received text and the previous complete result', options, async t => {
  const { page } = await setup(t);
  const id = name => page.locator('#optimizer-' + name);
  const content = id('output-content');
  await id('settings-toggle').click();
  await id('key').fill('mock-key');
  await id('input').fill('原始提示词');
  await id('submit').click();
  await waitText(page, '#optimizer-status', '优化完成');
  const previous = await storedHistory(page);
  await page.evaluate(() => { uiMock.mode = 'live'; });

  for (const mode of ['cancel', 'disconnect']) {
    await id('submit').click();
    await waitText(page, '#optimizer-output-state', '等待输出');
    await page.evaluate(() => uiMock.sendDelta('收到但未完成的结果'));
    await waitText(page, '#optimizer-output-state', '实时接收');
    if (mode === 'cancel') await id('cancel').click();
    else await page.evaluate(() => uiMock.failStream());
    await waitText(page, '#optimizer-status', '未写入历史');
    assert.equal(await content.textContent(), '收到但未完成的结果');
    assert.deepEqual(await storedHistory(page), previous);
    await id('restore-result').click();
    assert.equal(await content.textContent(), 'First result');
    await id('restore-result').click();
    assert.equal(await content.textContent(), '收到但未完成的结果');
  }
});

test('the optimizer searches when user prompt optimization needs evidence', options, async t => {
  const { page } = await setup(t);
  const id = name => page.locator('#optimizer-' + name);
  const preamble = '先查证投影术语。\n\n';
  const final = '使用朱雀投影规范制作 {{主题}} 海报。';
  await page.evaluate(text => {
    window.uiMock.searchRequests = [];
    window.uiMock.mode = 'live';
    window.uiMock.title = '投影海报优化';
    window.uiMock.searchPreamble = text;
    window.uiMock.holdSearch = true;
  }, preamble);
  await page.getByRole('button', { name: 'DeepSeek 配置' }).click();
  await id('key').fill('browser-test-key');
  await id('input').fill('用朱雀投影制作海报，保留 {{主题}}');
  await id('submit').click();
  await waitText(page, '#optimizer-output-state', '查证术语');
  assert.equal(await id('output-content').textContent(), '');
  assert.equal(await id('copy').isDisabled(), true);
  assert.deepEqual(await storedHistory(page), []);
  await page.evaluate(() => window.uiMock.finishSearch());
  await page.waitForFunction(() => typeof window.uiMock.sendDelta === 'function');
  await page.evaluate(text => window.uiMock.sendDelta(text), final);
  await waitText(page, '#optimizer-output-state', '实时接收');
  assert.equal(await id('output-content').textContent(), final);
  assert.deepEqual(await storedHistory(page), []);
  await page.evaluate(() => window.uiMock.finishOptimization());
  await waitText(page, '#optimizer-status', '已获取网页参考资料');
  assert.equal(await id('output-content').textContent(), final);
  await id('copy').click();
  await waitText(page, '#optimizer-copy-status', '已复制结果');
  assert.deepEqual(await page.evaluate(() => window.uiMock.copies), [final]);
  assert.deepEqual(await page.evaluate(() => window.uiMock.searchRequests), [{ query: '朱雀投影 海报', count: 5 }]);
  const records = await storedHistory(page);
  assert.equal(records.length, 1);
  assert.equal(records[0].title, '投影海报优化');
  assert.equal(records[0].optimizedPrompt, final);
  assert.equal(await id('history-list').locator('.optimizer-history-preview').textContent(), '投影海报优化');

  await page.getByRole('radio', { name: '系统提示词' }).click();
  await page.evaluate(() => {
    window.uiMock.mode = 'success';
    window.uiMock.result = 'System result';
    window.uiMock.title = '系统提示词优化';
  });
  await id('submit').click();
  await waitText(page, '#optimizer-status', '优化完成');
  assert.equal(await id('output-content').textContent(), 'System result');
  assert.equal(await page.evaluate(() => window.uiMock.searchRequests.length), 1);

  await page.reload();
  await id('history-list').getByRole('button', { name: /^载入记录.*投影海报优化/ }).click();
  assert.equal(await id('output-content').textContent(), final);
  await id('copy').click();
  await waitText(page, '#optimizer-copy-status', '已复制结果');
  assert.deepEqual(await page.evaluate(() => window.uiMock.copies), [final]);
});

test('optimizer loads both editors from history and deletes entries through more actions', options, async t => {
  const { page } = await setup(t, { width: 320, height: 620, touch: true });
  const id = name => page.locator('#optimizer-' + name);
  const history = id('history');
  const rows = id('history-list').getByRole('listitem');
  const timestamps = () => rows.locator('time').evaluateAll(times => times.map(time => time.dateTime));
  const use = row => row.getByRole('button', { name: /^载入记录/ });
  const more = row => row.getByRole('button', { name: /^更多操作/ });
  const remove = row => row.getByRole('button', { name: /^删除记录/ });
  const originalPrompt = '  总结这段访谈。<em>只使用下方材料</em>\n' + 'x'.repeat(350) + '  ';
  const optimizedPrompt = '  用三句话总结这段访谈，保留关键事实。\n<img src=x>\n' + 'x'.repeat(160) + '\n\n';
  const generatedTitle = '访谈摘要 <img src=x> ' + '详细'.repeat(20);
  const secondOriginal = '找出访谈的主要观点。';
  const secondResult = '提炼访谈中的三个观点，并给出一句结论。';
  const startedAt = new Date('2026-11-30T09:00:00Z');
  const first = new Date('2026-11-30T09:01:00Z');
  const second = new Date('2026-11-30T09:02:00Z');

  assert.equal(await history.isVisible(), true);
  assert.equal(await page.getByRole('complementary', { name: '历史记录' }).count(), 1);
  assert.equal(await page.getByRole('button', { name: '历史记录', exact: true }).count(), 0);
  assert.equal(await history.evaluate(el => el.getBoundingClientRect().bottom < document.querySelector('#optimizer-form').getBoundingClientRect().top), true);
  assert.equal(await id('history-empty').isVisible(), true);
  assert.equal(await id('history-clear').isDisabled(), true);
  assert.equal(await history.getByRole('combobox').count(), 0);

  await id('settings-toggle').click();
  await id('key').fill('mock-key');
  await id('config').getByRole('button', { name: '保存配置' }).click();
  await id('settings-toggle').click();
  await id('input').fill(originalPrompt);
  await page.clock.setFixedTime(startedAt);
  await page.evaluate(({ result, title }) => {
    Object.assign(uiMock, { result, title, mode: 'pending' });
  }, { result: optimizedPrompt, title: generatedTitle });
  await id('submit').click();
  await waitText(page, '#optimizer-status', '正在优化');
  assert.deepEqual(await storedHistory(page), []);
  await id('history-title').focus();
  await page.clock.setFixedTime(first);
  await page.evaluate(() => { uiMock.finishOptimization(); });
  await page.waitForFunction(() => document.querySelector('#optimizer-history-list').children.length === 1);
  assert.equal(await focused(page), 'optimizer-history-title');
  assert.deepEqual(await storedHistory(page), [{ originalPrompt, optimizedPrompt, title: generatedTitle, createdAt: first.getTime() }]);
  assert.equal(await rows.first().locator('.optimizer-history-preview').textContent(), generatedTitle);
  await id('input').fill('未完成的草稿');
  await use(rows.first()).tap();
  assert.equal(await history.isVisible(), true);
  assert.equal(await focused(page), 'optimizer-input');
  assert.equal(await id('input').inputValue(), originalPrompt);
  assert.equal(await id('input-count').textContent(), `${originalPrompt.length} 字`);
  assert.equal(await id('output-content').textContent(), optimizedPrompt);
  assert.equal(await page.evaluate(() => uiMock.auth.length), 1);
  assert.equal((await storedHistory(page)).length, 1);
  await id('history-undo').click();
  assert.equal(await id('input').inputValue(), '未完成的草稿');
  assert.equal(await id('output-content').textContent(), optimizedPrompt);
  assert.equal(await id('history-undo').isVisible(), false);

  await id('input').fill(secondOriginal);
  await page.getByRole('radio', { name: '系统提示词' }).click();
  await page.clock.setFixedTime(second);
  await page.evaluate(result => { uiMock.result = result; delete uiMock.title; }, secondResult);
  await id('submit').click();
  await waitText(page, '#optimizer-status', '正在优化');
  assert.equal(await use(rows.first()).isDisabled(), true);
  assert.equal(await more(rows.first()).isEnabled(), true);
  await page.evaluate(() => { uiMock.finishOptimization(); });
  await waitText(page, '#optimizer-status', '优化完成');
  assert.equal(await use(rows.first()).isEnabled(), true);
  await id('clear').click();
  assert.equal(await id('output-content').textContent(), '');
  await page.reload();
  assert.deepEqual(await timestamps(), [second.toISOString(), first.toISOString()]);
  assert.equal(await rows.first().locator('.optimizer-history-preview').textContent(), secondOriginal);
  const title = rows.last().locator('.optimizer-history-preview');
  assert.equal(await title.textContent(), generatedTitle);
  assert.equal(await title.getAttribute('title'), generatedTitle);
  assert.equal(await title.evaluate(el => {
    const style = getComputedStyle(el);
    return style.whiteSpace === 'nowrap' && style.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth;
  }), true);
  assert.equal(await rows.last().locator('img, em').count(), 0);
  await more(rows.last()).press('Enter');
  assert.equal(await remove(rows.last()).isVisible(), true);
  assert.equal(await id('input').inputValue(), '');
  assert.equal(await id('output-content').textContent(), '');
  const fitsViewport = () => id('history-body').evaluate(el => el.scrollWidth <= el.clientWidth && document.documentElement.scrollWidth <= innerWidth);
  assert.equal(await fitsViewport(), true);
  await snapshots(page, 'optimizer-history-mobile');
  await page.locator('html').evaluate(el => { el.style.fontSize = '200%'; });
  assert.equal(await fitsViewport(), true, 'history fits a narrow viewport with 200% text sizing');
  await page.locator('html').evaluate(el => { el.style.fontSize = ''; });
  await page.setViewportSize({ width: 900, height: 900 });
  assert.equal(await fitsViewport(), true);
  assert.equal(await more(rows.last()).getAttribute('aria-expanded'), 'true');
  await remove(rows.last()).press('Escape');
  assert.equal(await more(rows.last()).getAttribute('aria-expanded'), 'false');
  assert.equal(await more(rows.last()).evaluate(el => el === document.activeElement), true);
  const fillsWorkbench = () => history.evaluate(el => {
    const panel = el.getBoundingClientRect();
    const workbench = el.parentElement.getBoundingClientRect();
    const form = document.querySelector('#optimizer-form').getBoundingClientRect();
    return panel.width <= 312 && panel.right < form.left && panel.top === workbench.top &&
      panel.bottom === workbench.bottom && panel.height === form.height;
  });
  assert.equal(await fillsWorkbench(), true);
  await id('input').fill('保留引文，不要改写受访者的原话。');
  await use(rows.last()).press('Enter');
  assert.equal(await id('input').inputValue(), originalPrompt);
  assert.equal(await id('output-content').textContent(), optimizedPrompt);
  assert.equal(await id('copy').isEnabled(), true);
  assert.equal(await focused(page), 'optimizer-input');
  assert.equal(await use(rows.last()).getAttribute('aria-current'), 'true');
  assert.equal(await page.evaluate(() => uiMock.auth.length), 0);
  assert.equal(await history.isVisible(), true);
  await page.setViewportSize({ width: 1440, height: 900 });
  const previousHeight = await history.evaluate(el => el.clientHeight);
  await id('input').evaluate(el => { el.style.height = '480px'; });
  assert.equal(await fillsWorkbench(), true);
  assert.equal(await history.evaluate(el => el.clientHeight > 512), true);
  assert.equal(await history.evaluate(el => el.clientHeight) > previousHeight, true);
  await id('input').evaluate(el => { el.style.height = ''; });
  await snapshots(page, 'optimizer-history-desktop');
  await use(rows.first()).click();
  assert.equal(await id('input').inputValue(), secondOriginal);
  assert.equal(await id('output-content').textContent(), secondResult);
  assert.equal(await use(rows.first()).getAttribute('aria-current'), 'true');
  assert.equal(await use(rows.last()).getAttribute('aria-current'), null);
  await id('history-undo').click();
  assert.equal(await id('input').inputValue(), originalPrompt);
  assert.equal(await id('output-content').textContent(), optimizedPrompt);
  assert.equal(await use(rows.last()).getAttribute('aria-current'), 'true');
  await more(rows.first()).click();
  await more(rows.last()).click();
  assert.equal(await remove(rows.first()).isVisible(), false);
  assert.equal(await remove(rows.last()).isVisible(), true);
  await id('input').click();
  assert.equal(await remove(rows.last()).isVisible(), false);
  await id('input').press('End');
  await page.keyboard.type('!');
  assert.equal(await id('history-undo').isVisible(), false);
  assert.equal(await use(rows.last()).getAttribute('aria-current'), null);
  await page.setViewportSize({ width: 390, height: 844 });

  await more(rows.last()).click();
  await remove(rows.last()).click();
  assert.deepEqual(await timestamps(), [second.toISOString()]);
  assert.equal(await more(rows.first()).evaluate(el => el === document.activeElement), true);
  assert.equal(await id('output-content').textContent(), optimizedPrompt);
  await page.reload();
  assert.deepEqual(await timestamps(), [second.toISOString()]);
  await more(rows.first()).click();
  await remove(rows.first()).click();
  assert.equal(await id('history-empty').isVisible(), true);
  assert.equal(await focused(page), 'optimizer-history-title');
  assert.deepEqual(await storedHistory(page), []);
  assert.equal((await storedConfig(page)).length, 1);
  await page.keyboard.press('Escape');
  assert.equal(await history.isVisible(), true);
  await page.setViewportSize({ width: 1440, height: 900 });
  assert.equal(await fillsWorkbench(), true, 'empty history also fills the workbench height');
});

test('optimizer keeps the sidebar visible when history storage cannot be read', options, async t => {
  const { page } = await setup(t, { blockRead: true });
  await waitText(page, '#optimizer-history-status', '阻止读取');
  assert.equal(await page.locator('#optimizer-history').isVisible(), true);
  assert.equal(await page.locator('#optimizer-history-empty').isVisible(), false);
  await page.locator('#optimizer-input').fill('仍可编辑提示词');
  assert.equal(await page.locator('#optimizer-input').inputValue(), '仍可编辑提示词');
});

test('optimizer history skips invalid records and reports failed deletions', options, async t => {
  const { page } = await setup(t);
  const id = name => page.locator('#optimizer-' + name);
  await page.evaluate(prefix => {
    localStorage.setItem(prefix + 'good', JSON.stringify({ originalPrompt: '原文', optimizedPrompt: '结果', createdAt: 1 }));
    localStorage.setItem(prefix + 'broken', '{');
    localStorage.setItem(prefix + 'invalid', JSON.stringify({ originalPrompt: '原文', optimizedPrompt: '结果', createdAt: 9e15 }));
  }, historyPrefix);

  await page.reload();
  await page.evaluate(() => { uiMock.blockRemove = true; });
  await waitText(page, '#optimizer-history-status', '已跳过');
  assert.equal(await id('history-list').getByRole('listitem').count(), 1);
  assert.equal(await id('history-list').locator('.optimizer-history-preview').textContent(), '结果');
  await id('history-list').getByRole('button', { name: /^更多操作/ }).click();
  await id('history-list').getByRole('button', { name: /^删除记录/ }).click();
  await waitText(page, '#optimizer-history-status', '阻止删除');
  assert.equal(await id('history-list').getByRole('listitem').count(), 1);
  assert.equal(await page.evaluate(prefix => localStorage.getItem(prefix + 'good') !== null, historyPrefix), true);
  page.once('dialog', dialog => dialog.accept());
  await id('history-clear').click();
  await waitText(page, '#optimizer-history-status', '未能清空全部');
  assert.equal(await id('history-list').getByRole('listitem').count(), 1);
  assert.equal(await id('history-clear').isEnabled(), true);
});

test('clearing history requires confirmation and preserves config and the editors', options, async t => {
  const { page } = await setup(t);
  const id = name => page.locator('#optimizer-' + name);
  await id('settings-toggle').click();
  await id('key').fill('mock-key');
  await id('config').getByRole('button', { name: '保存配置' }).click();
  const config = await storedConfig(page);
  assert.equal(config.length, 1);
  await page.evaluate(prefix => {
    localStorage.setItem(prefix + 'first', JSON.stringify({ originalPrompt: '第一条', optimizedPrompt: '第一个结果', createdAt: 1 }));
    localStorage.setItem(prefix + 'second', JSON.stringify({ originalPrompt: '第二条', optimizedPrompt: '第二个结果', createdAt: 2 }));
    localStorage.setItem(prefix + 'broken', '{');
  }, historyPrefix);
  await page.reload();
  const rows = id('history-list').getByRole('listitem');
  await rows.first().getByRole('button', { name: /^载入记录/ }).click();
  const clear = id('history-clear');
  page.once('dialog', async dialog => {
    assert.equal(dialog.type(), 'confirm');
    assert.match(dialog.message(), /无法撤销/);
    await dialog.dismiss();
  });
  await clear.click();
  assert.equal(await rows.count(), 2);
  assert.equal(await clear.isEnabled(), true);

  page.once('dialog', dialog => dialog.accept());
  await clear.click();
  await waitText(page, '#optimizer-history-status', '已清空全部历史记录');
  assert.equal(await rows.count(), 0);
  assert.equal(await id('history-empty').isVisible(), true);
  assert.equal(await clear.isDisabled(), true);
  assert.equal(await focused(page), 'optimizer-history-title');
  assert.deepEqual(await storedHistory(page), []);
  assert.deepEqual(await storedConfig(page), config);
  assert.equal(await id('input').inputValue(), '第二条');
  assert.equal(await id('output-content').textContent(), '第二个结果');
  await page.reload();
  assert.equal(await rows.count(), 0);
  assert.equal(await id('key').inputValue(), 'mock-key');
});
