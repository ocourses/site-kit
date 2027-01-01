// Champs de réglage : pas ▲ ▼ ↑ ↓ d'une boîte de saisie (ajoutePas), bornes qui
// changent après coup (`champ`, `bornes`, `fixeMax`), nom accessible d'une
// étiquette KaTeX. Un faux DOM remplace le navigateur.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { el, evenement, installeDom } from './aides/faux-dom.js';
import { installeKatex } from './aides/faux-katex.js';

installeDom();
installeKatex();
const { ajoutePas, champ, champsPoint } = await import('../js/ui/controls.js');

const appuie = (saisie, key, details = {}) => saisie.dispatchEvent(evenement('keydown', { key, ...details }));
const change = (saisie) => saisie.dispatchEvent(evenement('change', { bubbles: false }));

// Une saisie dans un parent : ajoutePas l'enveloppe, donc la remplace chez son parent.
const saisieA = (valeur) => {
  const saisie = el('input');
  saisie.value = valeur;
  el('div', {}, saisie);
  return saisie;
};

test('ajoutePas : un pas par flèche, borné par min et max', () => {
  const saisie = saisieA('0,9');
  ajoutePas(saisie, { pas: 0.1, min: 0, max: 1 });
  appuie(saisie, 'ArrowUp');
  assert.equal(saisie.value, '1');
  appuie(saisie, 'ArrowUp');
  assert.equal(saisie.value, '1');
  appuie(saisie, 'PageDown');
  assert.equal(saisie.value, '0');
});

test('ajoutePas : chaque pas émet « change »', () => {
  const saisie = saisieA('0');
  let changements = 0;
  saisie.addEventListener('change', () => changements++);
  ajoutePas(saisie, { pas: 1, min: 0, max: 5 });
  appuie(saisie, 'ArrowUp');
  appuie(saisie, 'ArrowUp', { shiftKey: true });
  assert.equal(changements, 2);
  assert.equal(saisie.value, '5');
});

test('ajoutePas : les bornes d’un objet `limites` sont relues à chaque pas', () => {
  const saisie = saisieA('5');
  const limites = { min: 0, max: 5 };
  ajoutePas(saisie, { pas: 1, limites });
  appuie(saisie, 'ArrowUp');
  assert.equal(saisie.value, '5');
  limites.max = 8;
  appuie(saisie, 'ArrowUp');
  assert.equal(saisie.value, '6');
});

test('ajoutePas : `max` modifié dans l’objet d’options est relu', () => {
  const saisie = saisieA('3');
  const options = { pas: 1, min: 0, max: 3 };
  ajoutePas(saisie, options);
  options.max = 4;
  appuie(saisie, 'ArrowUp');
  assert.equal(saisie.value, '4');
});

test('ajoutePas : `lis` lit la valeur écrite (ici une fraction)', () => {
  const saisie = saisieA('1/2');
  const lis = (t) => (t.includes('/') ? Number(t.split('/')[0]) / Number(t.split('/')[1]) : Number(t));
  ajoutePas(saisie, { pas: 0.25, lis });
  appuie(saisie, 'ArrowUp');
  assert.equal(saisie.value, '0,75');
});

// Construit un champ et renvoie ses éléments : curseur, saisie, et l'API.
function fabrique(options = {}) {
  const parent = el('div');
  const appels = [];
  const api = champ(parent, { latex: 't_0', min: 0, max: 1, pas: 0.1, valeur: 0.5, ...options }, (v) => appels.push(v));
  const ligne = parent.children[0];
  const [, curseur, boite] = ligne.children;
  return { api, curseur, saisie: boite.children[0], appels };
}

test('champ : `bornes` borne le curseur et les flèches', () => {
  const { api, curseur, saisie } = fabrique();
  api.bornes(0, 2);
  assert.deepEqual([curseur.min, curseur.max], [0, 2]);
  saisie.value = '1,9';
  appuie(saisie, 'ArrowUp');
  assert.equal(saisie.value, '2');
  appuie(saisie, 'ArrowUp');
  assert.equal(saisie.value, '2');
});

test('champ : `fixeMax` change le maximum seulement, et les flèches le suivent', () => {
  const { api, curseur, saisie } = fabrique({ min: 1, max: 3 });
  api.fixeMax(5);
  assert.deepEqual([curseur.min, curseur.max], [1, 5]);
  saisie.value = '4,9';
  appuie(saisie, 'ArrowUp');
  assert.equal(saisie.value, '5');
  appuie(saisie, 'ArrowUp');
  assert.equal(saisie.value, '5');
});

test('champ : la saisie au clavier peut sortir des bornes', () => {
  const { curseur, saisie, appels } = fabrique({ max: 1 });
  saisie.value = '9';
  change(saisie);
  assert.equal(curseur.value, '9');
  assert.deepEqual(appels, [9]);
});

test('champ : une saisie illisible rend au champ la valeur du curseur', () => {
  const { saisie, appels } = fabrique({ valeur: 0.5 });
  saisie.value = 'abc';
  change(saisie);
  assert.equal(saisie.value, '0,5');
  assert.deepEqual(appels, []);
});

test('champ : le nom accessible est le texte MathML, sans la source LaTeX répétée', () => {
  installeKatex({ mathml: true });
  const { curseur, saisie } = fabrique();
  installeKatex();
  assert.equal(saisie.getAttribute('aria-label'), 't0');
  assert.equal(curseur.getAttribute('aria-label'), 't0');
});

