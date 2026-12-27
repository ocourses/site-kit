// Quiz (js/quiz.js) : le modèle, puis la page dans un faux DOM, avec des questions fictives.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { bilan, demarreQuiz, estJuste, etatInitial, montreReponse, plusieurs, repond } from '../js/quiz.js';
import { chargeCorps, evenement, installeDom } from './aides/faux-dom.js';
import { installeKatex } from './aides/faux-katex.js';

const UNE = {
  nom: 'Une',
  texte: 'Combien vaut $a$ ?',
  choix: [
    { texte: 'zéro', pourquoi: 'Raison zéro.' },
    { texte: '$b$', lu: 'b', juste: true, pourquoi: 'Raison b.' },
  ],
  relire: { ancre: 'def-une', nom: 'la définition' },
};
const DEUX = {
  nom: 'Deux',
  texte: 'Lesquels ?',
  choix: [
    { texte: 'un', juste: true, pourquoi: 'Raison un.' },
    { texte: 'deux', juste: true, pourquoi: 'Raison deux.' },
    { texte: 'trois', pourquoi: 'Raison trois.' },
  ],
  relire: { ancre: 'thm-deux', nom: 'le théorème' },
};
const prend = (...k) => ({ ...etatInitial(), pris: new Set(k) });

// ---- Le modèle

test('seuls les choix justes, et tous, répondent à la question', () => {
  assert.deepEqual([plusieurs(UNE), plusieurs(DEUX)], [false, true]);
  assert.deepEqual([[], [0], [1], [0, 1]].map((k) => estJuste(UNE, new Set(k))), [false, false, true, false]);
  assert.deepEqual([[], [0], [0, 1], [0, 1, 2]].map((k) => estJuste(DEUX, new Set(k))), [false, false, true, false]);
});

test('une question trouvée après une erreur reste à revoir', () => {
  const apres = repond(UNE, prend(0));
  assert.deepEqual([apres.finie, apres.manquee, apres.verdict], [false, true, 'faux']);
  const enfin = repond(UNE, { ...apres, pris: new Set([1]) });
  assert.deepEqual([enfin.finie, enfin.manquee, enfin.verdict], [true, true, 'juste']);
});

test('le bilan range chaque question une seule fois', () => {
  const etats = [repond(UNE, prend(1)), montreReponse(etatInitial()), repond(UNE, prend(0)), etatInitial()];
  assert.deepEqual(bilan(etats), { reussies: [0], manquees: [1, 2], sautees: [3] });
});

// ---- La page

const PAGE = `<body><button id="recommencer">Recommencer</button>
  <main><ol id="etapes"></ol><section id="quiz"></section></main></body>`;

async function page({ langue = 'fr', questions = [UNE, DEUX], katex = true } = {}) {
  const document = installeDom();
  document.documentElement.lang = langue;
  chargeCorps(PAGE);
  if (katex) installeKatex();
  window.scrollTo = () => {};
  const demarre = demarreQuiz(questions, 'chapitre.html');
  if (!katex) document.head.querySelector('script').dispatchEvent(evenement('error'));
  await demarre;
  const quiz = document.getElementById('quiz');
  const bouton = (texte) => document.body.querySelectorAll('button').find((b) => b.textContent.includes(texte));
  return {
    document,
    quiz,
    bouton,
    clique: (texte) => bouton(texte).dispatchEvent(evenement('click')),
    choix: () => quiz.querySelectorAll('.choix-quiz'),
    choisit: (k) => quiz.querySelectorAll('.choix-quiz')[k].dispatchEvent(evenement('click')),
    verdict: () => quiz.querySelector('.verdict-quiz'),
    etapes: () => document.getElementById('etapes').children.map((li) => li.children[0]),
  };
}

test('la page s’ouvre sur la première question et signale qu’elle est prête', async () => {
  const p = await page();
  assert.equal(p.document.body.dataset.ok, '1');
  assert.equal(p.quiz.querySelector('h2').textContent, 'Question 1 sur 2');
  assert.ok(p.document.activeElement === p.quiz.querySelector('h2'));
  assert.deepEqual(p.etapes().map((b) => b.textContent), ['1. Une', '2. Deux', 'Bilan']);
  assert.deepEqual(p.etapes().map((b) => b.getAttribute('aria-current')), ['step', null, null]);
  assert.deepEqual(p.choix().map((b) => b.getAttribute('aria-label')), [null, 'b']);
  assert.equal(p.bouton('Vérifier'), undefined);
  assert.equal(p.bouton('Question suivante').hidden, true);
});

