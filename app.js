import { CONFIG, LISTE_INITIALE } from "./config.js";

const FIREBASE_VERSION = "10.14.1";
const $ = (id) => document.getElementById(id);

// ─────────────────────────────────────────────────────────────
//  Stockage : Firebase (partagé) ou navigateur (mode démo)
//  Chaque stockage expose : ecouter(cb), offrir(id, prenom),
//  liberer(id), ajouter(cadeau), modifier(id, champs), supprimer(id)
// ─────────────────────────────────────────────────────────────

function listeDeDepart() {
  const t0 = Date.now();
  const obj = {};
  LISTE_INITIALE.forEach((c, i) => {
    obj[`c${i + 1}`] = {
      titre: c.titre,
      detail: c.detail || "",
      lien: c.lien || "",
      image: c.image || "",
      prix: c.prix ?? null,
      offertPar: c.offertPar || "",
      ordre: t0 + i,
    };
  });
  return obj;
}

async function stockageFirebase() {
  const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`;
  const { initializeApp } = await import(`${base}/firebase-app.js`);
  const fb = await import(`${base}/firebase-database.js`);

  const db = fb.getDatabase(initializeApp(CONFIG.firebase));
  const racine = fb.ref(db, `listes/${CONFIG.listeId}/cadeaux`);
  const ref = (id) => fb.child(racine, id);

  // Première visite : on écrit la liste de départ (une seule fois, de façon atomique)
  const init = fb.ref(db, `listes/${CONFIG.listeId}/initialisee`);
  const { committed } = await fb.runTransaction(init, (v) => (v ? undefined : true));
  if (committed) await fb.set(racine, listeDeDepart());

  return {
    ecouter(cb, cbErreur) {
      fb.onValue(racine, (snap) => cb(snap.val() || {}), cbErreur);
    },
    async offrir(id, prenom) {
      // Transaction : si quelqu'un a cliqué juste avant, on ne l'écrase pas
      const r = await fb.runTransaction(ref(id), (c) => {
        if (!c) return c;
        if (c.offertPar) return; // déjà pris → abandon
        return { ...c, offertPar: prenom, offertLe: Date.now() };
      });
      return r.committed && r.snapshot.val()?.offertPar === prenom;
    },
    liberer: (id) => fb.update(ref(id), { offertPar: "", offertLe: null }),
    ajouter: (c) => fb.set(fb.push(racine), { ...c, offertPar: "", ordre: Date.now() }),
    modifier: (id, champs) => fb.update(ref(id), champs),
    supprimer: (id) => fb.remove(ref(id)),
  };
}

function stockageLocal() {
  const cle = `liste-noel:${CONFIG.listeId}`;
  let donnees = JSON.parse(localStorage.getItem(cle) || "null") || listeDeDepart();
  let abonne = () => {};
  const sauver = () => {
    localStorage.setItem(cle, JSON.stringify(donnees));
    abonne(structuredClone(donnees));
  };
  return {
    ecouter(cb) { abonne = cb; cb(structuredClone(donnees)); },
    async offrir(id, prenom) {
      if (!donnees[id] || donnees[id].offertPar) return false;
      donnees[id].offertPar = prenom; sauver(); return true;
    },
    async liberer(id) { if (donnees[id]) { donnees[id].offertPar = ""; sauver(); } },
    async ajouter(c) { donnees[`l${Date.now()}`] = { ...c, offertPar: "", ordre: Date.now() }; sauver(); },
    async modifier(id, champs) { Object.assign(donnees[id], champs); sauver(); },
    async supprimer(id) { delete donnees[id]; sauver(); },
  };
}

// ─────────────────────────────────────────────────────────────
//  Affichage
// ─────────────────────────────────────────────────────────────

let stockage;
let cadeaux = {};

function el(tag, attrs = {}, ...enfants) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  for (const x of enfants) if (x != null && x !== "") e.append(x);
  return e;
}

function lienSur(url) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : null;
  } catch { return null; }
}

// Adresse d'image : chemin du site (img/…) ou adresse http(s)
function imageSure(url) {
  try {
    const u = new URL(url, location.href);
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : null;
  } catch { return null; }
}

// "20,5" ou "20.5" → 20.5 ; vide ou invalide → null
function lirePrix(v) {
  const n = parseFloat(String(v).replace(",", ".").replace(/\s|€/g, ""));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
}

const formatEuro = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const afficherPrix = (p) => formatEuro.format(p).replace(/,00\s/, " ");

function afficher() {
  const ol = $("cadeaux");
  ol.replaceChildren();
  const tries = Object.entries(cadeaux).sort((a, b) => (a[1].ordre || 0) - (b[1].ordre || 0));

  if (!tries.length) {
    ol.append(el("li", { class: "chargement" }, "La liste est vide… Le Père Noël va s'ennuyer !"));
    return;
  }

  for (const [id, c] of tries) {
    const pris = !!c.offertPar;
    const lien = c.lien && lienSur(c.lien);

    // Les morceaux de la précision séparés par « · » ; « déjà acheté… » devient une étiquette
    const morceaux = (c.detail || "").split(/\s*·\s*/).filter(Boolean);
    const dejaAchete = morceaux.filter((m) => /^d[ée]j[àa] achet[ée]/i.test(m));
    const autres = morceaux.filter((m) => !dejaAchete.includes(m));
    const detail = el("div", { class: "cadeau-detail" },
      autres.join(" · "),
      lien ? el("span", {}, autres.length ? " · " : "", el("a", { href: lien, target: "_blank", rel: "noopener" }, "voir le lien")) : "",
    );
    const etiquettes = dejaAchete.map((m) =>
      el("div", { class: "deja-achete" }, "🛍️ ", el("strong", {}, m.charAt(0).toUpperCase() + m.slice(1))),
    );
    const prix = typeof c.prix === "number"
      ? el("div", { class: "cadeau-prix", title: "Prix estimé" }, `≈ ${afficherPrix(c.prix)}`)
      : "";

    const src = c.image && imageSure(c.image);
    const vignette = el("div", { class: "vignette" });
    if (src) {
      const img = el("img", { src, alt: "", loading: "lazy" });
      img.addEventListener("error", () => vignette.classList.add("vide"));
      vignette.append(lien ? el("a", { href: lien, target: "_blank", rel: "noopener", tabindex: "-1" }, img) : img);
    } else {
      vignette.classList.add("vide");
    }

    const actions = el("div", { class: "cadeau-actions" });
    if (pris) {
      actions.append(
        el("span", { class: "tampon" }, `✓ ${c.offertPar.startsWith("(") ? c.offertPar.slice(1, -1) : "offert par " + c.offertPar}`),
        el("button", { class: "secondaire btn-annuler", title: "Libérer ce cadeau", onclick: () => liberer(id, c) }, "Finalement non"),
      );
    } else {
      actions.append(el("button", { class: "btn-offrir", onclick: () => ouvrirOffrir(id, c) }, "🎁 Je l'offre !"));
    }
    actions.append(el("button", { class: "icone", title: "Modifier", "aria-label": "Modifier", onclick: () => ouvrirEditer(id, c) }, "✏️"));

    ol.append(el("li", { class: `cadeau${pris ? " pris" : ""}` },
      vignette,
      el("div", {}, el("div", { class: "cadeau-titre" }, c.titre), ...etiquettes, detail, prix),
      actions,
    ));
  }
}

function erreur(msg) {
  const p = $("erreur");
  p.textContent = msg;
  p.hidden = false;
  setTimeout(() => (p.hidden = true), 6000);
}

// ─────────────────────────────────────────────────────────────
//  Actions
// ─────────────────────────────────────────────────────────────

let idEnCours = null;

function ouvrirOffrir(id, c) {
  idEnCours = id;
  $("dlg-offrir-titre").textContent = c.titre;
  $("dlg-prenom").value = localStorage.getItem("liste-noel:prenom") || "";
  $("dlg-offrir").returnValue = "";
  $("dlg-offrir").showModal();
}

$("dlg-offrir").addEventListener("close", async () => {
  const dlg = $("dlg-offrir");
  const prenom = $("dlg-prenom").value.trim();
  if (dlg.returnValue !== "ok" || !prenom || !idEnCours) return;
  localStorage.setItem("liste-noel:prenom", prenom);
  try {
    const ok = await stockage.offrir(idEnCours, prenom);
    if (!ok) erreur("Trop tard, quelqu'un vient de le réserver !");
  } catch (e) {
    erreur("Oups, ça n'a pas marché. Réessaie dans un instant.");
    console.error(e);
  }
});

async function liberer(id, c) {
  const qui = c.offertPar.startsWith("(") ? "" : ` (réservé par ${c.offertPar})`;
  if (!confirm(`Remettre « ${c.titre} » comme disponible${qui} ?`)) return;
  try { await stockage.liberer(id); } catch (e) { erreur("Oups, ça n'a pas marché."); console.error(e); }
}

function ouvrirEditer(id, c) {
  idEnCours = id;
  $("ed-titre").value = c.titre || "";
  $("ed-detail").value = c.detail || "";
  $("ed-lien").value = c.lien || "";
  $("ed-image").value = c.image || "";
  $("ed-prix").value = typeof c.prix === "number" ? c.prix : "";
  $("dlg-editer").returnValue = "";
  $("dlg-editer").showModal();
}

$("dlg-editer").addEventListener("close", async () => {
  const choix = $("dlg-editer").returnValue;
  const c = cadeaux[idEnCours];
  if (!c) return;
  try {
    if (choix === "supprimer") {
      if (confirm(`Supprimer « ${c.titre} » de la liste ?`)) await stockage.supprimer(idEnCours);
    } else if (choix === "ok") {
      const titre = $("ed-titre").value.trim();
      if (!titre) return;
      await stockage.modifier(idEnCours, {
        titre,
        detail: $("ed-detail").value.trim(),
        lien: $("ed-lien").value.trim(),
        image: $("ed-image").value.trim(),
        prix: lirePrix($("ed-prix").value),
      });
    }
  } catch (e) { erreur("Oups, ça n'a pas marché."); console.error(e); }
});

$("form-ajout").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const f = ev.target;
  const titre = f.titre.value.trim();
  if (!titre) return;
  const bouton = f.querySelector("button");
  bouton.disabled = true;
  try {
    await stockage.ajouter({
      titre,
      detail: f.detail.value.trim(),
      lien: f.lien.value.trim(),
      image: f.image.value.trim(),
      prix: lirePrix(f.prix.value),
    });
    f.reset();
  } catch (e) { erreur("Oups, l'ajout n'a pas marché."); console.error(e); }
  bouton.disabled = false;
});

// Boutons « Annuler » / « Supprimer » des fenêtres : de simples boutons (pas des
// boutons d'envoi), sinon la touche Entrée déclencherait le premier d'entre eux.
document.querySelectorAll("dialog [data-fermer]").forEach((b) =>
  b.addEventListener("click", () => b.closest("dialog").close(b.dataset.fermer)),
);

// Anti-spoiler (mémorisé sur cet appareil)
const antiSpoil = $("anti-spoil");
antiSpoil.checked = localStorage.getItem("liste-noel:anti-spoil") === "1";
document.body.classList.toggle("sans-spoil", antiSpoil.checked);
antiSpoil.addEventListener("change", () => {
  document.body.classList.toggle("sans-spoil", antiSpoil.checked);
  localStorage.setItem("liste-noel:anti-spoil", antiSpoil.checked ? "1" : "0");
});

// ─────────────────────────────────────────────────────────────
//  Décor et démarrage
// ─────────────────────────────────────────────────────────────

function neige() {
  const zone = document.querySelector(".neige");
  for (let i = 0; i < 40; i++) {
    const s = el("span", {}, "❄");
    s.style.left = `${Math.random() * 100}%`;
    s.style.fontSize = `${0.6 + Math.random() * 1.2}rem`;
    s.style.animationDuration = `${8 + Math.random() * 12}s`;
    s.style.animationDelay = `${-Math.random() * 20}s`;
    s.style.setProperty("--derive", `${Math.round(Math.random() * 120 - 60)}px`);
    zone.append(s);
  }
}

async function demarrer() {
  $("prenom").textContent = CONFIG.prenom;
  document.title = `La liste au Père Noël de ${CONFIG.prenom}`;
  $("date").textContent = new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  neige();

  // Photo dans le timbre en haut à droite (sinon le Père Noël)
  if (CONFIG.photo) {
    const img = el("img", { src: CONFIG.photo, alt: `Photo de ${CONFIG.prenom}` });
    img.addEventListener("error", () => {
      $("timbre").classList.remove("avec-photo");
      img.replaceWith(el("span", { class: "timbre-image", "aria-hidden": "true" }, "🎅"));
    });
    $("timbre").querySelector(".timbre-image").replaceWith(img);
    $("timbre").classList.add("avec-photo");
  }

  const configure = CONFIG.firebase && CONFIG.firebase.databaseURL;
  try {
    stockage = configure ? await stockageFirebase() : stockageLocal();
  } catch (e) {
    console.error(e);
    $("chargement").hidden = true;
    erreur("Impossible de joindre la liste partagée. Vérifie ta connexion et recharge la page.");
    return;
  }
  $("demo").hidden = !!configure;

  stockage.ecouter(
    (val) => { cadeaux = val; $("chargement").hidden = true; afficher(); },
    (e) => { console.error(e); erreur("La liste partagée refuse l'accès (règles de la base ?)."); },
  );
}

demarrer();
