import assert from 'node:assert/strict';
import test from 'node:test';
import { loadContent, render } from './build-site.mjs';

const page = '<p><!-- cms:homeIntro -->old<!-- /cms:homeIntro --></p>';
test('preserves existing content when absent or blank', () => {
  for (const value of [undefined, null, '   ']) assert.equal(render(page, 'homeIntro', value), '<p>old</p>');
});
test('escapes HTML while retaining Japanese text', () => {
  assert.equal(render(page, 'homeIntro', '紹介 <script> &'), '<p>紹介 &lt;script&gt; &amp;</p>');
  assert.throws(() => render(page, 'homeIntro', []), /text field/);
  assert.throws(() => render(page + page, 'homeIntro', ''), /repeated/);
});
test('uses server-only API key and requests only published fields', async () => {
  assert.deepEqual(await loadContent({}), {});
  await assert.rejects(loadContent({ service: 'host.example', key: 'fake' }), /Set both/);
  const data = await loadContent({ service: 'portfolio', key: 'fake', request: async (url, options) => {
    assert.equal(url.origin, 'https://portfolio.microcms.io');
    assert.equal(url.pathname, '/api/v1/site');
    assert.equal(url.searchParams.has('draftKey'), false);
    assert.match(url.searchParams.get('fields'), /profileIntro/);
    assert.equal(options.headers['X-MICROCMS-API-KEY'], 'fake');
    assert.equal(options.redirect, 'error');
    return Response.json({ profileIntro: '紹介' });
  }});
  assert.equal(data.profileIntro, '紹介');
  await assert.rejects(loadContent({ service: 'portfolio', key: 'fake', request: async () =>
    new Response('', { status: 503 }) }), /HTTP 503/);
});
