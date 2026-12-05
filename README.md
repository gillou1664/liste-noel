# Liste au Père Noël

Une lettre au Père Noël en ligne. La famille ouvre le lien, clique sur « Je l'offre ! »
et écrit son prénom : tout le monde voit en direct ce qui est déjà réservé.
Pas de compte, tout le monde peut tout modifier (ajouter, corriger, supprimer, libérer).

Site statique (GitHub Pages) + base partagée gratuite Firebase Realtime Database.

## Brancher la base partagée (une seule fois, ~5 min)

1. Aller sur https://console.firebase.google.com → **Créer un projet** (ex. `liste-noel`),
   Google Analytics inutile.
2. Menu **Créer → Realtime Database → Créer une base de données**, région `europe-west1`,
   démarrer en **mode verrouillé**.
3. Onglet **Règles** : remplacer le contenu par celui de `database.rules.json`, puis **Publier**.
4. Roue crantée **Paramètres du projet → Vos applications → icône `</>` (Web)**,
   nom au choix, sans Hosting. Firebase affiche un objet `firebaseConfig`.
5. Copier ses valeurs dans `config.js`, rubrique `firebase` (vérifier que `databaseURL` y est).

Ces valeurs ne sont pas secrètes : elles servent juste à trouver la base.
Ce sont les règles qui limitent ce qu'on peut y écrire.

Tant que `config.js` n'est pas rempli, le site tourne en **mode démo** :
les changements restent dans le navigateur.

## Changer la liste

- Depuis le site : bouton « Ajouter une idée », crayon ✏️ pour modifier ou supprimer.
- `LISTE_INITIALE` dans `config.js` ne sert qu'au tout premier chargement.
  Pour repartir de zéro l'an prochain : changer `listeId` (ex. `"noel2027"`).

## Anti-spoiler

En bas de la lettre, la case « C'est ma liste : cacher qui offre quoi » masque les
réservations sur l'appareil où elle est cochée.
