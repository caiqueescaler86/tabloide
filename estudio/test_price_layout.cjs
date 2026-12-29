// Standalone invariant test, no private assets, node modules or API calls required.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const app = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
const source = app.slice(app.indexOf('function drawPriceCard('), app.indexOf('function drawFooter('));
const records = [], strokes = [];
// Uneven font metrics exercise mixed label/amount measurements.
function measure(ctx, text, size, font) {
  return [...text].reduce((sum, c) => sum + size *
    (c === ' ' ? .24 : c === ',' || c === '.' ? .28 : font === 'display' ? .48 : .42), 0);
}
const draw = vm.runInNewContext(source + '\ndrawPriceCard', {
  FONTS: { italic: 'italic', display: 'display' }, rounded() {},
  measure,
  visualText(ctx, text, x, y, size, font, color, align) {
    records.push({ text, x, y, width: measure(ctx, text, size, font), align });
  }
});
const ctx = {
  beginPath() {}, moveTo(x, y) { strokes.push([x, y]); },
  lineTo(x, y) { strokes.push([x, y]); },
  quadraticCurveTo() {}, stroke() {}
};
const palette = {price: '#075440', gold: '#ffe03b'};
for (const profile of ['feira', 'saudavel', 'churrasco', 'general']) {
  for (const w of [180, 224, 270]) {
    for (const [old, price] of [[24999, 19999], [999, 859], [129990, 119990], [807, 799]]) {
      records.length = strokes.length = 0;
      const report = {errors: []};
      const x = 31;
      draw(ctx, {name:'Produto', old, price}, x, 100, w, 76, palette, report, profile);
      assert.deepEqual(report.errors, []);
      assert.equal(records.length, 5);
      for (const line of [records.slice(0,2), records.slice(2)]) {
        const start = line[0].x;
        const last = line.at(-1);
        const end = last.x + last.width;
        assert(Math.abs((start + end)/2 - (x+w/2)) < 1e-6, 'Price line must be centered');
        assert(start >= x && end <= x+w, 'No price overflow');
      }
      assert.equal(records.at(-1).text, (price/100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}));
      assert.equal(strokes.at(-2)[0], records[1].x, 'Strike starts at old amount, not its label');
    }
  }
}
console.log('48 price layouts: independent line centering, no overflow, exact amount, strike on old price.');
