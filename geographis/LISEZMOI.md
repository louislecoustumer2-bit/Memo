# Géographis

La carte du monde des articles de Wikipedis. Chaque article est un point de couleur, selon sa sorte, à l’endroit qui lui correspond. Un pays touché affiche tous ses articles ; un article s’ouvre dans la page Wikipedis, par-dessus la carte.

| Fichier | Contenu |
| --- | --- |
| `index.html` | La page et son style |
| `carte.js` | La carte (dessin, gestes, regroupement des points), le panneau, la recherche |
| `donnees.js` | Généré : le lieu, le titre et l’image de chaque article, les noms des pays et des villes, les zones des animaux |
| `fond.json`, `fond-fin.json` | Générés : contours des pays et lacs, vue du monde et vue rapprochée (Natural Earth, domaine public, point de vue français) |

## Où est placé chaque article

- **Personne** : lieu de naissance (Wikidata). « Lieu incertain » ou « inconnu » est écrit quand c’est le cas.
- **Date, invention** : là où l’événement a eu lieu.
- **Animal** : centre de sa zone de vie, avec la zone dessinée ; région d’origine pour un chien.
- **Lieu** : à ses coordonnées (`lat`, `lon` dans `wikipedis/lieux.js`).
- **Livre, film** : là où se passe l’histoire ; sinon la ville natale de l’auteur, ou le lieu de tournage ou pays du film.
- **Tableau** : le musée qui le conserve ; sinon là où il a été peint.

## Adresses

- `geographis/#hist-mao` : un article (mêmes identifiants que Wikipedis)
- `geographis/#pays-CHN` : un pays (code à trois lettres)

## Ajouter des articles

Un nouvel article de Wikipedis n’apparaît sur la carte qu’après avoir régénéré `donnees.js`. Ne modifie pas les fichiers générés à la main.

## Trajets de vie

`geoData.trajets` : pour chaque personne, ses étapes marquantes après la naissance, dans l'ordre (`[lieu, latitude, longitude, année, ce qui s'y passe]`).
Toucher une personne dézoome la carte sur tout son trajet, dessine les flèches et liste les étapes dans le panneau.
Sources : `traj1.txt` à `traj3.txt` dans le dossier de fabrication (`id|Titre Wikipédia=Nom affiché:année:texte|…`), puis `traj.py` (coordonnées, contrôle de l'ordre et du lieu de décès avec Wikidata) et `gen.js`.
