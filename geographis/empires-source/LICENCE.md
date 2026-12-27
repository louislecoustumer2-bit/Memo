# Empires de Géographis

`geographis/empires.json` contient les territoires montrés par le curseur de la carte Histoire.
Les contours viennent de [historical-basemaps](https://github.com/aourednik/historical-basemaps) d'André Ourednik, sous licence **GNU GPL v3** ; ce fichier dérivé est donc distribué sous la même licence.

Modifications (26 décembre 2026) : choix de 311 empires et pays, noms en français, anglais et espagnol, dates de début et de fin, contours simplifiés ; une trentaine de territoires absents des données d'origine sont dessinés à la main (`dessins.txt`).

Sources : `empires.txt` (liste), `dessins.txt` (contours dessinés), `emp.py` (fabrication, avec les fichiers `world_*.geojson` d'origine dans `w/`).
Texte de la licence : https://www.gnu.org/licenses/gpl-3.0.html

## Cartes par époque (27 décembre 2026)

`geographis/epoque-*.json` : mêmes données d'origine et même licence, avec des contours plus fins et les peuples, cultures, petits États et colonies présents dans les cartes d'origine, nommés en trois langues dans `noms-epoques.txt`. Fabrication : `lnoms.py`, puis `epo.py`.
`geographis/reperes.json` : villes et sites anciens, routes, migrations, glaciers et terres émergées, saisis à la main dans `reperes.txt` (tracés schématiques). Fabrication : `rep.py`.
