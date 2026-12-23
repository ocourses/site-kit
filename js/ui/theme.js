// Couleurs lues dans les variables CSS, pour suivre les modes clair et sombre.

export function couleurs() {
  const s = getComputedStyle(document.documentElement);
  const v = (nom) => s.getPropertyValue(nom).trim();
  return {
    fond: v('--fond-carte'),
    trait: v('--texte'),
    discret: v('--discret'),
    grille: v('--grille'),
    accent: v('--accent'),
    perturbation: v('--perturbation'),
    observateur: v('--observateur'),
    observateurZone: v('--observateur-zone'),
    zone: v('--zone-stable'),
    zone2: v('--zone-2'),
    zone3: v('--zone-3'),
    alerte: v('--alerte'),
    equilibre: v('--equilibre'),
    series: [1, 2, 3, 4].map((k) => v(`--serie-${k}`)),
  };
}

// Appelle `rappel` quand les couleurs changent : le réglage du système, ou une classe
// posée sur <html> (le choix du lecteur, sur un site qui en offre un : `dark`).
export function surChangementTheme(rappel) {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', rappel);
  if (typeof MutationObserver === 'undefined') return; // sous Node
  new MutationObserver(rappel).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
}
