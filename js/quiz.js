// Quiz (page d’un cours) : une question à la fois, puis le bilan. `demarreQuiz(questions,
// chapitre)` remplit `#etapes` et `#quiz`, et branche `#recommencer` ; la page lie css/quiz.css
// (modèle : examples/minimal/quiz.html). Un seul choix juste répond au clic, plusieurs se
// cochent puis se vérifient ; après une erreur, on réessaie ou on voit la réponse. Rien n’est
// noté, enregistré ni envoyé.
//
// Une fois la page remplie, `<body>` porte `data-ok="1"`. Les autres exports sont le modèle,
// sans page : ils servent aux tests.

import { el } from './ui/element.js';
import { chargeKatex, rendStatique } from './ui/katex.js';
import { dit } from './ui/langue.js';

const $ = (id) => document.getElementById(id);

// ---- Le modèle, sans page
export const plusieurs = (question) => question.choix.filter((c) => c.juste).length > 1;
export const estJuste = (question, pris) => question.choix.every((c, i) => Boolean(c.juste) === pris.has(i));

// L'état d'une question. `manquee` : une erreur, ou la réponse demandée, avant de trouver.
export const etatInitial = () => ({ pris: new Set(), finie: false, manquee: false, verdict: null });

export function repond(question, etat) {
  const juste = estJuste(question, etat.pris);
  return { ...etat, finie: juste, manquee: etat.manquee || !juste, verdict: juste ? 'juste' : 'faux' };
}

export const montreReponse = (etat) => ({ ...etat, finie: true, manquee: true, verdict: 'montree' });

// Ce que dit le bilan : les questions justes du premier coup, les manquées, celles sans réponse.
export function bilan(etats) {
  const rangs = (garde) => etats.flatMap((e, i) => (garde(e) ? [i] : []));
  return {
    reussies: rangs((e) => e.finie && !e.manquee),
    manquees: rangs((e) => e.manquee),
    sautees: rangs((e) => !e.finie && !e.manquee),
  };
}

