import { parseHex, toHex, rgbToHsl, rgbToOklch, harmony, ramp, textOn, contrast, grade, fixContrast } from './src/color.js';

const $ = (id) => document.getElementById(id);
let hex = '#3a7bd5', kind = 'triad', tab = ['complement', 'triad', 'analogous', 'split', 'tetrad'];
$('tabs').innerHTML = tab.map((k) => `<button data-k="${k}">${k}</button>`).join('');
const swatch = (h) => `<div style="background:${h};color:${textOn(h)}" data-h="${h}">${h}</div>`;
function draw() {
  const rgb = parseHex(hex), [h, s, l] = rgbToHsl(rgb), [L, C, H] = rgbToOklch(rgb);
  document.documentElement.style.setProperty('--c', hex);
  $('hero').style.color = textOn(hex); $('hex').value = hex; $('pk').value = hex;
  $('vals').innerHTML = [['rgb', rgb.join(' ')], ['hsl', `${Math.round(h)} ${Math.round(s)}% ${Math.round(l)}%`], ['oklch', `${L.toFixed(2)} ${C.toFixed(2)} ${Math.round(H)}`]].map(([k, v]) => `<div><b>${k}</b>${v}</div>`).join('');
  $('ramp').innerHTML = ramp(hex).map(swatch).join('');
  $('harm').innerHTML = harmony(hex, kind).map(swatch).join('');
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.k === kind));
  const fg = parseHex($('fg').value), bg = parseHex($('bg').value), r = contrast(fg, bg);
  $('sample').style.color = $('fg').value; $('sample').style.background = $('bg').value;
  $('ratio').innerHTML = `${r.toFixed(2)} : 1 <b class="${r >= 4.5 ? 'pass' : 'fail'}">${grade(r)}</b>`;
}
const set = (v) => { try { hex = toHex(parseHex(v)); draw(); } catch { /* ignore partial input */ } };
$('hex').oninput = (e) => set(e.target.value); $('pk').oninput = (e) => set(e.target.value);
$('tabs').onclick = (e) => { if (e.target.dataset.k) { kind = e.target.dataset.k; draw(); } };
document.querySelector('main').addEventListener('click', (e) => { if (e.target.dataset.h) set(e.target.dataset.h); });
$('fg').oninput = $('bg').oninput = draw;
$('fix').onclick = () => { $('fg').value = fixContrast($('fg').value, $('bg').value); draw(); };
$('theme').onclick = () => { const d = document.documentElement; d.dataset.theme = d.dataset.theme === 'dark' ? '' : 'dark'; };
draw(); window.__ready = true; window.__fix = () => $('fix').click();
