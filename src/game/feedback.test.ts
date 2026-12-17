import test from 'node:test';
import assert from 'node:assert/strict';
import { FEEDBACK_FORM_URL, describePlatform, feedbackUrl } from './feedback';

test('feedback link carries version, platform and language as Typeform hidden fields', () => {
  const url = feedbackUrl({ version: '0.3.0', platform: 'Windows · Chrome · desktop', lang: 'pt-BR' });
  assert.ok(url.startsWith(`${FEEDBACK_FORM_URL}#`));
  const params = new URLSearchParams(url.split('#')[1]);
  assert.equal(params.get('version'), '0.3.0');
  assert.equal(params.get('platform'), 'Windows · Chrome · desktop');
  assert.equal(params.get('lang'), 'pt-BR');
  assert.ok(!url.includes('+'), 'spaces are %20, not +');
});

test('feedback link without context is the plain form', () => {
  assert.equal(feedbackUrl({}), FEEDBACK_FORM_URL);
});

test('platform summary names OS, browser and form factor', () => {
  const win = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
  assert.equal(
    describePlatform({ userAgent: win, maxTouchPoints: 0, viewportWidth: 1920, input: 'pad' }),
    'Windows · Chrome · desktop · pad',
  );
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
  assert.equal(
    describePlatform({ userAgent: iphone, maxTouchPoints: 5, viewportWidth: 390, input: 'touch', installed: true }),
    'iOS · Safari · phone · touch · app',
  );
  const ipad = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
  assert.equal(describePlatform({ userAgent: ipad, maxTouchPoints: 5, viewportWidth: 1024 }), 'iPadOS · Safari · tablet');
  const pixel = 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
  assert.equal(describePlatform({ userAgent: pixel, maxTouchPoints: 5, viewportWidth: 412 }), 'Android · Chrome · phone');
  const edge = win + ' Edg/131.0';
  assert.equal(describePlatform({ userAgent: edge, maxTouchPoints: 0, viewportWidth: 1280 }), 'Windows · Edge · desktop');
});