// ---- La page
// `questions` : [{ nom, texte, choix: [{ texte, lu, juste, pourquoi }], relire: { ancre, nom } }],
// textes avec formules $…$ et gras **…** ; `lu` est le nom que dit un lecteur d’écran, à donner
// quand `texte` a une formule. `chapitre` : l’adresse où mène « À relire », sans l’ancre.
export async function demarreQuiz(questions, chapitre) {
  let etats = questions.map(etatInitial);
  let ici = 0; // questions.length : le bilan

  const lien = ({ ancre, nom }) => el('a', { href: `${chapitre}#${ancre}`, target: '_top' }, nom);

  const deuxPoints = dit(' :', ':');

  function etapes() {
    const signe = (e, i) => (e.manquee ? '↻' : e.finie ? '✓' : `${i + 1}.`);
    const suffixe = (e) => (e.manquee ? dit(' (à revoir)', ' (to review)') : e.finie ? dit(' (juste)', ' (right)') : '');
    $('etapes').replaceChildren(
      ...questions.map((q, i) => el('li', { class: etats[i].manquee ? 'manque' : etats[i].finie ? 'gagne' : '' },
        el('button', { type: 'button', 'aria-current': i === ici ? 'step' : false, 'aria-label': `Question ${i + 1}${deuxPoints} ${q.nom}${suffixe(etats[i])}`, onclick: () => va(i) }, `${signe(etats[i], i)} ${q.nom}`))),
      el('li', {}, el('button', { type: 'button', 'aria-current': ici === questions.length ? 'step' : false, onclick: () => va(questions.length) }, dit('Bilan', 'Summary'))),
    );
  }

  function va(i) {
    ici = i;
    etapes();
    $('quiz').replaceChildren(...(i === questions.length ? pageBilan() : pageQuestion(i)));
    $('quiz').querySelector('h2').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function pageQuestion(i) {
    const q = questions[i];
    const multiple = plusieurs(q);
    const boutons = q.choix.map((c, k) => el('button', { type: 'button', class: 'choix-quiz', role: multiple ? 'checkbox' : false, 'aria-label': c.lu, onclick: () => choisit(k) }, el('span', { texte: c.texte })));
    const verdict = el('div', { class: 'verdict-quiz', role: 'status' });
    const verifie = multiple && el('button', { type: 'button', class: 'principal', onclick: () => juge() }, dit('Vérifier', 'Check'));
    const voir = el('button', { type: 'button', onclick: () => { etats[i] = montreReponse(etats[i]); montre(true); } }, dit('Voir la réponse', 'Show the answer'));
    const suite = el('button', { type: 'button', class: 'principal', onclick: () => va(i + 1) }, i + 1 < questions.length ? dit('Question suivante →', 'Next question →') : dit('Voir le bilan →', 'See the summary →'));

    function choisit(k) {
      if (etats[i].finie) return;
      const pris = new Set(multiple ? etats[i].pris : []);
      if (!pris.delete(k)) pris.add(k);
      etats[i] = { ...etats[i], pris, verdict: null };
      if (multiple) montre(); else juge();
    }

    function juge() {
      if (!etats[i].pris.size) { // rien de coché : ce n'est pas une erreur
        verdict.dataset.etat = '';
        verdict.replaceChildren(el('p', {}, dit('Cochez au moins un choix.', 'Tick at least one choice.')));
        return;
      }
      etats[i] = repond(q, etats[i]);
      montre(etats[i].finie);
    }

    // l'état de la question, tel qu'on le retrouve aussi en y revenant
    function montre(versSuite = false) {
      const { pris, finie, verdict: v } = etats[i];
      boutons.forEach((b, k) => {
        const etat = finie && q.choix[k].juste ? 'juste' : v && !multiple && pris.has(k) ? 'faux' : null;
        if (etat) b.dataset.etat = etat; else delete b.dataset.etat;
        if (multiple) b.setAttribute('aria-checked', String(pris.has(k)));
        b.setAttribute('aria-disabled', String(finie));
      });
      const phrase = {
        juste: dit('**C’est juste.**', '**Correct.**'),
        faux: multiple ? dit('**Pas encore :** les choix cochés ne sont pas exactement les bons.', '**Not yet:** the ticked choices are not exactly the right ones.') : dit('**Ce n’est pas cette réponse.** On peut réessayer, ou voir la réponse.', '**That is not the answer.** You can try again, or see the answer.'),
        montree: dit('**La réponse :**', '**The answer:**'),
      }[v];
      // une erreur explique les choix pris ; la fin explique aussi les bons
      const expliques = v ? q.choix.filter((c, k) => (finie && c.juste) || pris.has(k)) : [];
      // plusieurs choix pris et faux : dire lesquels sont justes donnerait la réponse, on n'explique que l'erreur
      const dits = finie || !multiple ? expliques : expliques.filter((c) => !c.juste);
      verdict.dataset.etat = v ?? '';
      verdict.replaceChildren(
        ...(phrase ? [el('p', { texte: phrase })] : []),
        ...dits.map((c) => (dits.length > 1 || multiple ? el('p', { texte: `**${c.texte}** ${c.pourquoi}` }) : el('p', { texte: c.pourquoi }))),
        ...(finie ? [el('p', {}, dit('À relire : ', 'Read again: '), lien(q.relire), '.')] : []),
      );
      if (verifie) verifie.hidden = finie;
      voir.hidden = finie;
      suite.hidden = !finie;
      if (versSuite) suite.focus({ preventScroll: true });
      etapes();
    }

    montre();
    return [
      el('h2', { tabindex: '-1', texte: `Question ${i + 1} ${dit('sur', 'of')} ${questions.length}` }),
      el('p', { texte: q.texte }),
      ...(multiple ? [el('p', { class: 'consigne-quiz' }, dit('Plusieurs réponses sont justes.', 'Several answers are right.'))] : []),
      el('div', { class: 'liste-quiz', role: 'group', 'aria-label': dit('Les choix', 'The choices') }, ...boutons),
      verdict,
      el('div', { class: 'suite-quiz' }, ...(verifie ? [verifie] : []), voir, suite),
    ];
  }

  function pageBilan() {
    const { reussies, manquees, sautees } = bilan(etats);
    const n = questions.length;
    const liste = (rangs, avecLien) => el('ul', { class: 'bilan-quiz' }, ...rangs.map((i) => el('li', {},
      el('button', { type: 'button', class: 'bouton-lien', onclick: () => va(i) }, `Question ${i + 1}${deuxPoints} ${questions[i].nom}`),
      ...(avecLien ? [dit(' À relire : ', ' Read again: '), lien(questions[i].relire), '.'] : []))));
    return [
      el('h2', { tabindex: '-1' }, dit('Bilan', 'Summary')),
      ...(reussies.length === n ? [el('p', {}, dit('Toutes les réponses étaient justes du premier coup.', 'All the answers were right at the first try.'))]
        : reussies.length ? [el('p', {}, `${dit('Du premier coup :', 'At the first try:')} ${reussies.length} question${reussies.length > 1 ? 's' : ''} ${dit('sur', 'of')} ${n}.`)] : []),
      ...(manquees.length ? [el('h3', {}, dit('À revoir', 'To review')), liste(manquees, true)] : []),
      ...(sautees.length ? [el('h3', {}, dit('Encore sans réponse', 'Not answered yet')), liste(sautees, false)] : []),
      el('p', { class: 'consigne-quiz' }, dit('Ce bilan n’est ni enregistré ni envoyé.', 'This summary is neither saved nor sent.')),
    ];
  }

  // Sans le CDN de KaTeX, les formules restent en LaTeX : la page marche quand même.
  await chargeKatex().catch(() => {});
  rendStatique(document.body);
  $('recommencer').addEventListener('click', () => { etats = questions.map(etatInitial); va(0); });
  va(0);
  document.body.dataset.ok = '1';
}
