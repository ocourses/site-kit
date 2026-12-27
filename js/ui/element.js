// Un élément en une ligne : el('p', { class: 'note', texte: 'soit $x$', onclick }, enfant…).
// `texte` a des formules $…$ et du gras **…** ; `on…` pose un écouteur ; un attribut `false`,
// `null` ou `undefined` n’est pas posé, `true` l’est sans valeur.

import { rendTexte } from './katex.js';

export function el(balise, attributs = {}, ...enfants) {
  const e = document.createElement(balise);
  for (const [k, v] of Object.entries(attributs)) {
    if (k === 'texte') rendTexte(e, v);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...enfants);
  return e;
}
