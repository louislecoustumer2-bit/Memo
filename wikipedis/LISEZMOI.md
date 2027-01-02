# Wikipedis

Wikipedis est la base de fiches commune aux applications d’Ourodoris : des résumés sur des œuvres (livres, tableaux, films) et sur des personnes. Chaque application l’affiche à sa façon, sans la recopier.

| Fichier | Contenu | Variable |
| --- | --- | --- |
| `index.html` | La page Wikipedis (accueil d’Ourodoris → Wikipedis) : recherche, filtres, fiches, pages d’auteur | — |
| `oeuvres.js` | 414 livres, 495 tableaux et 319 films : résumé, citations et leur sens, biographie, explication du tableau, repères et enseignements de certains livres, image | `window.artCatalogue` (clé : `l13`, `p1`, `c20`…) et `window.wkIndex` (titre et auteur de chaque œuvre) |
| `personnes.js` | Fiches biographiques (974 philosophes, écrivains, peintres et personnages historiques) : biographie, ouvrages, concepts clés, héritage | `window.wkPersons` (clé : `philo-camus`…) |
| `fictifs.js` | 246 personnages fictifs (`fic-candide`…) et les 24 albums de Tintin (`l2001`…). Fabriqué par `scripts/fictifs/build.js` ; la carte de Géopolitis s’en sert aussi | `window.wkFictifs`, et les albums dans `artCatalogue` et `wkIndex` |
| `films.js` | 350 films (`c1001`…) ajoutés à `oeuvres.js` : tous ceux du Top 500 de Letterboxd (1er janvier 2027) qui n’avaient pas de fiche. Fabriqué par `scripts/films500/build.js` à partir des textes du même dossier, avec les titres d’`artSeed` dans `app.html` : modifier les textes, puis relancer | comme `oeuvres.js` |
| `philosophie.js` | 181 philosophes (`philo-hobbes`…) et 175 ouvrages de philosophie (`l1001`…) ajoutés aux deux fichiers ci-dessus. Fabriqué par `scripts/philosophie/build.js` à partir des textes du même dossier, avec les points de Géopolitis (`geographis/philosophie.js`) et les titres d’`artSeed` | complète `wkPersons`, `artCatalogue` et `wkIndex` |
| `questions.js`, `questions-regles.js` | La section « Questions » de chaque fiche : les cartes de Memoris en lien avec elle, lues dans le compte connecté et reliées sur l’appareil (aucune carte n’est écrite dans le dépôt). Règles générées, à ne pas modifier à la main | `window.wkMatch`, `window.wkQuestions`, `window.wkQRules` |
| `dates.js` | Les 356 grandes dates de l’histoire (France et monde) : contexte, suites, récit, dates clés, liens vers les personnes | `window.wkEvents` (clé : `ev-bastille`…) |
| `prix.js` | Les lauréats : 126 fiches (Nobel, médaille Fields, prix Pritzker), la raison du prix ajoutée à 21 fiches de `personnes.js`, et les étiquettes des noms sans fiche (« 2 Oscars Réalisateur »). À charger après `personnes.js` et `inventions.js` | complète `window.wkPersons` ; `window.wkPrix` (clé : le nom) |
| `empires.js` | 188 empires et civilisations : dates, cœur du pouvoir, naissance, apogée, fin, héritage, grandes figures | `window.wkEmpires` (clé : `emp-rome`…) |
| `inventions.js` | 50 inventions : grande photo, auteur, prix Nobel ou non, description, impact sur le futur, photos et vidéos YouTube lues sur place | `window.wkInventions` (clé : `inv-fusion`…) |

Les titres et les auteurs des œuvres viennent d’`artSeed`, dans `app.html` ; `wkIndex` en est la copie générée pour la page Wikipedis.

## Adresses

