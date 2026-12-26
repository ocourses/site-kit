// Langue de la page (`<html lang>`) : l'écriture des nombres et les mots des composants.
// Le français par défaut, aussi hors d'un navigateur ; l'anglais pour une page `en`. Elle
// est relue à chaque appel : aucun ordre de chargement à respecter.
export const anglais = () => /^en\b/i.test(globalThis.document?.documentElement?.lang ?? '');

// Le texte de la page, parmi deux : dit('Zoomer', 'Zoom in').
export const dit = (fr, en) => (anglais() ? en : fr);

// Un nombre écrit avec un point décimal, dans l'écriture de la langue : pour un texte
// (0,5 ou 0.5) et pour une formule LaTeX (0{,}5 ou 0.5).
export const decimales = (s) => (anglais() ? s : s.replace('.', ','));
export const decimalesLatex = (s) => (anglais() ? s : s.replace('.', '{,}'));
