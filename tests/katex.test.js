// rendTexte : formules $…$ et typographie ; la ponctuation qui suit une formule
// reste collée à elle (jamais de fin de ligne entre les deux).

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { installeDom } from './aides/faux-dom.js';
import { installeKatex } from './aides/faux-katex.js';

installeDom();
installeKatex();
const { rendStatique, rendTexte } = await import('../js/ui/katex.js');

const rend = (texte) => {
  const p = document.createElement('p');
  rendTexte(p, texte);
  return p;
};

test('rendTexte : la ponctuation qui suit une formule reste collée à elle', () => {
  for (const [texte, colle] of [
    ['soit $x$, puis', 'x,'],
    ['donc $y$.', 'y.'],
    ['($z$)', 'z)'],
    ['on a $f$ : ok', 'f\u00a0:'],
  ]) {
    assert.equal(rend(texte).querySelector('.insecable')?.textContent, colle, texte);
  }
});

test('rendTexte : le texte est conservé, ponctuation comprise', () => {
  assert.equal(rend('soit $x$, puis').textContent, 'soit x, puis');
  assert.equal(rend('on a $f$ : ok').textContent, 'on a f\u00a0: ok');
});

test('rendTexte : sans ponctuation après la formule, pas de bloc insécable', () => {
  assert.equal(rend('soit $x$ et $y$').querySelector('.insecable'), null);
  assert.equal(rend('$x$').querySelector('.insecable'), null);
});

test('rendTexte : une formule suivie d’une formule garde chacune la sienne', () => {
  assert.equal(rend('$a$, $b$.').textContent, 'a, b.');
});

test('rendTexte : appliquer deux fois remplace le contenu', () => {
  const p = rend('$a$');
  rendTexte(p, 'plus rien');
  assert.equal(p.textContent, 'plus rien');
});

test('rendTexte : **…** est du gras, formules comprises', () => {
  const p = rend('**Aucun $N$.** Pour **tout** $x$.');
  assert.deepEqual(p.querySelectorAll('strong').map((s) => s.textContent), ['Aucun N.', 'tout']);
  assert.equal(p.textContent, 'Aucun N. Pour tout x.');
});

test('rendTexte : des étoiles dans une formule, ou seules, ne sont pas du gras', () => {
  for (const [source, attendu] of [['$a^{**}$ et $b^{**}$', 'a^{**} et b^{**}'], ['2 ** 3', '2 ** 3'], ['****', '****']]) {
    const p = rend(source);
    assert.equal(p.querySelector('strong'), null, source);
    assert.equal(p.textContent, attendu);
  }
});

test('rendStatique : formules et gras des textes déjà dans la page', () => {
  const racine = document.createElement('div');
  racine.append('Une suite $u$ **converge**');
  rendStatique(racine);
  assert.equal(racine.textContent, 'Une suite u converge');
  assert.equal(racine.querySelector('strong').textContent, 'converge');
});

test('sans KaTeX (chargement refusé), les formules restent en LaTeX', () => {
  const { katex } = window;
  delete window.katex;
  try {
    assert.equal(rend('soit $\\ell$, puis').textContent, 'soit \\ell, puis');
  } finally {
    window.katex = katex;
  }
});