- `wikipedis/#l13` : un livre, `#p1` : un tableau, `#c20` : un film
- `wikipedis/#philo-camus` : une personne
- `wikipedis/#ev-bastille` : une date
- `wikipedis/#inv-fusion` : une invention
- `wikipedis/#emp-rome` : un empire ou une civilisation
- `wikipedis/#auteur/Vincent van Gogh` : la page d’un auteur (sa fiche s’il en a une, sinon la liste de ses œuvres)

## Qui s’en sert

- **La page Wikipedis** affiche toutes les fiches.
- **Les vidéos d’Artis** : le bouton W ouvre la page Wikipedis de l’auteur.
- **Artis** affiche les fiches des œuvres. Sous un livre dont l’auteur a une fiche dans `personnes.js`, la fiche de l’auteur suit celle du livre.
- **Memoris** montre chaque fiche (personnes, dates, livres, tableaux) dans « Mes articles », comme une copie.
  - Tant qu’elle n’est pas modifiée, la copie suit les mises à jour de Wikipedis, même si elle est en favori.
  - Modifiée dans l’éditeur, elle devient ton article et ne change plus.
  - Une fiche retirée ne revient pas, sur aucun appareil.
  - Le filtre « Wikipedis » n’affiche que les fiches.

## Notes et modifications personnelles

`notes.js` ajoute à chaque fiche une note (encadré en haut) et un bouton « Modifier » par section. Les fiches d’origine ne changent pas : les textes de l’utilisateur sont rangés à part, dans le navigateur (`wikipedis-mine-v1`) et dans son compte (table `app_state`, ligne `wikipedis`), puis posés par-dessus à l’affichage. Ils ne sont visibles que sur la page Wikipedis.

Chaque section est retrouvée par son titre d’origine : renommer un titre dans une fiche générée détache les modifications de cette section.

## Champs ajoutés aux livres

- `stats` : `{p: pages, h: heures de lecture, u: "117 chapitres", d: difficulté sur 5}`
- `idee` : l’idée du livre en une phrase
- `teach` : six enseignements `[titre, texte]`
- `tsrc` : la publication d’où viennent ces repères

Ces fiches sont reformulées en français à partir de publications sur X : « The intellectual codex » (ML_Philosophy) et « lessons from history’s greatest novels » (BookNote).

Ces fichiers sont générés : ne les modifie pas à la main, demande plutôt une mise à jour de la fiche.

- `lieux.js` : 40 lieux emblématiques du monde (`window.wkPlaces`, identifiants `lieu-*`), avec leur histoire ; affichés aussi dans Memoris et sur la carte Géopolitis.
- `plats.js` : 248 plats, desserts, cocktails et alcools du monde (`window.wkDishes`, identifiants `plat-*`) ; affichés aussi dans Memoris et sur la carte Géopolitis.
- `animaux.js` : les fiches d’animaux (`window.wkAnimals`, identifiants `an-*`), affichées aussi dans Memoris.

## Livres, tableaux et films associés (liens.js)

`liens.js` (œuvres, phrases, articles concernés), `liens-en.js` et `liens-es.js` sont générés par `wikipedis-liens/build.mjs` (fichiers du projet) : ne pas les modifier à la main. Wikipedis et Géopolitis les lisent tous les deux. Un lien vers un article qui n'existe pas encore reste caché, puis apparaît tout seul.

## Liens depuis les cartes de Memoris

`#reponse?q=…` (Wikipedis) et `#carte?q=…` (Géopolitis) portent la réponse de la carte et sa question (`ctx`, ou `question` pour les quiz). Le fragment ne quitte pas le navigateur.

1. La réponse est le titre exact, un autre titre ou un nom de famille : la fiche s’ouvre (`reponses.js`, `carte-liens.js`).
2. Sinon, le moteur de `questions.js` cherche les fiches citées dans la réponse, puis dans la question. Wikipedis en montre la liste ; Géopolitis ouvre la première, la personne avant son livre.
3. Sinon, Wikipédia (Wikipedis) ou la recherche (Géopolitis).