test('boutons ▲ ▼ : la répétition s’arrête quand le bouton quitte la page', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const saisie = saisieA('0');
  document.body.appendChild(saisie.parentNode);
  const boite = ajoutePas(saisie, { pas: 1, min: -100, max: 100 });
  const monter = boite.querySelectorAll('button')[0];
  monter.dispatchEvent(evenement('pointerdown', { button: 0 }));
  assert.equal(saisie.value, '1');
  t.mock.timers.tick(450);
  t.mock.timers.tick(80);
  assert.equal(saisie.value, '3', 'maintenu : le pas se répète');
  boite.replaceWith(); // la boîte, et ses boutons, quittent la page
  for (let k = 0; k < 20; k++) t.mock.timers.tick(100);
  assert.equal(saisie.value, '3', 'retiré de la page : plus de répétition');
});

const champLog = (change = () => {}) => {
  const parent = el('div');
  const api = champ(parent, { latex: 'e', min: 0.01, max: 1, pas: 0.01, valeur: 0.1, echelle: 'log' }, change);
  return { api, curseur: parent.querySelector('[type=range]') ?? parent.querySelectorAll('input')[0], saisie: parent.querySelectorAll('input')[1] };
};

test('champ log : le curseur est au milieu pour la moyenne géométrique des bornes', () => {
  const { curseur, saisie } = champLog();
  assert.ok(Math.abs(Number(curseur.value) - 0.5) < 1e-9);
  assert.equal(saisie.value, '0,1');
  assert.equal(curseur.getAttribute('aria-valuetext'), '0,1');
});

test('champ log : le curseur donne une valeur à deux chiffres', () => {
  const recus = [];
  const { curseur, saisie } = champLog((v) => recus.push(v));
  for (const t of ['0', '0.25', '1']) {
    curseur.value = t;
    curseur.dispatchEvent(evenement('input', { bubbles: false }));
  }
  assert.deepEqual(recus, [0.01, 0.032, 1]);
  assert.equal(saisie.value, '1');
});

test('champ log : une saisie nulle ou négative est refusée, la valeur d’avant revient', () => {
  const recus = [];
  const { saisie } = champLog((v) => recus.push(v));
  for (const texte of ['0', '−2', 'abc']) {
    saisie.value = texte;
    change(saisie);
    assert.equal(saisie.value, '0,1');
  }
  assert.deepEqual(recus, []);
});

test('champ log : au clavier, le curseur avance même quand la valeur arrondie ne change pas', () => {
  const cadre = {};
  const { api, curseur } = champLog((v) => cadre.api.fixe(v)); // une page qui redonne chaque valeur
  cadre.api = api;
  api.fixe(0.01);
  curseur.value = '0.005'; // un cran : 0,0102, arrondi à 0,01
  curseur.dispatchEvent(evenement('input', { bubbles: false }));
  assert.equal(curseur.value, '0.005');
});

// Deux champs d'un point, dans une grille `reglages-2` : curseur, saisie de chacun.
function fabriquePoint(options = {}) {
  const parent = el('div');
  const appels = [];
  const api = champsPoint(parent, [{ latex: 'a', min: -2, max: 2 }, { latex: 'b', min: 0, max: 5, ...options }], [0.5, 1], (v) => appels.push(v));
  const grille = parent.children[0];
  const [curseurA, saisieA_, curseurB, saisieB] = grille.querySelectorAll('input');
  return { api, grille, curseurA, curseurB, saisieA: saisieA_, saisieB, appels };
}

test('champsPoint : deux champs côte à côte, dans une grille `reglages-2`', () => {
  const { grille, saisieA, saisieB, curseurA, curseurB } = fabriquePoint();
  assert.equal(grille.className, 'reglages-2');
  assert.equal(grille.querySelectorAll('.champ').length, 2);
  assert.deepEqual([saisieA.value, saisieB.value], ['0,5', '1']);
  assert.deepEqual([curseurA.min, curseurA.max, curseurB.min, curseurB.max], [-2, 2, 0, 5]);
});

test('champsPoint : `change` reçoit les deux coordonnées, quel que soit le champ réglé', () => {
  const { saisieA, saisieB, appels } = fabriquePoint();
  saisieA.value = '1,5';
  change(saisieA);
  saisieB.value = '3';
  change(saisieB);
  assert.deepEqual(appels, [[1.5, 1], [1.5, 3]]);
});

test('champsPoint : `fixe` met les champs à jour sans appeler `change`, et la suite part de là', () => {
  const { api, saisieA, saisieB, appels } = fabriquePoint();
  api.fixe([-1, 4]);
  assert.deepEqual([saisieA.value, saisieB.value], ['-1', '4']);
  assert.deepEqual(appels, []);
  saisieA.value = '0';
  change(saisieA);
  assert.deepEqual(appels, [[0, 4]]);
});

test('champsPoint : `bornes(i, min, max)` change l’étendue du i-ème champ seulement', () => {
  const { api, curseurA, curseurB } = fabriquePoint();
  api.bornes(1, -1, 9);
  assert.deepEqual([curseurA.min, curseurA.max], [-2, 2]);
  assert.deepEqual([curseurB.min, curseurB.max], [-1, 9]);
});

test('champsPoint : les flèches avancent de 0,1 par défaut ; `pasFleche` l’emporte', () => {
  const { saisieA, saisieB } = fabriquePoint({ pasFleche: 1 });
  appuie(saisieA, 'ArrowUp');
  assert.equal(saisieA.value, '0,6');
  appuie(saisieB, 'ArrowUp');
  assert.equal(saisieB.value, '2');
});
