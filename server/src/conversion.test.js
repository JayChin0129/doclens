import test from 'node:test';
import assert from 'node:assert/strict';
import { convertBuffer, convertPdf } from './anydoc.js';
import { assessQuality } from './quality.js';

test('Chinese CSV stays readable', async () => {
  const result = await convertBuffer(Buffer.from('姓名,城市\n小明,北京'), 'test.csv');
  assert.match(result.markdown, /北京/);
  assert.equal(result.score, 100);
});

const broken = 'ä¼šè®®çºªè¦';
test('detect misdecoded Chinese without flagging ordinary accents', () => {
  assert.ok(assessQuality(broken).retry);
  assert.equal(assessQuality('Café résumé 中文').retry, false);
});

const fail = () => { throw new Error('解析失败'); };
test('retry on empty, corrupted or rejected PDF', async () => {
  for (const read of [() => '', () => broken, fail]) {
    const result = await convertPdf(null, read, () => '有效正文');
    assert.equal(result.fallback, 'pdfplumber');
  }
});

test('preserve a better primary result or warn if fallback fails', async () => {
  for (const backup of [() => broken, fail]) {
    const result = await convertPdf(null, () => '原文�', backup);
    assert.equal(result.markdown, '原文�');
    assert.ok(result.warnings.length);
  }
  await assert.rejects(convertPdf(null, fail, fail), /解析失败/);
});
