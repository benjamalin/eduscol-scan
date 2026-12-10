# Bouquinerie Eduscol

Appli web installable sur Android. Elle scanne le code-barres d'un livre et indique s'il fait partie des listes de référence Eduscol 2018 : cycle 2 et cycle 3 (CM1-CM2), soit 611 titres.

## Mise en ligne gratuite (GitHub Pages, une seule fois)

La caméra et le mode hors ligne ne marchent qu'avec une adresse https. Il faut donc mettre les fichiers en ligne.

1. Créez un compte sur github.com, puis un nouveau dépôt public, par exemple `eduscol-scan`.
2. Dans le dépôt, choisissez **Add file > Upload files**. Glissez-y **tous les fichiers de ce dossier** (index.html, sw.js, match.js, data.json, manifest.webmanifest, zxing.min.js, icon-192.png, icon-512.png), puis cliquez sur **Commit changes**.
3. Allez dans **Settings > Pages**. Sous « Branch », choisissez `main` et `/ (root)`, puis cliquez sur **Save**.
4. Une à deux minutes plus tard, l'appli est disponible à l'adresse `https://VOTRE-NOM.github.io/eduscol-scan/`.

## Installation sur le téléphone

1. Ouvrez cette adresse dans **Chrome** sur Android.
2. Ouvrez le menu ⋮ et choisissez **Ajouter à l'écran d'accueil** (ou **Installer l'application**).
3. Ouvrez l'appli et allez dans l'onglet **Hors ligne**. Touchez **Lancer la préparation** en wifi, en gardant l'écran allumé. Comptez 10 à 15 minutes.

Ensuite, l'appli marche sans réseau : scannez le code-barres au dos du livre.

## Bon à savoir

- **Écran vert « Dans la liste »** : le livre est dans la liste, avec son cycle, sa catégorie et son niveau de difficulté (1 à 3).
- **Hors ligne, ISBN inconnu** : l'appli signale « probablement hors liste » et revérifie l'ISBN en ligne dès que le réseau revient.
- **Un livre de la liste n'est pas reconnu ?** Dans la fiche du scan, touchez « C'est pourtant un titre de la liste… », puis choisissez le bon titre. L'ISBN est mémorisé.
- Les données (ISBN, scans) restent sur le téléphone. Si vous videz les données de Chrome, il faudra relancer la préparation.
- Livres anciens sans code-barres : tapez l'ISBN à 10 chiffres imprimé au verso de la page de titre.
