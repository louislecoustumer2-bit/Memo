# Wikipedis

Wikipedis est la base de fiches commune aux applications d’Ourodoris : des résumés sur des œuvres (livres, tableaux, films) et sur des personnes. Chaque application l’affiche à sa façon, sans la recopier.

| Fichier | Contenu | Variable |
| --- | --- | --- |
| `oeuvres.js` | 414 livres, 495 tableaux et 319 films : résumé, citations et leur sens, biographie, explication du tableau, repères et enseignements de certains livres, image | `window.artCatalogue` (clé : `l13`, `p1`, `c20`…) |
| `personnes.js` | Fiches biographiques (pour l’instant 10 philosophes) : biographie, ouvrages, concepts clés, héritage | `window.wkPersons` (clé : `philo-camus`…) |

Les titres et les auteurs des œuvres sont dans `artSeed`, dans `app.html`.

## Qui s’en sert

- **Artis** affiche les fiches des œuvres. Sous un livre dont l’auteur a une fiche dans `personnes.js`, la fiche de l’auteur suit celle du livre.
- **Memoris** montre chaque fiche (personnes, livres, tableaux) dans « Mes articles », comme une copie.
  - Tant qu’elle n’est pas modifiée, la copie suit les mises à jour de Wikipedis, même si elle est en favori.
  - Modifiée dans l’éditeur, elle devient ton article et ne change plus.
  - Une fiche retirée ne revient pas, sur aucun appareil.
  - Le filtre « Wikipedis » n’affiche que les fiches.

## Champs ajoutés aux livres

- `stats` : `{p: pages, h: heures de lecture, u: "117 chapitres", d: difficulté sur 5}`
- `idee` : l’idée du livre en une phrase
- `teach` : six enseignements `[titre, texte]`
- `tsrc` : la publication d’où viennent ces repères

Ces fiches sont reformulées en français à partir de publications sur X : « The intellectual codex » (ML_Philosophy) et « lessons from history’s greatest novels » (BookNote).

Ces fichiers sont générés : ne les modifie pas à la main, demande plutôt une mise à jour de la fiche.
