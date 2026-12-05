// ─────────────────────────────────────────────────────────────
//  Réglages de la liste. C'est le seul fichier à modifier.
// ─────────────────────────────────────────────────────────────

export const CONFIG = {
  // Prénom affiché en haut de la lettre
  prenom: "Gilles",

  // Identifiant de la liste dans la base (changer pour faire une autre liste, ex. "noel2027")
  listeId: "noel2026",

  // Colle ici la configuration de ton projet Firebase
  // (console Firebase > Paramètres du projet > Vos applications > Config).
  // Tant que c'est vide, le site tourne en « mode démo » : les clics ne sont
  // enregistrés que dans ton navigateur, personne d'autre ne les voit.
  firebase: {
    apiKey: "AIzaSyASpDA9fhUDCTFlAb3yJB3LzGk_S4n4aHI",

    authDomain: "liste-papa-noel-2026.firebaseapp.com",

    databaseURL: "https://liste-papa-noel-2026-default-rtdb.europe-west1.firebasedatabase.app",

    projectId: "liste-papa-noel-2026",

    storageBucket: "liste-papa-noel-2026.firebasestorage.app",

    messagingSenderId: "471417716704",

    appId: "1:471417716704:web:48a8e1818a43690690f585",

    measurementId: "G-6DKYK2Z4RB"

  },
};

// Liste de départ : écrite dans la base la toute première fois seulement.
// Ensuite, tout se modifie directement depuis le site.
export const LISTE_INITIALE = [
  {
    titre: "Kill Team : Armageddon",
    detail: "",
    image: "img/kill-team-armageddon.webp",
    offertPar: "(déjà acheté)",
  },
  {
    titre: "Berserk — Édition Prestige, tomes 1 et 2",
    detail: "Kentaro Miura, Glénat",
    image: "img/berserk-prestige-1-2.webp",
    prix: 52.8,
    offertPar: "(déjà acheté)",
  },
  {
    titre: "Les Cités des Anciens — L'intégrale 1",
    detail: "Robin Hobb, J'ai Lu",
    lien: "https://www.leslibraires.fr/livre/9782290141267",
    image: "img/cites-anciens-1.webp",
    prix: 20.9,
  },
  {
    titre: "Les Cités des Anciens — L'intégrale 2",
    detail: "Robin Hobb, J'ai Lu",
    lien: "https://www.leslibraires.fr/livre/9782290155394",
    image: "img/cites-anciens-2.webp",
    prix: 20.9,
  },
];
