// Langue de la page (`<html lang>`) : l'écriture des nombres et les mots des composants,
// en français par défaut et en anglais. Un faux DOM remplace le navigateur.

import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';

import { el, evenement, installeDom } from './aides/faux-dom.js';
import { installeKatex } from './aides/faux-katex.js';

installeDom();
installeKatex();
const { champ } = await import('../js/ui/controls.js');
const { repliable } = await import('../js/briques/cartes.js');
const { zoomable } = await import('../js/briques/interaction.js');
const { anglais, dit } = await import('../js/ui/langue.js');
const f = await import('../js/ui/format.js');

const page = (lang) => { document.documentElement.lang = lang; };
afterEach(() => page('fr'));

test('langue : le français par défaut, l’anglais pour en et ses variantes', () => {
  for (const [lang, attendu] of [[undefined, false], ['', false], ['fr', false], ['es', false], ['en', true], ['en-GB', true]]) {
    page(lang);
    assert.equal(anglais(), attendu, String(lang));
  }
  page('en');
  assert.equal(dit('oui', 'yes'), 'yes');
});

test('nombres : la virgule en français, le point en anglais', () => {
  const ecrits = () => [
    f.texte(-0.5), f.latexNombre(0.5), f.latexNombreFixe(0.5, 2), f.latexNombreFinal(0.5, 1),
    f.nombreCourt(-2.5), f.nombreScientifique(0.0123), f.latexScientifiqueFixe(0.0123), f.etiquetteDecade(-2),
    f.etiquettesAxe([0, 0.5])[1], f.latexIntervalle(0, 2.5), f.latexVecteur([1, 2]), f.etiquettesAxe([100005, 100010])[0],
  ];
  assert.deepEqual(ecrits(), [
    '−0,5', '0{,}5', '\\phantom{-}0{,}50', '0{,}5',
    '−2,5', '+1,23e−02', '\\phantom{-}1{,}23 \\cdot 10^{-2\\phantom{0}}', '0,01',
    '0,5', '[0\\,;\\ 2{,}5]', '\\left(1\\ ;\\ 2\\right)', '100\u202f005',
  ]);
  page('en');
  assert.deepEqual(ecrits(), [
    '−0.5', '0.5', '\\phantom{-}0.50', '0.5',
    '−2.5', '+1.23e−02', '\\phantom{-}1.23 \\cdot 10^{-2\\phantom{0}}', '0.01',
    '0.5', '[0,\\ 2.5]', '\\left(1,\\ 2\\right)', '100,005',
  ]);
});

test('champ : en anglais, le point et le nom des boutons ; la virgule reste acceptée', () => {
  page('en');
  const recus = [];
  const parent = el('div');
  champ(parent, { latex: 'a', min: 0, max: 1, pas: 0.1, valeur: 0.5 }, (v) => recus.push(v));
  const saisie = parent.querySelectorAll('input').find((e) => e.type === 'text');
  assert.equal(saisie.value, '0.5');
  assert.deepEqual(parent.querySelectorAll('button').map((b) => b.getAttribute('aria-label').split(' ')[0]), ['Increase', 'Decrease']);
  saisie.value = '0,25';
  saisie.dispatchEvent(evenement('change', { bubbles: false }));
  assert.deepEqual(recus, [0.25]);
});

test('repliable et zoomable : leurs mots en anglais', () => {
  page('en');
  const parent = el('div');
  repliable(parent, 'Details');
  assert.equal(parent.querySelector('.etat-repliable').textContent, 'Show');
  const barre = el('div');
  zoomable(el('canvas'), {}, { barre, auto: () => ({ x: [0, 1], y: [0, 1] }), redessine: () => {} });
  const html = barre.children[0].innerHTML;
  for (const mot of ['wheel: zoom, drag: move', 'Zoom in', 'Zoom out', 'Reset the zoom']) assert.ok(html.includes(mot), mot);
});
