# Instructions pour les agents

Langue de ce dépôt : français.

Lire d'abord les règles communes aux dépôts de l'auteur : https://github.com/ocots/agent-rules/blob/v0.7.0/RULES.md. Elles ne sont pas ici en sous-module, à la différence des autres dépôts : un cours publie `site/socle/` avec `publish-tool`, qui refuse un sous-module non initialisé ; ses mises à jour demanderaient partout une initialisation récursive.

- **Le socle ne connaît aucun cours** : ce qui distingue un cours est dans son `site.config.js`.
- **Pas d'étape de construction** : le navigateur lit les fichiers tels quels.
- **Un test du socle ne dépend d'aucun fichier d'un cours** : il est publié avec lui et tourne aussi côté étudiant.
- **Avant de pousser** : `npm test` et `npm run test:outils`.
- **Un module, une classe CSS, un modèle est un contrat** avec les cours qui l'utilisent : en retirer ou en renommer un est un changement majeur.
- La version de `package.json` change dans la PR de version, avec la section du CHANGELOG.
