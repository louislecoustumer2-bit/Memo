# Géopolitis

La carte du monde des articles de Wikipedis (appelée Géographis jusqu’en décembre 2026 : l’adresse `geographis/` n’a pas changé). Chaque article est un point de couleur, selon sa sorte, à l’endroit qui lui correspond. Un pays touché affiche tous ses articles ; un article s’ouvre dans la page Wikipedis, par-dessus la carte.

| Fichier | Contenu |
| --- | --- |
| `index.html` | La page et son style |
| `carte.js` | La carte (dessin, gestes, regroupement des points), le panneau, la recherche |
| `donnees.js` | Généré : le lieu, le titre et l’image de chaque article, les noms des pays et des villes, les zones des animaux |
| `fond.json`, `fond-fin.json` | Générés : contours des pays et lacs, vue du monde et vue rapprochée (Natural Earth, domaine public, point de vue français) |
| `empires.json`, `epoque-*.json`, `reperes.json` | Générés : territoires de la carte Histoire, cartes des cinq époques, villes anciennes, routes et glaciers (voir `empires-source/LICENCE.md`, GPL-3) |
| `textes-en.js`, `textes-es.js` | Générés : textes de la carte en anglais et en espagnol, chargés seulement dans ces langues |

## Cinq cartes

Monde (tout, sans filtre), Histoire (personnages, monuments, dates, inventions, avec le curseur du temps et les cinq époques), Nature (lieux naturels, animaux, plantes), Culture (plats, boissons, danses, traditions, tableaux, artistes, musiciens, écrivains), et HS (deux boutons : livres, et affaires criminelles, résolues ou non, avec deux logos). Les films restent dans Wikipedis mais ne sont pas sur la carte.

## Où est placé chaque article

- **Personne** : lieu de naissance (Wikidata). « Lieu incertain » ou « inconnu » est écrit quand c’est le cas.
- **Date, invention** : là où l’événement a eu lieu.
- **Animal** : centre de sa zone de vie, avec la zone dessinée ; région d’origine pour un chien.
- **Lieu** : à ses coordonnées (`lat`, `lon` dans `wikipedis/lieux.js`).
- **Livre** : la ville où l’auteur l’a écrit (« lieu probable » quand ce n’est pas établi). Le toucher montre ses personnages ; toucher un personnage ouvre sa fiche et son trajet.
- **Personnage fictif** : là où commence son histoire ; visible seulement depuis son livre, ou par la recherche.
- **Tableau** : là où il a été peint ; son musée est indiqué dans le panneau.

## Livres et personnages fictifs

`fictifs.js` est fabriqué par `scripts/fictifs/build.js` : `livres.txt` (ville d’écriture), `c1.txt` à `c4.txt` (personnages et leurs étapes), `tintin.txt` (un parcours par album). Les textes sont dans `../wikipedis/fictifs.js`, partagé avec Wikipedis. `geoData.heros` donne les personnages d’un livre, `geoData.scene` garde l’ancien point (lieu de l’histoire) pour les questions du jeu.

## Adresses

- `geographis/#hist-mao` : un article (mêmes identifiants que Wikipedis)
- `geographis/#pays-CHN` : un pays (code à trois lettres)
- `geographis/#histoire`, `#nature`, `#culture` : une carte ; `#histoire-1530` : une date
- `geographis/#antiquite-117`, `#prehistoire--20000` : une époque à une date

## Ajouter des articles

Un nouvel article de Wikipedis n’apparaît sur la carte qu’après avoir régénéré `donnees.js`, puis `textes-en.js` et `textes-es.js`. Ne modifie pas les fichiers générés à la main.

## Trajets de vie

`geoData.trajets` : pour chaque personne, ses étapes marquantes après la naissance, dans l'ordre (`[lieu, latitude, longitude, année, ce qui s'y passe]`).
Toucher une personne dézoome la carte sur tout son trajet, dessine les flèches et liste les étapes dans le panneau.
Sources : `traj1.txt` à `traj3.txt` dans le dossier de fabrication (`id|Titre Wikipédia=Nom affiché:année:texte|…`), puis `traj.py` (coordonnées, contrôle de l'ordre et du lieu de décès avec Wikidata) et `gen.js`.
