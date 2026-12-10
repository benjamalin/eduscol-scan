// Thèmes et mots qui les signalent (texte normalisé : minuscules, sans accents).
// Partagé par scripts/build-themes.mjs. Les mots anglais servent pour les sujets d'Open Library.
(function (root) {
  const THEMES = {
    'Animaux': 'animal animaux chat chats chaton chien chiens loup loups renard ours lapin lapins souris oiseau oiseaux cochon cochons poule poules vache cheval chevaux elephant lion tigre crocodile singe grenouille canard baleine poisson poissons herisson taupe blaireau ane mouton chevre corbeau fourmi abeille dinosaure animals cat cats dog dogs fox bear rabbit mouse mice bird birds pig pigs horse',
    'Loup': 'loup loups louve wolf wolves',
    'Peur': 'peur peurs effraye effrayant terrifiant terreur cauchemar cauchemars angoisse frousse fear scary frightened',
    'Amitié': 'amitie ami amis amie amies copain copains copine friendship friends friend',
    'Famille': 'famille frere freres soeur soeurs pere mere papa maman parents fratrie bebe family brother sister father mother grandfather grandmother',
    'École': 'ecole maitresse maitre classe eleve eleves instituteur instit cartable school teacher',
    'Guerre': 'guerre guerres soldat soldats nazi nazis deportation bombardement war soldier soldiers',
    'Mort et deuil': 'mort mourir meurt deuil deces disparition death dying grief',
    'Nature': 'nature foret forets arbre arbres jardin montagne riviere saisons fleurs plante plantes forest tree trees garden',
    'Mer et îles': 'mer ocean bateau bateaux plage ile iles naufrage marin marins sea island ship boat',
    'Voyage et aventure': 'voyage voyages aventure aventures explorer expedition pirate pirates quete travel adventure adventures journey',
    'Différence et tolérance': 'different differente difference differences exclusion exclu racisme tolerance handicap moque moqueries rejet prejuges migrant migrants exil racism prejudice',
    'Humour': 'humour drole droles rire rigolo hilarant farce farces loufoque humor humorous funny',
    'Magie et merveilleux': 'magie magique fee fees sorciere sorcieres sorcier sortilege enchante enchantee genie merveilleux magic witch witches wizard fairy fairies',
    'Ogres, géants et monstres': 'ogre ogres ogresse monstre monstres geant geants geante troll trolls dragon dragons monster monsters giant giants',
    'Amour': 'amour amoureux amoureuse love',
    'Rois, princes et chevaliers': 'roi reine rois prince princes princesse princesses chevalier chevaliers chateau king queen princess knight knights',
    'Émotions et grandir': 'grandir emotion emotions colere tristesse chagrin jalousie jaloux timide timidite confiance solitude courage growing emotions',
    'Ruse': 'ruse ruses malin maligne piege tromper trickster',
    'Histoire et mémoire': 'shoah revolution esclavage esclave prehistoire memoire antiquite history slavery',
    'Rêve et imaginaire': 'reve reves rever imaginaire imagination songe dream dreams',
    'Livres et lecture': 'lire lecture lecteur lectrice bibliotheque reading library',
    'Nuit et sommeil': 'nuit dormir sommeil coucher lune night sleep bedtime moon',
    'Nourriture': 'manger mange gourmand gourmande repas soupe gateau faim festin cuisine dejeuner food hungry eat',
    'Musique et arts': 'musique musicien chanson chansons peintre peinture dessin dessiner artiste opera music painter art'
  };
  const RX = Object.fromEntries(Object.entries(THEMES).map(([k, v]) => [k, new RegExp(`\\b(${v.split(' ').join('|')})\\b`, 'g')]));
  // Renvoie les thèmes d'un texte normalisé, avec un score (nombre d'occurrences)
  function score(text) {
    const out = {};
    for (const [k, rx] of Object.entries(RX)) { const m = text.match(rx); if (m) out[k] = m.length; }
    return out;
  }
  const api = { THEMES, score };
  if (typeof module !== 'undefined') module.exports = api; else root.T = api;
})(this);
