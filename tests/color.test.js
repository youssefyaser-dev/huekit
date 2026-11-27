import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseHex, toHex, rgbToHsl, hslToRgb, luminance, contrast, grade, rgbToOklch, oklchToRgb, harmony, ramp, textOn, fixContrast } from '../src/color.js';

const near = (a, b, e) => assert.ok(Math.abs(a - b) <= e, `${a} vs ${b}`);

test('hex parsing and formatting', () => {
  assert.deepEqual(parseHex('#ff8800'), [255, 136, 0]);
  assert.deepEqual(parseHex('f80'), [255, 136, 0]);
  assert.equal(toHex([255, 136, 0]), '#ff8800');
  assert.equal(toHex([300, -5, 0.4]), '#ff0000');
  assert.throws(() => parseHex('#12'));
  assert.throws(() => parseHex('zzzzzz'));
});

test('HSL conversion of primaries and grey', () => {
  assert.deepEqual(rgbToHsl([255, 0, 0]), [0, 100, 50]);
  assert.deepEqual(rgbToHsl([0, 0, 255]), [240, 100, 50]);
  assert.deepEqual(rgbToHsl([128, 128, 128]).slice(0, 2), [0, 0]);
  assert.deepEqual(hslToRgb([120, 100, 50]), [0, 255, 0]);
});

test('HSL round trip', () => {
  for (const hex of ['#3a7bd5', '#e8590c', '#14a3b8', '#777777']) assert.equal(toHex(hslToRgb(rgbToHsl(parseHex(hex)))), hex);
});

test('WCAG contrast matches published values', () => {
  near(contrast([0, 0, 0], [255, 255, 255]), 21, 1e-9);
  near(contrast(parseHex('#767676'), [255, 255, 255]), 4.54, 0.01);
  near(contrast(parseHex('#777777'), [255, 255, 255]), 4.48, 0.01);
  near(luminance([255, 255, 255]), 1, 1e-9);
  assert.equal(contrast([9, 9, 9], [9, 9, 9]), 1);
});

test('grades', () => {
  assert.deepEqual([grade(21), grade(5), grade(3.2), grade(2)], ['AAA', 'AA', 'AA large', 'Fail']);
});

test('OKLCH of white, black and red', () => {
  const w = rgbToOklch([255, 255, 255]); near(w[0], 1, 1e-3); near(w[1], 0, 1e-3);
  near(rgbToOklch([0, 0, 0])[0], 0, 1e-6);
  const r = rgbToOklch([255, 0, 0]); near(r[0], 0.628, 0.002); near(r[1], 0.2577, 0.002); near(r[2], 29.23, 0.2);
});

test('OKLCH round trip', () => {
  for (const hex of ['#3a7bd5', '#e8590c', '#14a3b8', '#9be22b']) {
    const back = oklchToRgb(rgbToOklch(parseHex(hex))), orig = parseHex(hex);
    back.forEach((v, i) => near(v, orig[i], 1));
  }
});

test('harmonies rotate the hue', () => {
  assert.deepEqual(harmony('#ff0000', 'complement'), ['#ff0000', '#00ffff']);
  assert.deepEqual(harmony('#ff0000', 'triad'), ['#ff0000', '#00ff00', '#0000ff']);
  assert.equal(harmony('#ff0000', 'tetrad').length, 4);
  assert.throws(() => harmony('#ff0000', 'nope'));
});

test('ramp goes from light to dark', () => {
  const r = ramp('#3a7bd5');
  assert.equal(r.length, 10);
  const ls = r.map((h) => rgbToOklch(parseHex(h))[0]);
  for (let i = 1; i < ls.length; i++) assert.ok(ls[i] < ls[i - 1]);
});

test('text colour choice', () => {
  assert.equal(textOn('#000000'), '#ffffff');
  assert.equal(textOn('#ffffff'), '#141414');
  assert.equal(textOn('#ffd23f'), '#141414');
});

test('fixContrast reaches the target and leaves good pairs alone', () => {
  const fixed = fixContrast('#9aa0a6', '#ffffff', 4.5);
  assert.ok(contrast(parseHex(fixed), [255, 255, 255]) >= 4.5);
  assert.equal(fixContrast('#000000', '#ffffff'), '#000000');
  const dark = fixContrast('#334455', '#0b1020', 4.5);
  assert.ok(contrast(parseHex(dark), parseHex('#0b1020')) >= 4.5);
});
