// Complément commun aux deux catalogues générés. Coordonnées en longitude, latitude.
(() => {
  const id = 'an-polatouche-de-siberie';
  const title = 'Le polatouche de Sibérie';
  const lieu = 'De la Finlande et de l’Estonie à la Sibérie, à la péninsule coréenne et à Hokkaidō';
  const photo = 'https://upload.wikimedia.org/wikipedia/commons/9/97/Liito-orava5.jpg';
  const zones = [
    [[21,60],[22,64],[26,66],[31,65],[36,63],[44,65],[58,66],[68,65],[84,66],[99,65],[116,67],[132,66],[151,64],[165,65],[159,60],[146,59],[139,55],[141,50],[136,44],[130,42],[129,35],[127,35],[125,40],[122,42],[116,41],[120,48],[106,49],[98,51],[89,49],[82,51],[77,55],[66,55],[56,52],[46,54],[36,55],[30,58],[27,59],[29,60]],
    [[26,59.5],[28.2,59.5],[27.5,58.8],[26,59]],
    [[142,54],[144,53],[143,46],[142,47]],
    [[140,42],[142,45.5],[145.6,43.5],[143,42],[141,41.5]]
  ];
  const g = window.geoData;
  if (g && !g.articles.some(a => a[0] === id)) {
    // Klaukkala, en Finlande, lieu de la photographie.
    g.articles.push([id,'animal',title,'Mammifère · Sciuridés',60.38,24.75,lieu,'CHN EST FIN JPN KOR MNG PRK RUS',photo]);
    g.zones[id] = zones;
  }
  if (!window.wkAnimals || window.wkAnimals[id]) return;
  window.wkAnimals[id] = {
    title, lieu, sci:'Pteromys volans', classe:'Mammifère', fam:'Sciuridés',
    taille:'12 à 23 cm hors queue, 95 à 200 g',
    menu:'Feuilles, bourgeons et chatons de bouleau et d’aulne',
    statut:'Préoccupation mineure à l’échelle mondiale',
    img:{v:photo, cap:'Un polatouche à Klaukkala, en Finlande. Photo de M.K, CC BY-SA 3.0.', src:'https://commons.wikimedia.org/wiki/File:Liito-orava5.jpg'},
    near:['an-castor','an-glouton','an-elan'],
    zone:{m:'t',p:zones.map(ring => ring.map(([lon,lat]) => [lon+180,84-lat].join(',')).join(' '))},
    blocks:[
      {t:'h',x:'Un écureuil qui plane'},
      {t:'p',x:'Au crépuscule, une petite silhouette grise se détache d’un tronc et traverse une trouée de la forêt. Le polatouche de Sibérie vient de sauter. En écartant les pattes, il tend de chaque côté du corps un pli de peau qui relie le poignet à la cheville. Cette membrane, le patagium, lui permet de planer sur plusieurs dizaines de mètres. Sa longue queue aplatie l’aide à diriger sa course jusqu’au tronc suivant.'},
      {t:'p',x:'Au repos, la membrane se replie le long des flancs. On remarque alors surtout ses grands yeux noirs, bien adaptés à la faible lumière, et le contraste entre son dos gris et son ventre blanc.'},
      {t:'h',x:'Un tremble pour abri, des épicéas pour couvert'},
      {t:'p',x:'En Finlande, le polatouche s’installe volontiers dans une ancienne loge de pic creusée dans un gros tremble. Les épicéas voisins lui offrent un couvert dense. Au printemps, la femelle y élève souvent deux ou trois petits. Une seconde portée est possible en été.'},
      {t:'p',x:'L’été, il prélève surtout des feuilles. Quand les arbres se dénudent, il se nourrit notamment de chatons, les grappes de fleurs des aulnes et des bouleaux. Il peut en mettre en réserve dans une cavité. Même au cœur de l’hiver, il reste actif, mais sort moins souvent de son abri.'},
      {t:'h',x:'La forêt vue à hauteur de branche'},
      {t:'p',x:'La carte donne une idée de l’étendue de son aire à travers le nord de l’Eurasie. À l’extrémité orientale, il vit notamment sur l’île japonaise de Hokkaidō. À l’ouest, la Finlande et l’Estonie abritent les populations de l’Union européenne.'},
      {t:'p',x:'À l’échelle d’un bois, la distance entre deux arbres compte autant que leur présence. Si une coupe ouvre une trouée trop large pour être franchie en planant, un vieux tremble peut se retrouver isolé des arbres nourriciers. Conserver des passages boisés entre les sites de nidification et les zones d’alimentation aide le polatouche à circuler.'},
      {t:'h',x:'Pour aller plus loin'},
      {t:'ln',k:'web',v:'https://animaldiversity.org/accounts/Pteromys_volans/',x:'Université du Michigan · Pteromys volans'},
      {t:'ln',k:'web',v:'https://julkaisut.metsa.fi/wp-content/uploads/sites/2/2025/09/liito_orava_life_after_life_eng.pdf',x:'Metsähallitus · Conservation en Finlande et en Estonie (PDF)'},
      {t:'ln',k:'web',v:'https://creativecommons.org/licenses/by-sa/3.0/',x:'Licence de la photographie'}
    ]
  };
})();
