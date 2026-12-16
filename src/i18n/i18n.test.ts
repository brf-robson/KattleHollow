import test from 'node:test';
import assert from 'node:assert/strict';
import { en } from './en';
import { ptBR } from './pt-BR';
import { detectLanguage } from './index';
import { ARTIFACT_ITEMS, HERB_DEFINITIONS, JOURNAL_TASKS, TEA_RECIPES } from '../game/cozyLoop';

/** Lists every leaf path with its kind, e.g. "herbs.mint.name:string". */
function shape(obj: unknown, prefix = ''): string[] {
  if (typeof obj === 'string' || typeof obj === 'function') return [`${prefix}:${typeof obj}`];
  return Object.entries(obj as Record<string, unknown>)
    .flatMap(([k, v]) => shape(v, prefix ? `${prefix}.${k}` : k))
    .sort();
}

function strings(obj: unknown): string[] {
  if (typeof obj === 'string') return [obj];
  if (typeof obj === 'function' || obj === null) return [];
  return Object.values(obj as Record<string, unknown>).flatMap(strings);
}

test('pt-BR has exactly the same keys as English', () => {
  assert.deepEqual(shape(ptBR), shape(en));
});

test('no translation is empty', () => {
  for (const dict of [en, ptBR]) {
    for (const s of strings(dict)) assert.ok(s.trim().length > 0);
  }
});

test('every herb, tea, artifact and task has text', () => {
  for (const dict of [en, ptBR]) {
    for (const id of Object.keys(HERB_DEFINITIONS)) assert.ok(dict.herbs[id as keyof typeof dict.herbs], id);
    for (const r of TEA_RECIPES) assert.ok(dict.teas[r.id], r.id);
    for (const id of Object.keys(ARTIFACT_ITEMS)) assert.ok(dict.artifacts[id as keyof typeof dict.artifacts], id);
    for (const task of JOURNAL_TASKS) assert.ok(dict.tasks[task.id], task.id);
  }
});

test('pt-BR text with numbers fills them in', () => {
  assert.equal(ptBR.toasts.sold('Hortelã do Riacho', 6), 'Você vendeu Hortelã do Riacho por +6 moedas');
  assert.equal(ptBR.hud.teas(1, 3), 'Chás 1/3');
});

test('detectLanguage: saved choice, then browser, then English', () => {
  assert.equal(detectLanguage('en', ['pt-BR']), 'en');
  assert.equal(detectLanguage(null, ['pt-BR', 'en']), 'pt-BR');
  assert.equal(detectLanguage(null, ['pt-PT']), 'pt-BR');
  assert.equal(detectLanguage(null, ['fr-FR', 'en-US']), 'en');
  assert.equal(detectLanguage(null, ['de']), 'en');
  assert.equal(detectLanguage('xx', []), 'en');
});
