// Construire un élément en une ligne (js/ui/element.js).

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { el } from '../js/ui/element.js';
import { evenement, installeDom } from './aides/faux-dom.js';
import { installeKatex } from './aides/faux-katex.js';

test('el : attributs posés, écartés ou sans valeur, et enfants dans l’ordre', () => {
  installeDom();
  const e = el('button', { type: 'button', 'aria-current': false, role: null, 'aria-label': undefined, disabled: true, tabindex: 0 }, 'un ', el('b', {}, 'deux'));
  assert.equal(e.tagName, 'BUTTON');
  assert.deepEqual([...e.attributs], [['type', 'button'], ['disabled', ''], ['tabindex', '0']]);
  assert.equal(e.textContent, 'un deux');
});

test('el : `texte` rend les formules et le gras, `on…` pose un écouteur', () => {
  installeDom();
  installeKatex();
  let clics = 0;
  const e = el('p', { texte: 'soit **$x$** réel', onclick: () => clics++ });
  assert.equal(e.querySelector('strong').textContent, 'x');
  assert.equal(e.textContent, 'soit x réel');
  e.dispatchEvent(evenement('click'));
  assert.equal(clics, 1);
  assert.deepEqual([...e.attributs], []);
});