test('un seul choix juste : une erreur s’explique, on réessaie, la question reste à revoir', async () => {
  const p = await page();
  p.choisit(0);
  assert.equal(p.verdict().dataset.etat, 'faux');
  assert.match(p.verdict().textContent, /Raison zéro\.$/);
  assert.equal(p.choix()[0].dataset.etat, 'faux');
  assert.equal(p.bouton('Question suivante').hidden, true);
  p.choisit(1);
  assert.equal(p.verdict().dataset.etat, 'juste');
  assert.deepEqual(p.choix().map((b) => b.dataset.etat), [undefined, 'juste']);
  assert.equal(p.verdict().querySelector('a').getAttribute('href'), 'chapitre.html#def-une');
  assert.ok(p.document.activeElement === p.bouton('Question suivante'));
  assert.equal(p.etapes()[0].textContent, '↻ Une');
  assert.match(p.etapes()[0].getAttribute('aria-label'), /à revoir/);
  // Question finie : un clic de plus ne change rien.
  p.choisit(0);
  assert.equal(p.verdict().dataset.etat, 'juste');
});

test('plusieurs choix justes : on coche, on vérifie, une erreur ne dit pas lesquels sont justes', async () => {
  const p = await page();
  p.clique('2. Deux');
  assert.deepEqual(p.choix().map((b) => b.getAttribute('role')), ['checkbox', 'checkbox', 'checkbox']);
  p.clique('Vérifier');
  assert.equal(p.verdict().textContent, 'Cochez au moins un choix.');
  assert.equal(p.etapes()[1].textContent, '2. Deux'); // rien de coché n'est pas une erreur
  p.choisit(0);
  p.choisit(2);
  p.clique('Vérifier');
  assert.match(p.verdict().textContent, /Raison trois/);
  assert.doesNotMatch(p.verdict().textContent, /Raison un/);
  assert.deepEqual(p.choix().map((b) => b.dataset.etat), [undefined, undefined, undefined]);
  p.choisit(2);
  assert.deepEqual(p.choix().map((b) => b.getAttribute('aria-checked')), ['true', 'false', 'false']);
  p.choisit(1);
  p.clique('Vérifier');
  assert.equal(p.verdict().dataset.etat, 'juste');
  assert.match(p.verdict().textContent, /Raison un\..*Raison deux/);
  assert.equal(p.bouton('Vérifier').hidden, true);
});

test('le bilan : du premier coup, à revoir avec son lien, sans réponse ; Recommencer efface tout', async () => {
  const p = await page({ questions: [UNE, DEUX, { ...UNE, nom: 'Trois' }] });
  p.choisit(1);
  p.clique('Question suivante');
  p.clique('Voir la réponse');
  assert.equal(p.verdict().dataset.etat, 'montree');
  p.clique('Bilan');
  assert.match(p.quiz.textContent, /1 question sur 3/);
  assert.deepEqual(p.quiz.querySelectorAll('h3').map((h) => h.textContent), ['À revoir', 'Encore sans réponse']);
  assert.deepEqual(p.quiz.querySelectorAll('a').map((a) => a.getAttribute('href')), ['chapitre.html#thm-deux']);
  p.clique('Recommencer');
  assert.deepEqual(p.etapes().map((b) => b.textContent), ['1. Une', '2. Deux', '3. Trois', 'Bilan']);
  assert.equal(p.verdict().textContent, '');
});

test('tout juste du premier coup : le bilan le dit, sans liste', async () => {
  const p = await page({ questions: [UNE] });
  p.choisit(1);
  p.clique('Voir le bilan');
  assert.match(p.quiz.textContent, /Toutes les réponses étaient justes du premier coup/);
  assert.equal(p.quiz.querySelector('ul'), null);
});

test('une page en anglais a ses mots en anglais', async () => {
  const p = await page({ langue: 'en' });
  assert.equal(p.quiz.querySelector('h2').textContent, 'Question 1 of 2');
  p.choisit(0);
  assert.match(p.verdict().textContent, /That is not the answer/);
  p.clique('Summary');
  assert.match(p.quiz.textContent, /To review.*Read again: la définition.*Not answered yet.*neither saved nor sent/);
});

test('sans KaTeX, la page démarre et les formules restent en LaTeX', async () => {
  const p = await page({ katex: false });
  assert.equal(p.document.body.dataset.ok, '1');
  assert.match(p.quiz.querySelector('p').textContent, /Combien vaut a/);
});
