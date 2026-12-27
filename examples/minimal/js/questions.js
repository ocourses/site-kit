// Les questions du quiz : des données, que `demarreQuiz` met en page.
export const QUESTIONS = [
  {
    nom: 'Pente',
    texte: 'Quelle est la pente de la droite $y = 2x + 1$ ?',
    choix: [
      { texte: '$1$', lu: '1', pourquoi: 'C’est l’ordonnée à l’origine.' },
      { texte: '$2$', lu: '2', juste: true, pourquoi: 'Quand $x$ augmente de $1$, $y$ augmente de $2$.' },
    ],
    relire: { ancre: 'illustration-droite', nom: 'la droite' },
  },
  {
    nom: 'Points',
    texte: 'Quels points sont sur cette droite ?',
    choix: [
      { texte: '$(0, 1)$', lu: 'zéro, un', juste: true, pourquoi: 'On a $2 \\times 0 + 1 = 1$.' },
      { texte: '$(1, 3)$', lu: 'un, trois', juste: true, pourquoi: 'On a $2 \\times 1 + 1 = 3$.' },
      { texte: '$(2, 4)$', lu: 'deux, quatre', pourquoi: 'On a $2 \\times 2 + 1 = 5$, et non $4$.' },
    ],
    relire: { ancre: 'illustration-droite', nom: 'la droite' },
  },
];
