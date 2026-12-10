# Bouquinerie Eduscol

Appli web installable sur Android. Elle scanne le code-barres d'un livre et indique s'il fait partie des listes de référence Eduscol 2018 : cycle 2 et cycle 3 (CM1-CM2), soit 611 titres. Elle suit aussi vos achats, visite par visite, et peut les sauvegarder dans un Google Sheet.

Adresse : https://benjamalin.github.io/eduscol-scan/

## Installation sur le téléphone

1. Ouvrez l'adresse dans **Chrome** sur Android.
2. Ouvrez le menu ⋮ et choisissez **Installer l'application** (ou **Ajouter à l'écran d'accueil**).
3. Onglet **Réglages** : en wifi, touchez **Lancer la préparation** en gardant l'écran allumé. Comptez quelques minutes.

## En bouquinerie

- **Commencer une visite** (en haut), avec le lieu si vous voulez.
- Scannez. Si le livre est dans la liste, un tampon jaune s'affiche. Touchez **Je l'achète** pour le noter.
- Si vous avez déjà le livre, l'appli l'indique (« Vous l'avez déjà », avec la visite où vous l'avez acheté) et vibre plus longtemps.
- L'onglet **Mes livres** montre tous vos livres, rangés par visite, avec votre avancement sur chaque cycle.
- Les livres que vous aviez avant l'appli se marquent dans l'onglet **Listes**, avec le bouton **Je l'ai déjà**.

## Sauvegarde dans Google Sheets (une seule fois)

1. Sur Google Drive, créez un Google Sheet vide, par exemple « Mes livres Eduscol ».
2. Dans ce Sheet, ouvrez **Extensions > Apps Script**. Effacez le contenu et collez le code du fichier `sheet-script.gs`, aussi accessible depuis l'appli : Réglages > Copier le code du script.
3. À la ligne `const KEY = 'changez-moi';`, remplacez `changez-moi` par une clé de votre choix, par exemple `bouquins2026`. Enregistrez avec l'icône disquette.
4. Cliquez sur **Déployer > Nouveau déploiement**. Avec la roue dentée, choisissez le type **Application Web**.
   - Exécuter en tant que : **moi**
   - Qui a accès : **Tout le monde**
   - Cliquez sur **Déployer** et autorisez l'accès à votre compte. Si Google affiche « Application non validée », cliquez sur **Paramètres avancés**, puis sur **Accéder à… (non sécurisé)** : c'est votre propre script.
5. Copiez l'**URL de l'application Web** (elle se termine par `/exec`).
6. Dans l'appli, onglet **Réglages** : collez l'URL et la clé, puis touchez **Enregistrer et tester**.

Un onglet « Achats » se crée alors dans le Sheet, avec une ligne par livre : date, visite, ISBN, titre, auteur, cycle, catégorie et niveau. Les achats faits hors ligne partent automatiquement au retour du réseau. Sur un autre téléphone, saisissez la même URL et la même clé, puis touchez **Récupérer depuis le Sheet**.

La clé empêche un inconnu d'écrire dans votre Sheet. Ne partagez ni l'URL ni la clé.
