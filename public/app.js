/* CRM Cabinet : l'interface (JavaScript sans bibliothèque). Données et règles côté serveur (src/*.php) ; ici l'affichage,
   les gestes et le mouvement (jamais sec : l'ancien part PUIS le nouveau arrive). */
"use strict";

// ---------- Outils ----------
const ICONES = {
  maison: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>',
  copier: '<rect x="8" y="8" width="13" height="13" rx="2.5"/><path d="M16 8V5.5A2.5 2.5 0 0 0 13.5 3h-8A2.5 2.5 0 0 0 3 5.5v8A2.5 2.5 0 0 0 5.5 16H8"/>',
  // Icônes du menu : tracés Lucide (lucide.dev, licence ISC)
  tableau: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
  panneau: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>',
  pipeline: '<path d="M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z"/>',
  livrables: '<path d="m18 5-2.414-2.414A2 2 0 0 0 14.172 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2"/><path d="M21.378 12.626a1 1 0 0 0-3.004-3.004l-4.01 4.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"/><path d="M8 18h1"/>',
  clients: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  onboarding: '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
  propositions: '<path d="M2 3h20"/><path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"/><path d="m7 21 5-5 5 5"/>',
  parametres: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  lune: '<path d="M19.5 14.6A7.6 7.6 0 0 1 9.4 4.5a7.6 7.6 0 1 0 10.1 10.1z"/>',
  soleil: '<circle cx="12" cy="12" r="3.8"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4"/>',
  recherche: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="M15.5 15.5l4.5 4.5"/>',
  annuler: '<path d="M9 13.5 4.5 9 9 4.5"/><path d="M4.5 9h10a5 5 0 0 1 0 10H11"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  points: '<circle cx="6" cy="12" r="1.1"/><circle cx="12" cy="12" r="1.1"/><circle cx="18" cy="12" r="1.1"/>',
  ouvrir: '<path d="M8 16 16 8M9.5 8H16v6.5"/>',
  dossier: '<path d="M3.5 7.5a2 2 0 0 1 2-2h3.7l2 2h7.3a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="m4.5 7.5 7.5 5.5 7.5-5.5"/>',
  chevron: '<path d="m10 7 5 5-5 5"/>',
  actualiser: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
  trombone: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
  telecharger: '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
  fermer: '<path d="M6 6l12 12M18 6 6 18"/>',
  retour: '<path d="M15 6l-6 6 6 6"/>',
  sortie: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M9 8l-4 4 4 4M5 12h10"/>',
  archive: '<rect x="3.5" y="4.5" width="17" height="4.5" rx="1.2"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/>',
  bouclier: '<path d="M12 21.5s7.5-3.6 7.5-9.5V5.6L12 2.8 4.5 5.6V12c0 5.9 7.5 9.5 7.5 9.5z"/>',
  bouclierOk: '<path d="M12 21.5s7.5-3.6 7.5-9.5V5.6L12 2.8 4.5 5.6V12c0 5.9 7.5 9.5 7.5 9.5z"/><path d="m8.8 11.9 2.2 2.2 4.3-4.4"/>',
};
const icone = (nom, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONES[nom]}</svg>`;

function el(html) { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; }
const echap = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = (sel, racine = document) => racine.querySelector(sel);
const $$ = (sel, racine = document) => [...racine.querySelectorAll(sel)];
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const MOUVEMENT = !matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Ce que le registre des entreprises apprend en plus : SIRET, TVA, activité, effectif, dernier chiffre d'affaires publié. */
function resumeRegistre(r) {
  if (!r) return "";
  return [r.siret && `SIRET ${r.siret.replace(/^(\d{3})(\d{3})(\d{3})(\d{5})$/, "$1 $2 $3 $4")}`, r.tva && `TVA ${r.tva}`,
    r.naf && `${r.naf}${r.activite ? ` ${r.activite}` : ""}`, r.effectif, r.ca && `CA ${r.annee_finances} : ${euros(+r.ca)}`].filter(Boolean).join(" · ");
}
function euros(x) { return Math.round(x).toLocaleString("fr-FR").replace(/ /g, " ") + " €"; }
function dateFr(iso, annee = false) {
  if (!iso) return "";
  const [a, m, j] = iso.slice(0, 10).split("-");
  return annee ? `${j}/${m}/${a}` : `${j}/${m}`;
}
function instantFr(iso) { return iso ? `${dateFr(iso, true)} ${iso.slice(11, 16)}` : ""; }
function joursEntre(a, b) { return Math.round((new Date(b) - new Date(a)) / 864e5); }
function initiales(nom) {
  const mots = (nom || "").replace(/-/g, " ").split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m[0] || ""));
  if (!mots.length) return "?";
  return (mots[0][0] + (mots[1] ? mots[1][0] : mots[0].slice(1, 2))).toUpperCase();
}
const TEINTES = [["#E8EFFD", "#1F56C4"], ["#E2F2E9", "#1C7347"], ["#FCEFD9", "#9A5B00"], ["#E4EEFA", "#22599B"], ["#F8E6EE", "#A23462"], ["#EEF0F2", "#3A3D43"]];
const TEINTES_SOMBRE = [["#2A2850", "#B3B1FF"], ["#15302A", "#5CCB96"], ["#3A2A14", "#F2B154"], ["#16283F", "#8CB8EC"], ["#3A1D2B", "#F08DB6"], ["#2A2C31", "#C9CCD2"]];
function teinte(nom) {
  let h = 0; for (const c of (nom || "").toLowerCase()) h = (h * 31 + c.codePointAt(0)) >>> 0;
  return (S.theme === "sombre" ? TEINTES_SOMBRE : TEINTES)[h % TEINTES.length];
}
function avatar(nom, cls = "", texte = null, balise = "span") {
  const [fond, encre] = teinte(nom);
  return `<${balise} class="avatar ${cls}" style="background:${fond};color:${encre}" title="${echap(nom)}">${echap(texte ?? initiales(nom))}</${balise}>`;
}

// ---------- Échanges avec le serveur ----------
async function api(methode, url, corps) {
  const r = await fetch(url, { method: methode, credentials: "same-origin",
    headers: { "Content-Type": "application/json", "X-CRM": "1" }, body: corps === undefined ? undefined : JSON.stringify(corps) });
  if (r.status === 401 && url !== "/api/connexion") { pageConnexion(url === "/api/moi" ? "" : "Session expirée : reconnectez-vous."); throw new Error("401"); }
  const d = r.headers.get("content-type")?.includes("json") ? await r.json() : {};
  if (!r.ok) { const e = new Error(d.erreur || "Erreur du serveur."); e.champs = d.champs; e.statut = r.status; e.connecter = d.connecter; throw e; }
  return d;
}

function toast(texte, options = {}) {
  const t = el(`<div class="toast ${options.erreur ? "erreur" : ""}"><span>${echap(texte)}</span></div>`);
  if (options.action) {
    const b = el(`<button>${echap(options.action)}</button>`); b.onclick = () => { options.auClic(); partir(); }; t.append(b);
  }
  $("#toasts").append(t);
  const partir = () => { t.classList.add("part"); setTimeout(() => t.remove(), 260); };
  setTimeout(partir, options.duree || 3600);
}
/** Petit bouton « copier » (e-mail, téléphone…) : la valeur va dans le presse-papiers. Traité par le clic commun ci-dessous. */
const boutonCopier = (valeur, quoi) => `<button type="button" class="copier-valeur" data-copier="${echap(valeur)}" data-quoi="${echap(quoi)}" title="Copier ${echap(quoi.toLowerCase())}">${icone("copier")}</button>`;
document.addEventListener("click", async (ev) => {
  const b = ev.target.closest("[data-copier]");
  if (!b) return;
  ev.preventDefault(); ev.stopPropagation();
  const valeur = b.dataset.copier;
  try { await navigator.clipboard.writeText(valeur); }
  catch {  // presse-papiers refusé (navigateur ancien) : copie à l'ancienne
    const t = document.createElement("textarea"); t.value = valeur; document.body.append(t); t.select(); document.execCommand("copy"); t.remove();
  }
  b.classList.add("copie"); setTimeout(() => b.classList.remove("copie"), 1200);
  toast(`${b.dataset.quoi} copié : ${valeur}`);
});
function signalerErreur(e) { if (e.message !== "401") toast(e.message, { erreur: true }); }

/** PDF d'une lettre : le serveur la range dans SharePoint (Lettres de mission › client) et la fait convertir par Microsoft,
 *  avec le compte Microsoft de la personne connectée. Retourne { lettre, action }. */
async function fairePdf(id) { return api("POST", `/api/lettres/${id}/pdf`); }

// ---------- État ----------
const S = {
  moi: null, etat: null, page: "tableau", tdb: null, recherche: "", filtre: "TOUS", clients: null, clientsMaj: "",
  clientFiltre: "TOUS", clientRecherche: "", clientTri: ["nom", 1], clientCourant: null, clientOuvrir: null, paramActive: null,
  theme: (() => { try { return localStorage.getItem("crm-theme") || "clair"; } catch { return "clair"; } })(),
  geste: false,
  menuReplie: (() => { try { return localStorage.getItem("crm-menu-replie") === "1"; } catch { return false; } })(),
  nonLus: {}, mailsVus: null,  // mails non lus des prospects (boîte Outlook connectée) ; ids déjà signalés
};
document.documentElement.dataset.theme = S.theme;
const R = () => S.etat.referentiels;

async function charger() {
  S.etat = await api("GET", "/api/etat");
  majAnnuler();
}

// ---------- Adresses : une par page, fiche et section des Paramètres (History API) ----------
/* /tableau-de-bord, /pipeline, /pipeline/<id>[/<onglet>], /propositions, /lettres-de-mission, /onboarding,
   /onboarding/client/<pid> (jamais confondue avec la page publique /onboarding/<jeton de 48 hex>), /clients, /clients/<id>,
   /parametres/<section>. Rafraîchir, un lien copié, un favori, précédent / suivant : on retrouve exactement la même vue.
   Le serveur sert la page sur ces mêmes chemins (liste blanche de public/index.php). */
const ADRESSES = { tableau: "tableau-de-bord", pipeline: "pipeline", propositions: "propositions", livrables: "lettres-de-mission",
  onboarding: "onboarding", clients: "clients", parametres: "parametres" };
const ONGLETS_FICHE = ["infos", "echanges", "contacts", "ancien", "historique"];
const SECTIONS_ADRESSE = ["equipe", "relances", "onboarding", "archives", "pennylane", "jse", "messagerie", "securite"];
const CLE_ADRESSE_VISEE = "crm-adresse-visee";  // adresse demandée avant la connexion (mot de passe ou Microsoft), puis rejointe
const ACCUEILS = ["/", "/index.html", "/tableau-de-bord"];
const ID_ADRESSE = /^[A-Za-z0-9_-]{1,64}$/;
/** Segment d'une fiche : l'identifiant, suivi du nom lisible (« <id>--atelier-dupain ») ; l'identifiant seul suffit. */
function segmentFiche(id, nom) {
  const lisible = String(nom || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
  return encodeURIComponent(id) + (lisible ? "--" + lisible : "");
}
const idDeSegment = (seg) => String(seg || "").split("--")[0];
/** Même vue, au nom lisible près (nom changé, chargé plus tard) : on remplace l'adresse au lieu d'en ajouter une. */
const cleAdresse = (chemin) => chemin.split("/").map(idDeSegment).join("/");
/** pop : application d'un précédent / suivant (l'adresse est déjà la bonne) ; remplacer : prochaine mise à jour sans nouvelle
 *  entrée ; fiche : fiche prospect ouverte { pid, onglet, f } ; retourFiche : fermeture d'une fiche par history.back() en cours. */
const NAV = { pop: false, remplacer: false, fiche: null, retourFiche: false };
const DOC_ADRESSES = Math.random().toString(36).slice(2);  // ce chargement de la page (les entrées d'historique qu'il a posées)

/** Lit une adresse de l'application : { page, id, section, fiche, onglet } ; null si ce n'en est pas une. */
function lireAdresse(chemin = location.pathname) {
  let m;
  try { m = chemin.replace(/\/+$/, "").split("/").slice(1).map(decodeURIComponent); } catch { return null; }
  if (!m.length || m[0] === "index.html") return { page: "tableau" };
  const page = Object.keys(ADRESSES).find((k) => ADRESSES[k] === m[0]);
  if (!page) return null;
  const a = { page };
  if (page === "pipeline" && m.length > 1) {
    m[1] = idDeSegment(m[1]);
    if (!ID_ADRESSE.test(m[1]) || m.length > 3 || (m[2] && !ONGLETS_FICHE.includes(m[2]))) return null;
    a.fiche = m[1]; a.onglet = m[2] || "infos";
  } else if (page === "clients" && m.length > 1) {
    m[1] = idDeSegment(m[1]);
    if (!ID_ADRESSE.test(m[1]) || m.length > 2) return null;
    a.id = m[1];
  } else if (page === "onboarding" && m.length > 1) {
    m[2] = idDeSegment(m[2]);
    if (m[1] !== "client" || !ID_ADRESSE.test(m[2]) || m.length > 3) return null;
    a.id = m[2];
  } else if (page === "parametres" && m.length > 1) {
    if (!SECTIONS_ADRESSE.includes(m[1]) || m.length > 2) return null;
    a.section = m[1];
  } else if (m.length > 1) return null;
  return a;
}
/** Adresse de la page affichée (sans la fiche prospect posée dessus). */
function adressePage() {
  let a = "/" + ADRESSES[S.page];
  if (S.page === "clients" && S.clientCourant) a += "/" + segmentFiche(S.clientCourant, S.clients?.find((c) => c.id === S.clientCourant)?.nom);
  if (S.page === "onboarding" && S.onbCourant) a += "/client/" + segmentFiche(S.onbCourant, S.onb?.clients?.find((c) => c.pid === S.onbCourant)?.nom);
  if (S.page === "parametres" && S.paramActive) a += "/" + S.paramActive;
  return a;
}
const adresseFiche = (pid, onglet) => `/pipeline/${segmentFiche(pid, S.etat?.prospects.find((p) => p.id === pid)?.denomination)}${onglet && onglet !== "infos" ? "/" + onglet : ""}`;

/** L'adresse suit ce qui est affiché : nouvelle entrée d'historique pour un vrai déplacement, remplacement sinon. */
function majAdresse({ remplacer = false } = {}) {
  if (!S.moi || !$("#coque") || NAV.retourFiche) return;  // retour arrière d'une fiche en cours : popstate remettra l'adresse
  remplacer = remplacer || NAV.pop || NAV.remplacer;
  NAV.remplacer = false;
  const fond = adressePage(), fi = NAV.fiche;
  const cible = fi ? adresseFiche(fi.pid, fi.onglet) : fond;
  const change = cible !== location.pathname || !!location.search;
  const avant = history.state || {};
  const pousser = change && !remplacer && cleAdresse(cible) !== cleAdresse(location.pathname);
  // empile : la fiche a été posée par-dessus l'entrée de sa page (la fermer = revenir en arrière d'une entrée)
  //  (doc : posée par ce chargement de la page ; après un F5, revenir en arrière rechargerait la page : on remplace l'adresse)
  const etat = fi ? { crm: 1, fiche: fi.pid, fond, empile: pousser || !!(avant.fiche && avant.empile), doc: pousser ? DOC_ADRESSES : avant.doc } : { crm: 1 };
  if (pousser) history.pushState(etat, "", cible);
  else history.replaceState(etat, "", cible);
  majTitre();
}

/** Titre de l'onglet du navigateur : « Pipeline · CRM Cabinet », le nom du dossier sur une fiche ; (n) = mails non lus. */
function majTitre() {
  if (!S.moi || !S.etat) { document.title = "CRM Cabinet"; return; }
  let t = PAGES.find(([c]) => c === S.page)?.[1] || "";
  if (NAV.fiche) t = S.etat.prospects.find((p) => p.id === NAV.fiche.pid)?.denomination || t;
  else if (S.page === "clients" && S.clientCourant) t = S.clients?.find((c) => c.id === S.clientCourant)?.nom || t;
  else if (S.page === "onboarding" && S.onbCourant) t = S.onb?.clients?.find((c) => c.pid === S.onbCourant)?.nom || t;
  else if (S.page === "parametres" && S.paramActive) {
    const s = SECTIONS_PARAM.flatMap(([, l]) => l).find(([k]) => k === S.paramActive);
    if (s) t = `${s[1]} · Paramètres`;
  }
  const n = Object.values(S.nonLus).reduce((x, y) => x + y.non_lus, 0);
  document.title = `${n ? `(${n}) ` : ""}${t ? t + " · " : ""}CRM Cabinet`;
}

/** Page sous une fiche prospect : celle d'où elle a été ouverte (gardée dans l'historique), sinon dedans = celle affichée,
 *  sinon (lien copié, favori) le pipeline. */
function fondDeFiche(a, dedans) {
  const st = history.state;
  const f = st?.fiche === a.fiche && st.fond ? lireAdresse(st.fond) : null;
  if (f && !f.fiche) return f;
  return dedans ? null : { page: "pipeline" };
}

/** Démarrage : l'état de l'interface d'après l'adresse, avant le premier affichage (sans transition, sans entrée d'historique). */
function etatDepuisAdresse(a) {
  const fond = a.fiche ? fondDeFiche(a, false) : a;
  S.page = fond.page;
  S.clientCourant = fond.page === "clients" ? fond.id || null : null;
  S.onbCourant = fond.page === "onboarding" ? fond.id || null : null;
  if (fond.page === "parametres") S.paramSection = fond.section || null;
}

/** Précédent / suivant : applique l'adresse (page, fiche client ou onboarding, section, fiche prospect) sans créer d'entrée. */
async function allerAdresse(a) {
  if (!a) a = { page: "tableau" };
  const fond = a.fiche ? fondDeFiche(a, true) : a;
  if (!a.fiche && NAV.fiche) { NAV.fiche.f.sansAdresse = true; NAV.fiche.f.fermer(); NAV.fiche = null; }
  if (fond) {
    if (fond.page !== S.page) {
      if (fond.page === "clients") S.clientOuvrir = fond.id || null;
      if (fond.page === "onboarding") S.onbOuvrir = fond.id || null;
      if (fond.page === "parametres") S.paramSection = fond.section || null;
      await aller(fond.page);
    } else if (fond.page === "clients" && (fond.id || null) !== S.clientCourant) await changerEcranClients(fond.id || null);
    else if (fond.page === "onboarding" && (fond.id || null) !== S.onbCourant) {
      if (fond.id) await ouvrirOnboarding(fond.id); else { S.onbCourant = null; rendre(false); }
    } else if (fond.page === "parametres" && fond.section && fond.section !== S.paramActive) $(`#page [data-sec="${fond.section}"]`)?.click();
  }
  if (a.fiche) ouvrirFicheAdresse(a);
}
/** Fiche prospect demandée par l'adresse (ou son onglet) ; introuvable (supprimée, archivée) : la page seule. */
function ouvrirFicheAdresse(a) {
  if (NAV.fiche?.pid === a.fiche) {
    if (NAV.fiche.onglet !== a.onglet) $(`#onglets [data-v="${a.onglet}"]`, NAV.fiche.f)?.click();
    return;
  }
  if (ouvrirFiche(a.fiche, a.onglet) === false) {
    NAV.remplacer = true; majAdresse();
    toast("Cette fiche n'est plus dans le pipeline.", { erreur: true });
  }
}

addEventListener("popstate", async () => {
  if (!S.moi || !$("#coque")) return;
  if (NAV.retourFiche) { NAV.retourFiche = false; majAdresse({ remplacer: true }); return; }  // fiche fermée : son entrée est retirée
  fermerMenus();
  NAV.pop = true;
  try { await allerAdresse(lireAdresse()); } catch (e) { signalerErreur(e); } finally { NAV.pop = false; }
  majAdresse({ remplacer: true });
});

/** Adresse visée par une personne pas encore connectée : retenue le temps de la connexion (même onglet), puis rejointe. */
function retenirAdresseVisee() {
  try {
    const a = location.pathname;
    if (lireAdresse(a) && !ACCUEILS.includes(a)) sessionStorage.setItem(CLE_ADRESSE_VISEE, a);
    else if (a === "/tableau-de-bord") sessionStorage.removeItem(CLE_ADRESSE_VISEE);  // sur / (retour Microsoft refusé) : gardée
  } catch { /* stockage refusé : retour au tableau de bord */ }
}
function reprendreAdresseVisee() {
  let a = null;
  try { a = sessionStorage.getItem(CLE_ADRESSE_VISEE); sessionStorage.removeItem(CLE_ADRESSE_VISEE); } catch { /* rien de retenu */ }
  if (a && lireAdresse(a) && ACCUEILS.includes(location.pathname)) history.replaceState(null, "", a);
}

// ---------- Connexion ----------
const LOGO_MICROSOFT = `<svg class="logo-ms" viewBox="0 0 21 21" aria-hidden="true"><rect x="1" y="1" width="9" height="9" fill="#f25022"/>
  <rect x="11" y="1" width="9" height="9" fill="#7fba00"/><rect x="1" y="11" width="9" height="9" fill="#00a4ef"/><rect x="11" y="11" width="9" height="9" fill="#ffb900"/></svg>`;
const MESSAGES_MICROSOFT = {
  refuse: "Connexion annulée sur la page Microsoft.",
  inconnu: "Ce compte Microsoft n'est pas un compte du CRM. Utilisez votre adresse e-mail du cabinet.",
  mfa: "Double authentification exigée : validez la connexion dans Microsoft Authenticator. Si Microsoft ne vous la demande pas, un administrateur doit l'activer pour le cabinet (Microsoft Entra).",
  expire: "Connexion trop ancienne, ou commencée dans un autre navigateur : recommencez.",
  indisponible: "La connexion Microsoft n'est pas encore activée pour cette adresse du CRM (Paramètres › Messagerie Outlook › Réglages avancés).",
  personnel: "Utilisez votre compte Microsoft du cabinet, pas un compte personnel.",
  deja: "Ce compte Microsoft est déjà lié à l'autre compte du CRM.",
  organisation: "Ce compte Microsoft n'appartient pas à l'organisation du cabinet.",
  consentement: "Le cabinet doit d'abord autoriser l'application « CRM Cabinet » (un administrateur Microsoft, une seule fois).",
  erreur: "Microsoft n'a pas pu confirmer la connexion : réessayez.",
};
let RETOUR_CONNEXION = (() => {  // /?microsoft=… : résultat de la page Microsoft (connexion au CRM, liaison du compte), puis adresse nettoyée
  const q = new URLSearchParams(location.search);
  const r = q.get("microsoft");
  if (!r) return null;
  history.replaceState(null, "", "/");
  return r;
})();

function pageConnexion(message = "") {
  S.moi = null;
  NAV.fiche = null; NAV.retourFiche = false;
  retenirAdresseVisee();  // après la connexion (mot de passe ou Microsoft) : retour à cette adresse
  document.title = "Connexion · CRM Cabinet";
  $("#couche-modales").innerHTML = "";
  $("#racine").innerHTML = "";
  if (!message && RETOUR_CONNEXION) { message = MESSAGES_MICROSOFT[RETOUR_CONNEXION] || ""; RETOUR_CONNEXION = null; }  // affiché une fois
  const f = el(`<div class="connexion"><form autocomplete="on">
      <div class="logo"><img src="/logo.svg" alt=""></div>
      <div><h1>CRM Cabinet</h1><div style="color:var(--muted)">Connectez-vous pour accéder au pipeline du cabinet.</div></div>
      <a class="btn principal btn-microsoft cache" href="/api/microsoft/connexion">${LOGO_MICROSOFT}Se connecter avec Microsoft</a>
      <div class="separateur-ou cache"><span>ou avec votre mot de passe</span></div>
      <div class="par-mdp">
        <div class="champ"><label for="id">Identifiant</label><input id="id" class="saisie" name="username" autocomplete="username" required></div>
        <div class="champ"><label for="mdp">Mot de passe</label><input id="mdp" class="saisie" type="password" name="password" autocomplete="current-password" required></div>
        <button class="btn principal" type="submit">Se connecter</button>
      </div>
      <div class="msg-erreur">${echap(message)}</div>
      <div class="bandeau-demo cache"><b>Mode démo</b> · données fictives, aucun service externe appelé.<br>
        Identifiant <code>demo</code> · mot de passe <code>demo</code></div>
      <div class="pied-connexion">Connexion chiffrée · session fermée après 2 h sans activité</div>
    </form></div>`);
  $("#racine").append(f);
  $("#id", f).focus();
  $("form", f).onsubmit = async (ev) => {
    ev.preventDefault();
    try {
      S.moi = await api("POST", "/api/connexion", { identifiant: $("#id", f).value, mot_de_passe: $("#mdp", f).value });
      await demarrer();
    } catch (e) { $(".msg-erreur", f).textContent = e.message; }
  };
  fetch("/api/connexion/options", { credentials: "same-origin" }).then((r) => r.json()).then((o) => {
    $(".btn-microsoft", f).classList.toggle("cache", !o.microsoft);
    $(".separateur-ou", f).classList.toggle("cache", !(o.microsoft && o.mot_de_passe));
    $(".par-mdp", f).classList.toggle("cache", !o.mot_de_passe);
    if (o.demo) {  // démo : identifiants affichés et pré-remplis
      $(".bandeau-demo", f).classList.remove("cache");
      if (!$("#id", f).value) { $("#id", f).value = "demo"; $("#mdp", f).value = "demo"; }
    }
    if (o.microsoft) $(".btn-microsoft", f).focus();
  }).catch(() => { /* options illisibles : mot de passe seul */ });
}

// ---------- Coque : menu de gauche, en-tête, pages ----------
const PAGES = [
  ["tableau", "Tableau de bord", "tableau"],
  ["pipeline", "Pipeline", "pipeline"], ["propositions", "Propositions", "propositions"], ["livrables", "Lettres de mission", "livrables"],
  ["onboarding", "Onboarding", "onboarding"], ["clients", "Clients", "clients"],
  ["parametres", "Paramètres", "parametres"],
];
/** Menu de gauche : [titre du groupe (ou rien), pages]. Paramètres est en bas, avec le thème et la personne connectée. */
const MENU = [["", ["tableau"]], ["Prospection", ["pipeline", "propositions", "livrables"]], ["Clients", ["onboarding", "clients"]]];
const CLE_MENU = "crm-menu-replie";
const MENU_ETROIT = matchMedia("(max-width: 1100px)");  // sous 1100 px de large : menu en icônes seules, quoi qu'on ait choisi

function entreeMenu(code, i) {
  const [, nom, ic] = PAGES.find(([c]) => c === code);
  return `<button class="menu-entree" data-page="${code}" aria-label="${nom}" style="--i:${i}"><span class="menu-ic">${icone(ic)}</span><span class="menu-libelle">${nom}</span><span class="menu-compte cache"></span></button>`;
}

/** Menu de gauche : une seule pièce, le rail de bulles de la 1.9.1. Replié, la pilule fait 62 px (icônes seules) ;
 *  déplié, la même pilule s'élargit et les noms apparaissent à droite des icônes, l'un après l'autre. */
function construireCoque() {
  $("#racine").innerHTML = "";
  let i = 0;
  const groupes = [...MENU.map(([, codes]) => codes), ["parametres"]];
  const c = el(`<div id="coque">
    <nav id="gauche" aria-label="Navigation">
      <div class="menu-tete">
        <div class="logo"><img src="/logo.svg" alt=""></div><span class="menu-libelle menu-marque" style="--i:${i++}">CRM Cabinet</span>
      </div>
      <button class="menu-replier" title="Replier le menu" aria-label="Replier le menu">${icone("panneau")}</button>
      <div class="rail">
        <div class="rail-encre"></div><div class="rail-survol"><span></span></div>
        ${groupes.map((codes) => codes.map((code) => entreeMenu(code, i++)).join("")).join('<div class="rail-sep" aria-hidden="true"></div>')}
      </div>
      <button class="menu-theme menu-theme-bas" title="Changer de thème" aria-label="Changer de thème" style="--i:${i++}"><span class="menu-theme-rond">${icone(S.theme === "sombre" ? "soleil" : "lune")}</span><span class="menu-libelle">${S.theme === "sombre" ? "Thème clair" : "Thème sombre"}</span></button>
      <div class="menu-moi" style="--i:${i++}">
        <button id="moi" class="menu-moi-bouton" aria-label="${echap(S.moi.nom)}">${avatar(S.moi.nom, "rail-moi")}<span class="menu-libelle"><b>${echap(S.moi.nom)}</b><small>Mon compte</small></span></button>
        <button class="menu-sortie" title="Se déconnecter du CRM" aria-label="Se déconnecter du CRM">${icone("sortie")}</button>
      </div>
    </nav>
    <main id="droite">
      <header class="entete">
        <div><h1 id="titre"></h1><div class="sous" id="sous"></div></div>
        <div class="outils"></div>
      </header>
      <section id="page"></section>
    </main>
  </div>`);
  $("#racine").append(c);
  $(".menu-replier", c).onclick = () => {
    S.menuReplie = !S.menuReplie;
    try { S.menuReplie ? localStorage.setItem(CLE_MENU, "1") : localStorage.removeItem(CLE_MENU); } catch { /* navigation privée : choix non retenu */ }
    appliquerMenu();
  };
  appliquerMenu(false);
  $(".menu-theme", c).onclick = basculerTheme;
  // Replié (comme la 1.9.1) : au survol, la bulle noire glisse jusqu'à l'icône et s'étire en pilule qui porte le nom.
  // Déplié, le nom est déjà écrit : le survol se contente d'un fond doux sous l'entrée.
  const rail = $(".rail", c), survol = $(".rail-survol", c), nomSurvol = $(".rail-survol span", c);
  let sortieRail = null;
  const quitterSurvol = () => {
    rail.classList.remove("survol"); survol.style.width = "46px";
    $$(".rail button", c).forEach((x) => x.classList.remove("survole"));
  };
  $$(".rail button", c).forEach((b) => {
    b.onclick = () => aller(b.dataset.page);
    b.onmouseenter = () => {
      clearTimeout(sortieRail);
      if (!c.classList.contains("replie")) return quitterSurvol();
      if (!rail.classList.contains("survol")) { survol.style.transition = "none"; survol.style.top = b.offsetTop + "px"; void survol.offsetWidth; survol.style.transition = ""; }
      survol.style.top = b.offsetTop + "px";
      nomSurvol.textContent = b.getAttribute("aria-label");
      survol.style.width = nomSurvol.scrollWidth + "px";  // marges comprises (46 px sous l'icône + 22 px)
      $$(".rail button", c).forEach((x) => x.classList.toggle("survole", x === b));
      rail.classList.add("survol");
    };
    b.onmouseleave = () => { sortieRail = setTimeout(quitterSurvol, 80); };
  });
  $(".menu-sortie", c).onclick = async () => { await api("POST", "/api/deconnexion"); pageConnexion(); };
  $("#moi", c).onclick = async (ev) => {
    const ancre = ev.currentTarget;
    let boiteOutlook = "";
    try { boiteOutlook = (await etatOutlook()).adresse; } catch { /* menu sans la messagerie */ }
    menu(ancre, [
      [`Connecté : ${S.moi.nom}`, null],
      ["Changer mon mot de passe", () => { S.paramSection = "securite"; aller("parametres"); }],
      ["Ma signature des mails (Outlook)", async () => { if (await fenetreSignatureOutlook()) { S.signaturePerso = true; toast("Signature Outlook reprise : elle sera dans tous vos mails du CRM."); } }],
      "-",
      ...(boiteOutlook ? [[`Outlook : ${boiteOutlook}`, null], ["Déconnecter ma boîte Outlook", () => deconnecterOutlook()]]
        : [["Connecter ma boîte Outlook", () => connecterOutlook()]]),
      "-",
      ["Se déconnecter du CRM", async () => { await api("POST", "/api/deconnexion"); pageConnexion(); }],
    ]);
  };
}

/** Menu déplié ou replié : choix mémorisé, ou fenêtre étroite (moins de 1100 px : toujours replié).
 *  Bascule : une seule pièce qui se transforme. La colonne et la pilule glissent ensemble de 84 à 260 px (CSS),
 *  les noms arrivent en fondu l'un après l'autre (--i) et la bulle noire de la page active s'étire avec la pilule.
 *  Mouvement réduit (préférence du système) : bascule instantanée. */
function appliquerMenu(anime = true) {
  const c = $("#coque");
  if (!c) return;
  const replie = S.menuReplie || MENU_ETROIT.matches;
  const sec = !anime || !MOUVEMENT;
  if (sec) c.classList.add("sans-transition");
  c.classList.toggle("replie", replie);
  c.classList.toggle("etroit", MENU_ETROIT.matches);
  const b = $(".menu-replier", c);
  b.title = b.ariaLabel = replie ? "Déplier le menu" : "Replier le menu";
  $(".rail-survol", c).style.width = "46px";
  $(".rail", c).classList.remove("survol");
  $(".menu-sortie", c).tabIndex = replie ? -1 : 0;  // replié, le bouton est masqué : hors du parcours au clavier
  placerEncre(false);
  if (sec) { void c.offsetWidth; c.classList.remove("sans-transition"); }
}
/** Rail replié : la bulle noire de l'entrée active se place sous son icône (et glisse d'une page à l'autre). */
function placerEncre(anime = true) {
  const e = $(".rail-encre"), b = $(`.rail button[data-page="${S.page}"]`);
  if (!e || !b) return;
  const sec = !anime || !e.style.top;
  if (sec) e.style.transition = "none";
  e.style.top = b.offsetTop + "px";
  if (sec) { void e.offsetWidth; e.style.transition = ""; }
}
MENU_ETROIT.addEventListener("change", () => appliquerMenu());

/** Déconnecte la boîte Outlook de la personne (le CRM oublie son jeton ; rien n'est supprimé dans Outlook). */
async function deconnecterOutlook(apres) {
  if (!confirm("Déconnecter votre boîte Outlook du CRM ?\nVos mails restent dans Outlook ; vous pourrez la reconnecter quand vous voulez.")) return false;
  await api("POST", "/api/outlook/deconnexion");
  S.outlook = null;
  toast("Boîte Outlook déconnectée.");
  const fiche = $(".fenetre[data-fiche]");
  if (fiche && fiche.onglet === "echanges") ongletFiche(fiche, fiche.dataset.fiche);
  apres?.();
  return true;
}

function majRail() {
  majBadgeRail();
  majComptesMenu();
  $$("#gauche [data-page]").forEach((x) => {
    const actif = x.dataset.page === S.page;
    x.classList.toggle("actif", actif);
    actif ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current");
  });
  placerEncre();
}

/** Compteurs discrets du menu : relances dues (données du pipeline, déjà chargées), lettres à envoyer et questionnaires à ranger
 *  (dernier tableau de bord lu : une seule petite requête, sans Microsoft ni SharePoint). */
function majComptesMenu() {
  const t = S.tdb;
  const n = {
    pipeline: S.etat ? enCours().filter(aRelancer).length : 0,
    livrables: t ? t.lettres.a_envoyer + t.lettres.a_finir : 0,
    onboarding: t ? t.onboarding.a_ranger : 0,
  };
  const titres = { pipeline: "à relancer", livrables: "à envoyer pour signature", onboarding: "questionnaire(s) reçu(s) à ranger" };
  for (const [page, v] of Object.entries(n)) {
    const s = $(`#gauche [data-page="${page}"] .menu-compte`);
    if (!s) continue;
    s.textContent = v > 99 ? "99+" : v; s.title = `${v} ${titres[page]}`;
    s.classList.toggle("cache", !v);
  }
}
/** Relit les chiffres du tableau de bord en arrière-plan (compteurs du menu) ; jamais bloquant. */
async function lireTableau() {
  try { S.tdb = await api("GET", `/api/tableau-de-bord?periode=${S_TDB.periode}`); majComptesMenu(); } catch { /* compteurs laissés tels quels */ }
  return S.tdb;
}

function majAnnuler() { /* plus de bouton : Ctrl+Z / Ctrl+Y et le lien « Annuler » des messages suffisent */ }

function basculerTheme() {
  S.theme = S.theme === "sombre" ? "clair" : "sombre";
  try { localStorage.setItem("crm-theme", S.theme); } catch { /* navigateur privé : thème non retenu */ }
  document.documentElement.dataset.theme = S.theme;
  const bt = $(".menu-theme");
  if (bt) { $(".menu-theme-rond", bt).innerHTML = icone(S.theme === "sombre" ? "soleil" : "lune"); $(".menu-libelle", bt).textContent = S.theme === "sombre" ? "Thème clair" : "Thème sombre"; }
  const [fond, encre] = teinte(S.moi.nom);
  $$("#moi .avatar").forEach((moi) => { moi.style.background = fond; moi.style.color = encre; });
  rendre(false);
}

/** Changement de page : l'ancienne s'efface, PUIS la nouvelle arrive en remontant (jamais les deux l'une sur l'autre). */
async function aller(page, avecTransition = true) {
  fermerMenus();
  const change = page !== S.page;
  S.page = page;
  majRail();
  if (change && page !== "tableau") lireTableau();  // compteurs du menu (lettres, onboarding) à jour
  if (page === "clients" && change) { S.clientCourant = S.clientOuvrir || null; S.clientOuvrir = null; }  // fiche demandée par l'adresse
  if (page === "onboarding") { S.onb = null; if (change) { S.onbCourant = S.onbOuvrir || null; S.onbOuvrir = null; } }  // liste relue à chaque visite
  if (change && avecTransition && MOUVEMENT) {
    const zone = $("#page");
    zone.classList.remove("entree"); zone.classList.add("sortie");
    await attendre(140);
    if (page === "clients" && !S.clients) await chargerClients().catch(signalerErreur);
    rendre(false);
    zone.classList.remove("sortie"); void zone.offsetWidth; zone.classList.add("entree");
  } else {
    if (page === "clients" && !S.clients) await chargerClients().catch(signalerErreur);
    rendre(false);
  }
}

function rendre(transition = true) {
  const titres = {
    tableau: ["Tableau de bord", new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })],
    pipeline: ["Pipeline", ""], clients: ["Clients", "Clients du cabinet (dossiers Pennylane) et nouveaux clients en onboarding"],
    onboarding: ["Onboarding", ""],
    livrables: ["Lettres de mission", ""], propositions: ["Propositions", ""],
    parametres: ["Paramètres", "Réglages du CRM, mails de relance et compte"],
  }[S.page];
  $("#titre").textContent = titres[0]; $("#sous").textContent = titres[1];
  majResumePipeline();
  const zone = $("#page");
  zone.innerHTML = "";
  ({ tableau: pageTableau, pipeline: pagePipeline, clients: pageClients, onboarding: pageOnboarding, livrables: pageLivrables, propositions: pageEnDeveloppement,
    parametres: pageParametres })[S.page](zone);
  if (transition && MOUVEMENT) { zone.classList.remove("entree"); void zone.offsetWidth; zone.classList.add("entree"); }
  majAdresse();  // l'adresse et le titre de l'onglet suivent la page affichée
}

/** Propositions : pas encore ouverte. Une carte, le titre, une phrase. */
function pageEnDeveloppement(zone) {
  const phrase = { propositions: "Les propositions d'honoraires envoyées aux prospects viendront ici." }[S.page];
  zone.append(el(`<div class="chantier"><div class="rond-ic">${icone(S.page)}</div><h2>${PAGES.find(([c]) => c === S.page)[1]}</h2><div>${phrase} En développement.</div></div>`));
}

// ---------- Tableau de bord ----------
/** Actions dues : [pastille, classe de la pastille, détail par défaut]. Le serveur donne le genre, la date et la cible. */
const TACHES = {
  relance_retard: ["Relance en retard", "p-rouge", (t) => `Prévue le ${dateFr(t.date)}`],
  relance_jour: ["Relance aujourd'hui", "p-orange", () => "Prospect à relancer"],
  sans_relance: ["Sans relance prévue", "p-gris", () => "Prospect sans activité récente"],
  lettre_pdf_a_recuperer: ["PDF signé à récupérer", "p-vert", (t) => t.detail],
  lettre_preparee: ["À finir dans JeSignExpert", "p-bleu", (t) => t.detail],
  lettre_a_envoyer: ["À envoyer · JeSignExpert", "p-orange", (t) => t.detail],
  lettre_a_renvoyer: ["Signature à reprendre", "p-rouge", (t) => t.detail],
  lettre_a_ranger: ["Lettre signée à ranger", "p-orange", (t) => t.detail],
  lettre_a_completer: ["Lettre à compléter", "p-gris", (t) => t.detail],
  onb_a_ranger: ["Questionnaire reçu à ranger", "p-vert", (t) => t.detail || (t.date ? `Reçu le ${dateFr(t.date)}` : "")],
  onb_a_relancer: ["Questionnaire à relancer", "p-orange", (t) => (t.date ? `Dernier envoi le ${dateFr(t.date)}` : "")],
  onb_a_envoyer: ["Questionnaire à envoyer", "p-gris", (t) => (t.date ? `Client signé le ${dateFr(t.date)}` : "")],
};
const EVENEMENTS = { lettre_signee: "Lettre signée", client_signe: "Client signé", onb_recu: "Questionnaire reçu" };
const TACHES_VISIBLES = 8;

/** Ouvre ce qu'une ligne du tableau de bord désigne : fiche du prospect, page Lettres de mission, onboarding du client. */
function ouvrirCible(x) {
  if (x.lettre) return aller("livrables");
  if (x.genre.startsWith("onb_")) { S.onbOuvrir = x.pid; return aller("onboarding"); }
  if (x.pid && S.etat.prospects.some((p) => p.id === x.pid)) return ouvrirFiche(x.pid);
  aller("pipeline");
}

async function pageTableau(zone) {
  const d = await lireTableau();
  if (S.page !== "tableau" || !d) return;
  dessinerTableau(zone, d);
}
/** Après une action dans une fiche ouverte depuis le tableau de bord : chiffres relus, page redessinée sans transition. */
async function rafraichirTableau() {
  const d = await lireTableau();
  const zone = $("#page");
  if (S.page !== "tableau" || !d || !zone) return;
  const haut = $(".page-scroll", zone)?.scrollTop || 0;
  zone.innerHTML = "";
  dessinerTableau(zone, d);
  $(".page-scroll", zone).scrollTop = haut;
}

/* ---------- Tableau de bord : période, chiffres clés, graphiques (HTML/CSS/SVG maison, aucune bibliothèque) ----------
   Tous les chiffres viennent de GET /api/tableau-de-bord?periode=… (fichiers du CRM seulement). Rien n'est estimé : ce que le
   serveur ne sait pas calculer (tendance sans période précédente, taux sans prospect entré) n'est pas affiché. */
const PERIODES_TDB = [["mois", "Ce mois"], ["3mois", "3 mois"], ["12mois", "12 mois"], ["annee", "Année"]];
const TB_IC = {  // tracés Lucide (lucide.dev, licence ISC)
  prospects: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
  signes: '<path d="M21.8 10A10 10 0 1 1 17 3.34"/><path d="m9 11 3 3L22 4"/>',
  euro: '<path d="M4 10h12M4 14h9"/><path d="M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2"/>',
  relances: '<path d="M10.27 21a2 2 0 0 0 3.46 0"/><path d="M3.26 15.33A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.67C19.41 13.96 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.41 5.96-2.74 7.33"/>',
  calendrier: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
};
const icTb = (nom) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${TB_IC[nom] || ICONES[nom]}</svg>`;
const pourcent = (x) => `${Math.round(x * 100)} %`;
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;
const MOIS_COURTS = ["janv", "févr", "mars", "avr", "mai", "juin", "juil", "août", "sept", "oct", "nov", "déc"];
const dateCourte = (iso, annee = true) => new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", annee ? { day: "numeric", month: "short", year: "numeric" } : { day: "numeric", month: "short" });
const plageTdb = (a, b) => `${dateCourte(a, a.slice(0, 4) !== b.slice(0, 4))} – ${dateCourte(b)}`;
const S_TDB = {
  periode: (() => { try { return localStorage.getItem("crm-tdb-periode") || "12mois"; } catch { return "12mois"; } })(),
  mesure: "gain",  // courbe : honoraires signés (gain) ou nouveaux prospects
};

/** Évolution par rapport à la période précédente, en % ; rien si la période précédente est à zéro (pas de base). */
function tendance(cur, prec, T, format = (v) => v) {
  if (!prec) return "";
  const r = Math.round(((cur - prec) / prec) * 100);
  const sens = r > 0 ? "hausse" : r < 0 ? "baisse" : "stable";
  const t = `Période précédente (${plageTdb(T.prec_debut, T.prec_fin)}) : ${format(prec)}`;
  return `<span class="tb-tend ${sens}" title="${echap(t)}">${r > 0 ? "↑" : r < 0 ? "↓" : "="} ${Math.abs(r).toLocaleString("fr-FR")} %</span>`;
}

function dessinerTableau(zone, d) {
  const P = d.prospects, L = d.lettres, O = d.onboarding, C = d.clients, T = d.periode, K = T.kpi, X = T.transformation;
  const dues = P.relances.retard + P.relances.aujourdhui + P.relances.sans_relance;
  const onbTotal = O.a_envoyer + O.a_relancer + O.a_ranger;
  const sous = (parts) => parts.filter(([n]) => n).map(([n, t]) => `${n} ${t}`).join(" · ");
  const vide = (t) => `<div class="tb-vide">${t}</div>`;
  const kpi = (page, ic, libelle, valeur, tend, detail, cls = "") => `<button class="tb-kpi ${cls}" data-aller="${page}">
      <span class="tb-kpi-tete"><span class="tb-kpi-ic">${icTb(ic)}</span><span class="tb-kpi-lib">${libelle}</span></span>
      <span class="tb-kpi-val"><b>${valeur}</b>${tend}</span><small>${detail || "&nbsp;"}</small></button>`;
  const taux = X.entres ? X.signes / X.entres : 0;
  const indic = (lib, n, cls) => `<div class="tb-indic" tabindex="0" data-bulle="${echap(`${lib} : ${n} sur ${pluriel(X.entres, "prospect")} entré${X.entres > 1 ? "s" : ""} (${pourcent(n / X.entres)})`)}">
      <span class="tb-indic-lib"><i class="tb-puce ${cls}"></i>${lib}</span><b>${n}</b><span class="tb-indic-part">${pourcent(n / X.entres)}</span>
      <span class="tb-mini"><i class="${cls}" style="width:${(n / X.entres) * 100}%"></i></span></div>`;
  const z = el(`<div class="page-scroll tdb tb">
    <div class="tb-outils">
      <div class="segments tb-periodes" aria-label="Période">${'<span class="pilule"></span>'}${PERIODES_TDB.map(([v, l]) => `<button data-v="${v}">${l}</button>`).join("")}</div>
      <span class="tb-plage">${icTb("calendrier")}<span><b>${plageTdb(T.debut, T.fin)}</b><small>comparé au ${plageTdb(T.prec_debut, T.prec_fin)}</small></span></span>
      <span class="tb-espace"></span>
      <button class="btn tb-export" title="Chiffres de la période, au format CSV (Excel)">${icone("telecharger")}Exporter (CSV)</button>
    </div>
    <div class="tb-kpis">
      ${kpi("pipeline", "prospects", "Nouveaux prospects", K.nouveaux[0], tendance(K.nouveaux[0], K.nouveaux[1], T), "entrés sur la période")}
      ${kpi("clients", "signes", "Dossiers signés", K.signes[0], tendance(K.signes[0], K.signes[1], T), K.perdus[0] ? `${K.perdus[0]} perdu${K.perdus[0] > 1 ? "s" : ""} sur la période` : "sur la période")}
      ${kpi("clients", "euro", "Honoraires signés", euros(K.honoraires[0]), tendance(K.honoraires[0], K.honoraires[1], T, euros), "HT par an, dossiers signés", "accent")}
      ${kpi("pipeline", "pipeline", "Prospects en cours", P.en_cours, "", P.gain ? `${euros(P.gain)} HT/an potentiel` : "aujourd'hui")}
      ${kpi("pipeline", "relances", "Relances dues", dues, "", sous([[P.relances.retard, "en retard"], [P.relances.aujourdhui, "aujourd'hui"], [P.relances.sans_relance, "sans relance"]]) || "aujourd'hui", P.relances.retard > 0 ? "alerte" : "")}
    </div>
    <div class="tb-grille">
      <section class="tb-carte tb-z-transfo"><div class="tb-tete"><h3>Taux de transformation</h3><span class="tb-sous">prospects entrés → signés</span></div>
        ${X.entres ? `<div class="tb-transfo">
          <div class="tb-anneau" tabindex="0" data-bulle="${echap(`${X.signes} signé${X.signes > 1 ? "s" : ""} sur ${pluriel(X.entres, "prospect")} entré${X.entres > 1 ? "s" : ""} sur la période`)}">${anneau(taux)}
            <span class="tb-anneau-centre"><b>${pourcent(taux)}</b><small>signés</small></span></div>
          <div class="tb-indics"><div class="tb-indic-tete"><b>${X.entres}</b> prospect${X.entres > 1 ? "s" : ""} entré${X.entres > 1 ? "s" : ""}</div>
            ${indic("Signés", X.signes, "noir")}${indic("En cours", X.en_cours, "accent")}${indic("Perdus", X.perdus, "gris")}</div>
        </div>` : vide("Aucun prospect entré sur la période.")}</section>
      <section class="tb-carte tb-z-courbe"><div class="tb-tete"><h3>Évolution</h3>
          <div class="segments tb-mesures"><span class="pilule"></span><button data-v="gain">Honoraires signés</button><button data-v="nouveaux">Nouveaux prospects</button></div></div>
        <div class="tb-courbe-total"></div><div class="tb-courbe"></div></section>
      <section class="tb-carte tb-z-afaire"><div class="tb-tete"><h3>À faire</h3><span class="tb-compte">${d.a_faire.length || ""}</span></div><div class="tb-taches"></div></section>
      <section class="tb-carte tb-z-pipeline"><div class="tb-tete"><h3>Pipeline par étape</h3><span class="tb-sous">aujourd'hui</span></div><div class="tb-etapes"></div>
        <div class="tb-suivi">
          <button data-aller="livrables"><b>${L.en_signature}</b> lettre${L.en_signature > 1 ? "s" : ""} en signature${L.a_envoyer + L.a_finir ? `<small>${L.a_envoyer + L.a_finir} à envoyer</small>` : ""}</button>
          <button data-aller="onboarding"><b>${onbTotal}</b> onboarding${onbTotal > 1 ? "s" : ""} à traiter${onbTotal ? `<small>${sous([[O.a_envoyer, "à envoyer"], [O.a_relancer, "à relancer"], [O.a_ranger, "à ranger"]])}</small>` : ""}</button>
          <button data-aller="clients"><b>${C.actifs}</b> client${C.actifs > 1 ? "s" : ""} actif${C.actifs > 1 ? "s" : ""}${C.onboarding ? `<small>${C.onboarding} en onboarding</small>` : ""}</button>
        </div></section>
      <section class="tb-carte tb-z-signatures"><div class="tb-tete"><h3>Dernières signatures</h3><span class="tb-sous">${T.signatures.total ? `${T.signatures.total} sur la période` : ""}</span></div><div class="tb-signatures"></div></section>
      <section class="tb-carte tb-z-activite"><div class="tb-tete"><h3>Activité récente</h3></div><div class="tb-activite"></div></section>
      ${d.graphiques ? graphiquesTdb(d.graphiques, T) : ""}
    </div>
    ${d.graphiques ? completudeTdb(d.graphiques.completude) : ""}
  </div>`);
  zone.append(z);
  $$("[data-aller]", z).forEach((b) => (b.onclick = () => aller(b.dataset.aller)));
  segments($(".tb-periodes", z), S_TDB.periode, (v) => {
    S_TDB.periode = v;
    try { localStorage.setItem("crm-tdb-periode", v); } catch { /* navigation privée : choix non retenu */ }
    z.classList.add("tb-charge");
    rafraichirTableau();
  });
  $(".tb-export", z).onclick = () => exporterTableau(d);

  // Courbe : honoraires signés ou nouveaux prospects, par semaine ou par mois
  const boite = $(".tb-courbe", z), total = $(".tb-courbe-total", z);
  const courbe = () => {
    const somme = T.serie.reduce((s, x) => s + (S_TDB.mesure === "gain" ? x.gain : x.nouveaux), 0);
    const H = d.graphiques?.honoraires;
    total.innerHTML = S_TDB.mesure === "gain"
      ? `<b>${euros(somme)}</b><span>HT/an signés · ${T.libelle.toLowerCase()}</span>${tendance(somme, K.honoraires[1], T, euros)}${H ? `<small>Cumul ${H.annee} : ${euros(H.cumul_annee)}</small>` : ""}`
      : `<b>${somme}</b><span>prospect${somme > 1 ? "s" : ""} entré${somme > 1 ? "s" : ""} · ${T.libelle.toLowerCase()}</span>${tendance(somme, K.nouveaux[1], T)}`;
    dessinerCourbe(boite, T, S_TDB.mesure);
  };
  segments($(".tb-mesures", z), S_TDB.mesure, (v) => { S_TDB.mesure = v; courbe(); });
  requestAnimationFrame(courbe);
  let largeur = 0;
  new ResizeObserver(() => { if (boite.isConnected && boite.clientWidth !== largeur) { largeur = boite.clientWidth; dessinerCourbe(boite, T, S_TDB.mesure); } }).observe(boite);

  // À faire : les plus urgentes d'abord, 8 visibles, le reste sur demande
  const taches = $(".tb-taches", z);
  if (!d.a_faire.length) taches.append(el(vide("Rien à faire aujourd'hui.")));
  else {
    const t = el(`<table class="tb-table"><thead><tr><th>Dossier</th><th>Action</th><th class="tb-col-detail">Détail</th><th></th></tr></thead><tbody></tbody></table>`);
    d.a_faire.forEach((x, i) => {
      const [pastille, classe, detail] = TACHES[x.genre];
      const tr = ligneTdb(`<td><span class="tb-qui">${avatar(x.nom, "mini")}<b>${echap(x.nom)}</b></span></td>
        <td><span class="pastille ${classe}">${echap(pastille)}</span></td><td class="tb-col-detail tb-doux">${echap(detail(x) || "")}</td><td class="tb-chev">${icone("chevron")}</td>`, () => ouvrirCible(x));
      if (i >= TACHES_VISIBLES) tr.classList.add("cache", "en-plus");
      $("tbody", t).append(tr);
    });
    taches.append(t);
    if (d.a_faire.length > TACHES_VISIBLES) {
      const n = d.a_faire.length - TACHES_VISIBLES;
      const plus = el(`<button class="btn lien tdb-plus">Voir ${n} autre${n > 1 ? "s" : ""}</button>`);
      plus.onclick = () => { $$(".en-plus", taches).forEach((x) => x.classList.remove("cache")); plus.remove(); };
      taches.append(plus);
    }
  }

  // Pipeline par étape : une barre par étape (même échelle), honoraires récurrents de l'étape
  const max = Math.max(1, ...P.etapes.map((e) => e.n));
  const etapes = $(".tb-etapes", z);
  for (const e of P.etapes) {
    const b = el(`<button class="tb-etape" data-bulle="${echap(`${e.libelle} : ${pluriel(e.n, "prospect")}${e.gain ? ` · ${euros(e.gain)} HT/an` : ""}`)}">
        <span class="nom"><span class="point" style="background:${COULEUR_ETAPE[e.code]}"></span>${echap(e.libelle)}</span>
        <span class="tb-piste"><i style="width:${(e.n / max) * 100}%"></i></span><b>${e.n}</b><span class="gain">${e.gain ? `${euros(e.gain)}/an` : "–"}</span></button>`);
    b.onclick = () => aller("pipeline");
    etapes.append(b);
  }

  // Dernières signatures de la période
  const sig = $(".tb-signatures", z);
  const ONB = { EN_COURS: ["En cours", "p-orange"], TERMINE: ["Terminé", "p-vert"] };
  if (!T.signatures.lignes.length) sig.append(el(vide("Aucun dossier signé sur la période.")));
  else {
    const t = el(`<table class="tb-table"><thead><tr><th>Client</th><th>Signé le</th><th class="tb-col-type">Type</th><th class="num">Honoraires</th><th>Onboarding</th></tr></thead><tbody></tbody></table>`);
    for (const s of T.signatures.lignes) {
      const [lib, cls] = ONB[s.onboarding] || ["", ""];
      $("tbody", t).append(ligneTdb(`<td><span class="tb-qui">${avatar(s.nom, "mini")}<b>${echap(s.nom)}</b></span></td><td class="tb-doux">${dateCourte(s.date, s.date.slice(0, 4) !== T.fin.slice(0, 4))}</td>
        <td class="tb-col-type tb-doux">${echap(s.type)}</td><td class="num">${s.gain ? `${euros(s.gain)}<small>/an</small>` : "–"}</td>
        <td>${lib ? `<span class="pastille ${cls}">${lib}</span>` : '<span class="tb-doux">–</span>'}</td>`, () => ouvrirCible({ pid: s.pid, genre: "client_signe" })));
    }
    sig.append(t);
  }

  // Activité récente : lettres signées, clients signés, questionnaires reçus
  const act = $(".tb-activite", z);
  if (!d.activite.length) act.append(el(vide("Aucune activité récente.")));
  for (const x of d.activite) {
    const b = el(`<button class="tb-evt"><span class="tb-evt-date"><b>${+x.date.slice(8, 10)}</b><small>${MOIS_COURTS[+x.date.slice(5, 7) - 1]}</small></span>
        <span class="qui"><b>${echap(x.nom)}</b><small>${echap(EVENEMENTS[x.genre])}${x.detail ? ` · ${echap(x.detail)}` : ""}</small></span>${icone("chevron")}</button>`);
    b.onclick = () => ouvrirCible(x);
    act.append(b);
  }
  brancherBulles(z);
}

/** Ligne de tableau cliquable (souris et clavier). */
function ligneTdb(html, action) {
  const tr = document.createElement("tr");
  tr.className = "tb-ligne"; tr.tabIndex = 0; tr.innerHTML = html;
  tr.onclick = action;
  tr.onkeydown = (e) => { if (e.key === "Enter") action(); };
  return tr;
}

/** Anneau épais : part signée (arc noir) sur une piste grise. */
function anneau(t) {
  const r = 56, c = 2 * Math.PI * r, l = Math.max(0, Math.min(1, t)) * c;
  return `<svg class="tb-anneau-svg" viewBox="0 0 140 140" aria-hidden="true"><circle class="piste" cx="70" cy="70" r="${r}"/>
    ${l > 0 ? `<circle class="arc" cx="70" cy="70" r="${r}" transform="rotate(-90 70 70)" style="--c:${c.toFixed(1)}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c - l).toFixed(1)}"/>` : ""}</svg>`;
}

/** Valeur ronde au-dessus du maximum (1, 2, 2,5, 5 × 10ⁿ). */
function plafond(v, entier) {
  if (v <= 0) return entier ? 4 : 1000;
  const p = 10 ** Math.floor(Math.log10(v));
  const h = [1, 2, 2.5, 5, 10].map((m) => m * p).find((x) => x >= v && (!entier || Number.isInteger(x)));
  return entier ? Math.max(4, Math.ceil(h)) : h;
}
const eurosCourts = (v) => (v >= 1000 ? `${(v / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} k€` : `${v} €`);

/** Courbe SVG (ligne noire, points, aire légère), axe des mois ou des semaines, info-bulle et repère au survol. */
function dessinerCourbe(boite, T, mesure) {
  const pts = T.serie, W = Math.max(160, boite.clientWidth), H = 230, g = 46, dr = 14, h0 = 12, bas = 28;
  if (!W || !pts.length) return;
  const gain = mesure === "gain", val = (s) => (gain ? s.gain : s.nouveaux);
  const haut = plafond(Math.max(...pts.map(val)), !gain);
  const x = (i) => (pts.length === 1 ? (g + W - dr) / 2 : g + (i * (W - g - dr)) / (pts.length - 1));
  const y = (v) => h0 + (H - h0 - bas) * (1 - v / haut);
  const pas = T.pas === "mois";
  const nomPoint = (s) => (pas ? new Date(s.debut + "T12:00:00").toLocaleDateString("fr-FR", { month: "long", year: "numeric" })
    : `Semaine du ${dateCourte(s.debut, false)}${s.fin !== s.debut ? ` au ${dateCourte(s.fin, false)}` : ""}`);
  const bulle = (s) => `${nomPoint(s)} : ${gain ? `${euros(s.gain)} HT/an · ${s.signes ? `${pluriel(s.signes, "dossier")} signé${s.signes > 1 ? "s" : ""}` : "aucun dossier signé"}`
    : (s.nouveaux ? `${pluriel(s.nouveaux, "prospect")} entré${s.nouveaux > 1 ? "s" : ""}` : "aucun prospect entré")}`;
  const etiquette = (s, i) => (pas ? `${MOIS_COURTS[+s.debut.slice(5, 7) - 1]}${i === 0 || s.debut.slice(5, 7) === "01" ? ` ${s.debut.slice(2, 4)}` : ""}` : dateFr(s.debut));
  const tous = Math.max(1, Math.ceil(pts.length / Math.max(2, Math.floor((W - g) / 58))));
  const graduations = (Number.isInteger(haut / 2) || !gain ? [0, haut / 2, haut] : [0, haut]).filter((v) => gain || Number.isInteger(v));
  const ligne = pts.map((s, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(val(s)).toFixed(1)}`).join(" ");
  const aire = `${ligne} L${x(pts.length - 1).toFixed(1)} ${y(0)} L${x(0).toFixed(1)} ${y(0)} Z`;
  const larg = pts.length === 1 ? W - g - dr : (W - g - dr) / (pts.length - 1);
  boite.innerHTML = `<svg class="tb-courbe-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${echap(gain ? "Honoraires signés" : "Nouveaux prospects")} ${echap(T.libelle)}">
    <defs><linearGradient id="tb-degrade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="tb-deg-haut"/><stop offset="1" class="tb-deg-bas"/></linearGradient></defs>
    ${graduations.map((v) => `<line class="grille" x1="${g}" x2="${W - dr}" y1="${y(v)}" y2="${y(v)}"/><text class="axe" x="${g - 8}" y="${y(v) + 4}" text-anchor="end">${gain ? eurosCourts(v) : v}</text>`).join("")}
    ${pts.map((s, i) => (i === pts.length - 1 || (i % tous === 0 && (tous === 1 || pts.length - 1 - i >= tous / 2)))
      ?`<text class="axe" x="${x(i)}" y="${H - 8}" text-anchor="${pts.length > 1 && i === 0 ? "start" : pts.length > 1 && i === pts.length - 1 ? "end" : "middle"}">${etiquette(s, i)}</text>` : "").join("")}
    <path class="aire" d="${aire}" fill="url(#tb-degrade)"/>
    <line class="repere" x1="0" x2="0" y1="${h0}" y2="${H - bas}"/>
    <path class="ligne" d="${ligne}"/>
    ${pts.map((s, i) => `<circle class="pt${i === pts.length - 1 ? " dernier" : ""}" data-i="${i}" cx="${x(i)}" cy="${y(val(s))}" r="3.5"/>`).join("")}
    ${pts.map((s, i) => `<rect class="cible" data-i="${i}" tabindex="0" x="${(x(i) - larg / 2).toFixed(1)}" y="0" width="${larg.toFixed(1)}" height="${H - bas + 6}" data-bulle="${echap(bulle(s))}" aria-label="${echap(bulle(s))}"/>`).join("")}
  </svg>`;
  const svg = $("svg", boite), repere = $(".repere", svg);
  const montrer = (i) => {
    $$(".pt", svg).forEach((p) => p.classList.toggle("actif", +p.dataset.i === i));
    repere.setAttribute("x1", x(i)); repere.setAttribute("x2", x(i)); repere.classList.toggle("visible", i >= 0);
  };
  $$(".cible", svg).forEach((r) => { r.onmouseenter = r.onfocus = () => montrer(+r.dataset.i); r.onmouseleave = r.onblur = () => montrer(-1); });
}

/** Info-bulle unique des graphiques : suit la souris (ou le focus clavier), valeur exacte. */
function brancherBulles(racine) {
  let b = $("#gr-bulle");
  if (!b) { b = el('<div id="gr-bulle" role="tooltip"></div>'); document.body.append(b); }
  b.classList.remove("visible");
  const montrer = (cible, x, y) => {
    b.textContent = cible.dataset.bulle;
    b.classList.add("visible");
    const l = Math.min(x + 14, innerWidth - b.offsetWidth - 8), h = y - b.offsetHeight - 12;
    b.style.left = `${Math.max(8, l)}px`; b.style.top = `${h < 8 ? y + 18 : h}px`;
  };
  racine.addEventListener("mousemove", (e) => { const c = e.target.closest("[data-bulle]"); c ? montrer(c, e.clientX, e.clientY) : b.classList.remove("visible"); });
  racine.addEventListener("mouseleave", () => b.classList.remove("visible"));
  racine.addEventListener("focusin", (e) => { const c = e.target.closest("[data-bulle]"); if (c) { const r = c.getBoundingClientRect(); montrer(c, r.left + r.width / 2, r.top); } });
  racine.addEventListener("focusout", () => b.classList.remove("visible"));
}

/** Barres horizontales : [{libelle, sous, n, n2 (part foncée, facultative), cols, bulle}] ; même échelle dans la carte. */
function barresTdb(lignes, entetes, max, centre = false) {
  max = Math.max(1, max ?? Math.max(...lignes.map((l) => l.n)));
  return `<div class="tb-barres${centre ? " centre" : ""}" style="--tb-cols:${entetes.length}">
    <div class="tb-barres-entete"><span></span><span></span>${entetes.map((e) => `<span>${e}</span>`).join("")}</div>
    ${lignes.map((l) => `<div class="tb-barre" tabindex="0" data-bulle="${echap(l.bulle)}" aria-label="${echap(l.bulle)}">
        <span class="tb-barre-nom">${echap(l.libelle)}${l.sous ? `<small>${echap(l.sous)}</small>` : ""}</span>
        <span class="tb-barre-piste"><i style="width:${(l.n / max) * 100}%">${l.n2 !== undefined ? `<i class="fonce" style="width:${l.n ? (l.n2 / l.n) * 100 : 0}%"></i>` : ""}</i></span>
        ${l.cols.map((c) => `<span class="tb-barre-val">${c}</span>`).join("")}</div>`).join("")}</div>`;
}

/** Canaux d'acquisition, entonnoir de conversion, motifs de perte : sur la période choisie (calculés par le serveur). */
function graphiquesTdb(g, T) {
  const vide = (t) => `<div class="tb-vide">${t}</div>`;
  const canaux = g.canaux.length ? barresTdb(g.canaux.map((c) => ({
    libelle: c.libelle, n: c.n, n2: c.signes, cols: [c.n, `${c.signes}<small>${pourcent(c.taux)}</small>`],
    sous: c.precisions.map((p) => `${p.libelle} ${p.n}`).join(" · "),
    bulle: `${c.libelle} : ${pluriel(c.n, "prospect")} entré${c.n > 1 ? "s" : ""}, ${c.signes} signé${c.signes > 1 ? "s" : ""} (${pourcent(c.taux)})`
      + (c.precisions.length ? ` · ${c.precisions.map((p) => `${p.libelle} : ${p.n}`).join(", ")}` : ""),
  })), ["Entrés", "Signés"]) : vide("Aucun prospect entré sur la période.");
  const e0 = g.entonnoir[0].n;
  const entonnoir = e0 ? barresTdb(g.entonnoir.map((e) => ({
    libelle: e.libelle, n: e.n, cols: [e.n, e.passage === null ? "" : pourcent(e.passage)],
    bulle: `${e.libelle} : ${pluriel(e.n, "prospect")}` + (e.passage === null ? "" : ` · ${pourcent(e.passage)} de l'étape précédente · ${pourcent(e.depuis_entree)} des entrées`),
  })), ["Prospects", "Passage"], e0, true) : vide("Aucun prospect entré sur la période.");
  const P = g.pertes;
  const pertes = P.total ? barresTdb(P.motifs.map((m) => ({
    libelle: m.libelle, n: m.n, cols: [m.n, pourcent(m.part)], bulle: `${m.libelle} : ${pluriel(m.n, "prospect")} perdu${m.n > 1 ? "s" : ""} (${pourcent(m.part)})`,
  })), ["Perdus", "Part"]) : vide("Aucun prospect perdu sur la période.");
  const per = `<span class="tb-sous">${echap(T.libelle)}</span>`;
  return `<section class="tb-carte tb-z-canaux"><div class="tb-tete"><h3>Canaux d'acquisition</h3>
      <span class="tb-legende"><i class="clair"></i>Entrés<i class="fonce"></i>Signés</span></div>${canaux}</section>
    <section class="tb-carte tb-z-entonnoir"><div class="tb-tete"><h3>Entonnoir de conversion</h3>${per}</div>${entonnoir}</section>
    <section class="tb-carte tb-z-pertes"><div class="tb-tete"><h3>Motifs de perte</h3>${per}</div>${pertes}</section>`;
}

/** Complétude des données (toutes les fiches) : une ligne discrète, en orange sous 80 %. */
function completudeTdb(C) {
  if (!C.fiches) return "";
  const part = (n, sur, lib) => {
    if (!sur) return "";
    const t = n / sur;
    return `<span class="${t < 0.8 ? "gr-faible" : ""}" tabindex="0" data-bulle="${echap(`${lib} : ${n} fiche${n > 1 ? "s" : ""} sur ${sur}`)}">${lib} <b>${pourcent(t)}</b></span>`;
  };
  return `<div class="gr-completude tb-completude"><span class="tb-doux">Complétude des fiches</span>${[part(C.source, C.fiches, "Source"), part(C.entree, C.fiches, "Date d'entrée"),
    part(C.signature, C.clients, "Date de signature (clients)")].filter(Boolean).join("")}</div>`;
}

/** Export CSV (séparateur « ; », virgule décimale : s'ouvre tel quel dans Excel) des chiffres affichés. */
function exporterTableau(d) {
  const T = d.periode, K = T.kpi, g = d.graphiques, n = (v) => String(Math.round(v * 100) / 100).replace(".", ",");
  const evo = (a, b) => (b ? `${n(((a - b) / b) * 100)} %` : "");
  const lignes = [
    ["Tableau de bord CRM Cabinet", `Période : ${T.libelle}`, `Du ${T.debut} au ${T.fin}`, `Comparée au ${T.prec_debut} – ${T.prec_fin}`], [],
    ["Indicateur", "Période", "Période précédente", "Évolution"],
    ["Nouveaux prospects", K.nouveaux[0], K.nouveaux[1], evo(...K.nouveaux)],
    ["Dossiers signés", K.signes[0], K.signes[1], evo(...K.signes)],
    ["Honoraires signés (HT/an)", n(K.honoraires[0]), n(K.honoraires[1]), evo(...K.honoraires)],
    ["Prospects perdus", K.perdus[0], K.perdus[1], evo(...K.perdus)], [],
    ["Aujourd'hui", "Nombre"], ["Prospects en cours", d.prospects.en_cours], ["Gain potentiel (HT/an)", n(d.prospects.gain)],
    ["Relances en retard", d.prospects.relances.retard], ["Relances du jour", d.prospects.relances.aujourdhui], ["Sans relance prévue", d.prospects.relances.sans_relance],
    ["Lettres en signature", d.lettres.en_signature], ["Clients actifs", d.clients.actifs], [],
    ["Transformation (prospects entrés sur la période)", "Entrés", "Signés", "En cours", "Perdus", "Taux"],
    ["", T.transformation.entres, T.transformation.signes, T.transformation.en_cours, T.transformation.perdus, T.transformation.entres ? `${n((T.transformation.signes / T.transformation.entres) * 100)} %` : ""], [],
    [T.pas === "mois" ? "Mois" : "Semaine (début)", "Fin", "Nouveaux prospects", "Dossiers signés", "Honoraires signés (HT/an)"],
    ...T.serie.map((s) => [s.debut, s.fin, s.nouveaux, s.signes, n(s.gain)]), [],
    ["Pipeline par étape", "Prospects", "Honoraires (HT/an)"], ...d.prospects.etapes.map((e) => [e.libelle, e.n, n(e.gain)]),
  ];
  if (g) {
    lignes.push([], ["Canal d'acquisition", "Entrés", "Signés", "Taux"], ...g.canaux.map((c) => [c.libelle, c.n, c.signes, `${n(c.taux * 100)} %`]),
      [], ["Entonnoir", "Prospects", "Passage"], ...g.entonnoir.map((e) => [e.libelle, e.n, e.passage === null ? "" : `${n(e.passage * 100)} %`]),
      [], ["Motif de perte", "Perdus", "Part"], ...g.pertes.motifs.map((m) => [m.libelle, m.n, `${n(m.part * 100)} %`]));
  }
  const cellule = (v) => { const s = String(v ?? ""); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = "﻿" + lignes.map((l) => l.map(cellule).join(";")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `tableau-de-bord-${T.code}-${T.fin}.csv`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast("Export CSV téléchargé.");
}

// ---------- Pipeline ----------
const COULEUR_ETAPE = { A_QUALIFIER: "var(--e-gris)", RDV_DECOUVERTE: "var(--e-orange)", PROPOSITION_ENVOYEE: "var(--e-bleu)", LETTRE_ENVOYEE: "var(--e-vert)" };
const enCours = () => S.etat.prospects.filter((p) => p.statut === "PROSPECT");

function sousTitrePipeline() {
  const ps = enCours(), gain = ps.reduce((s, p) => s + p.recurrent, 0);
  return `${ps.length} prospect${ps.length > 1 ? "s" : ""} en cours` + (gain ? ` · ${euros(gain)} HT/an de gain potentiel` : "");
}
/** En-tête du pipeline, à droite : nombre de prospects en cours et gain potentiel total, bien lisible. */
function majResumePipeline() {
  const outils = $(".entete .outils");
  if (!outils) return;
  let r = $(".resume-pipeline", outils);
  if (S.page !== "pipeline") return r?.remove();
  if (!r) { r = el('<div class="resume-pipeline"></div>'); outils.prepend(r); }
  const ps = enCours(), gain = ps.reduce((s, p) => s + p.recurrent, 0);
  r.innerHTML = `<div class="rp-gain"><b>${gain ? euros(gain) : "0 €"}</b><span>HT/an</span></div>
    <div class="rp-sous">Gain potentiel · ${ps.length} prospect${ps.length > 1 ? "s" : ""} en cours</div>`;
}

/** « À relancer » : relance en retard ou du jour, et prospects « sans relance prévue ». Les relances à venir (7 jours)
 *  sont seulement signalées en orange sur les cartes. */
const HORIZON_RELANCE = 7;
function joursAvantRelance(p) { return p.prochaine_relance ? joursEntre(S.etat.aujourdhui, p.prochaine_relance) : null; }
function aRelancer(p) { const j = joursAvantRelance(p); return p.alertes.length > 0 || (j !== null && j <= 0); }

function prospectsFiltres() {
  const q = S.recherche.trim().toLowerCase();
  const ls = enCours().filter((p) => {
    if (q && !`${p.denomination} ${p.code}`.toLowerCase().includes(q)) return false;
    if (S.filtre === "RELANCER" && !aRelancer(p)) return false;
    return true;
  });
  // À relancer : les plus urgentes en haut de chaque colonne
  if (S.filtre === "RELANCER") ls.sort((a, b) => (joursAvantRelance(a) ?? -999) - (joursAvantRelance(b) ?? -999));
  return ls;
}

function pagePipeline(zone) {
  const barre = el(`<div class="barre">
      <label class="recherche">${icone("recherche")}<input class="saisie" placeholder="Rechercher un prospect, un code…" value="${echap(S.recherche)}"></label>
      <div class="segments" id="filtres"><span class="pilule"></span>
        <button data-v="TOUS">Tous <span class="compte" id="nb-tous"></span></button><button data-v="RELANCER">À relancer <span class="compte" id="nb-relancer"></span></button></div>
      <span class="espace"></span>
      <button class="btn principal" id="nouveau">${icone("plus")} Nouveau prospect</button>
    </div>`);
  zone.append(barre);
  const champ = $("input", barre);
  champ.oninput = () => { S.recherche = champ.value; remplirColonnes(); };
  segments($("#filtres", barre), S.filtre, (v) => { S.filtre = v; remplirColonnes(true); });
  $("#nouveau", barre).onclick = () => nouveauProspect();
  const parcours = el(`<div class="parcours"></div>`);
  R().etapes.forEach(([code, libelle], i) => {
    const col = el(`<div class="colonne" data-etape="${code}">
        <div class="tete"><span class="point" style="background:${COULEUR_ETAPE[code]}"></span>
          <span class="titre" title="${echap(libelle)}">${echap(libelle)}</span><span class="nb"></span><span class="total cache"></span></div>
        <div class="corps"></div>
        ${i < 3 ? `<span class="noeud" style="color:${COULEUR_ETAPE[R().etapes[i + 1][0]]}">${icone("chevron")}</span>` : ""}
      </div>`);
    parcours.append(col);
  });
  zone.append(parcours);
  remplirColonnes();
}

/** Remplit les colonnes. doux : fondu enchaîné (filtre). arrivee : id de la carte à déplier. */
function remplirColonnes(doux = false, arrivee = null) {
  if (S.page !== "pipeline" || !$(".parcours")) return;
  majResumePipeline();
  const nbR = enCours().filter(aRelancer).length;
  $("#nb-tous").textContent = enCours().length; $("#nb-relancer").textContent = nbR;
  $("#filtres .pilule") && segmentsReplacer($("#filtres"));
  const liste = prospectsFiltres();
  $(".bandeau-relance")?.remove();
  if (S.filtre === "RELANCER") {  // le filtre s'explique : ce qu'il montre, ou pourquoi c'est vide
    const prochaine = enCours().filter((p) => p.prochaine_relance).sort((a, b) => a.prochaine_relance.localeCompare(b.prochaine_relance))[0];
    $(".parcours").before(el(`<div class="bandeau-relance">${icone("mail")}<span>${liste.length
      ? `<b>${liste.length} prospect${liste.length > 1 ? "s" : ""} à relancer</b> : relances en retard ou du jour, et prospects sans relance prévue.`
      : `<b>Rien à relancer aujourd'hui.</b>${prochaine ? ` Prochaine relance : ${echap(prochaine.denomination)}, le ${dateFr(prochaine.prochaine_relance, true)}.` : ""}`}</span></div>`));
  }
  for (const col of $$(".colonne")) {
    const etape = col.dataset.etape, ps = liste.filter((p) => p.etape === etape);
    const corps = $(".corps", col);
    const total = ps.reduce((s, p) => s + p.recurrent, 0);
    $(".nb", col).textContent = ps.length;
    const t = $(".total", col); t.textContent = total ? `${euros(total)}/an` : ""; t.classList.toggle("cache", !total);
    t.title = "Honoraires récurrents de la colonne, sur un an";
    corps.innerHTML = ps.length ? "" : `<div class="vide">Glissez un prospect ici</div>`;
    for (const p of ps) {
      const c = carte(p);
      if (p.id === arrivee) c.classList.add("deploie");
      corps.append(c);
    }
    if (doux && MOUVEMENT) { corps.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 260, easing: "cubic-bezier(.33,1,.68,1)" }); }
  }
}

function carte(p) {
  const contact = (p.contacts || [])[0] || {};
  const nomContact = [contact.prenom, contact.nom].filter(Boolean).join(" ");
  const auj = S.etat.aujourdhui;
  const badges = [];
  const nl = S.nonLus[p.id];
  if (p.prochaine_relance) {
    if (p.alertes.includes("RELANCE_EN_RETARD")) badges.push(["rouge", `Relance ${dateFr(p.prochaine_relance)} · en retard`]);
    else if (p.prochaine_relance === auj) badges.push(["vert", "Relance aujourd'hui"]);
    else {
      const j = joursEntre(auj, p.prochaine_relance);  // bientôt : en orange, en jours
      badges.push(j <= HORIZON_RELANCE ? ["orange", j === 1 ? "Relance demain" : `Relance dans ${j} j`] : ["gris", `Relance ${dateFr(p.prochaine_relance)}`]);
    }
  }
  if (p.alertes.includes("SANS_RELANCE")) badges.push(["orange", R().alertes.SANS_RELANCE]);
  if (p.en_creation) badges.push(["violet", "Création"]);
  if (p.etape === "LETTRE_ENVOYEE") badges.push(["orange", "À signer" + (p.etape_le ? ` · depuis le ${dateFr(p.etape_le)}` : "")]);
  const j = p.derniere_activite ? joursEntre(p.derniere_activite, auj) : null;
  const delai = parseInt(S.etat.parametres.DelaiSansActiviteJours, 10) || 15;
  const gain = [p.recurrent ? `${euros(p.recurrent)} HT/an` : "", p.ponctuel ? `${euros(p.ponctuel)} HT ponctuel` : ""].filter(Boolean).join(" · ");
  const c = el(`<article class="carte" data-id="${p.id}">
      <div class="haut">${avatar(nomContact || p.denomination)}
        <div style="min-width:0"><div class="nom">${echap(p.denomination)}</div>
          <div class="meta">${echap([p.code, nomContact].filter(Boolean).join(" · "))}</div></div>
        <button class="menu" title="Actions">${icone("points")}</button></div>
      ${badges.length || nl ? `<div class="badges">${nl ? `<button class="pastille p-message" data-a="messages" title="${echap(`${nl.de} : « ${nl.objet} »`)}"><span class="point-message"></span>${nl.non_lus} nouveau${nl.non_lus > 1 ? "x" : ""} message${nl.non_lus > 1 ? "s" : ""}</button>` : ""}${badges.map(([f, t]) => `<span class="pastille p-${f}">${echap(t)}</span>`).join("")}</div>` : ""}
      <button class="gain ${gain ? "" : "vide"}" title="Gain potentiel : honoraires récurrents sur un an · missions ponctuelles">${gain ? echap(gain) : "＋ Gain potentiel"}</button>
      <div class="bas"><span class="activite ${j === 0 ? "jour" : j === null || j >= delai ? "ancienne" : ""}">${j === null ? "Aucune activité" : j === 0 ? "Aujourd'hui" : `Il y a ${j} j`}</span>
        <button class="btn ${p.etape === "LETTRE_ENVOYEE" ? "principal" : ""}" data-a="signee">Lettre signée</button>
        <button class="btn" data-a="perdu">Perdu</button></div>
    </article>`);
  $(".menu", c).onclick = (ev) => { ev.stopPropagation(); menuCarte(ev.currentTarget, p); };
  $('[data-a="messages"]', c)?.addEventListener("click", (ev) => { ev.stopPropagation(); ouvrirFiche(p.id, "echanges"); });
  if (nl) c.classList.add("a-message");
  $(".gain", c).onclick = (ev) => { ev.stopPropagation(); fenetreHonoraires(p); };
  $('[data-a="signee"]', c).onclick = (ev) => { ev.stopPropagation(); fenetreSignee(p); };
  $('[data-a="perdu"]', c).onclick = (ev) => { ev.stopPropagation(); fenetrePerdu(p); };
  geste(c, p);
  return c;
}

function menuCarte(ancre, p) {
  const items = [["Déplacer vers…", null]];
  for (const [e, l] of R().etapes) if (e !== p.etape) items.push(["    " + l, () => deplacer(p.id, e)]);
  items.push("-");
  if (p.prochaine_relance) {
    items.push(["Préparer le mail de relance", () => fenetreMailRelance(p)]);
    items.push(["Relance faite", () => relanceFaite(p)]);
  }
  items.push(["Prévoir une relance…", () => fenetreRelance(p)], ["Saisir le gain potentiel…", () => fenetreHonoraires(p)], "-",
    ["Lettre de mission signée…", () => fenetreSignee(p)], ["Marquer perdu…", () => fenetrePerdu(p)], "-",
    ["Supprimer définitivement…", () => fenetreSupprimer(p)]);
  menu(ancre, items);
}

async function executer(promesse, message) {
  try {
    const r = await promesse;
    if (r.annulation) S.etat.annulation = r.annulation;
    await charger();
    if (message) toast(message, S.etat.annulation?.annuler ? { action: "Annuler", auClic: annuler } : {});
    return r;
  } catch (e) { signalerErreur(e); throw e; }
}

async function deplacer(pid, etape, deposee = false) {
  const p = S.etat.prospects.find((x) => x.id === pid);
  await executer(api("POST", `/api/prospects/${pid}/deplacer`, { etape }), `${p.denomination} : ${R().etapes.find(([e]) => e === etape)[1]}.`);
  remplirColonnes(false, deposee ? null : pid);
  const i = R().etapes.findIndex(([e]) => e === etape);
  const noeud = $$(".noeud")[i - 1];
  if (noeud && MOUVEMENT) { noeud.classList.remove("pulse"); void noeud.offsetWidth; noeud.classList.add("pulse"); }
}

async function relanceFaite(p) {
  const r = await executer(api("POST", `/api/prospects/${p.id}/relance-faite`, {}), null);
  toast(r.resultat ? `Relance notée. Prochaine relance le ${dateFr(r.resultat, true)}.` : "Relance notée.", { action: "Annuler", auClic: annuler });
  rafraichirPage();
}

function rafraichirPage() {
  if (S.page === "pipeline") remplirColonnes();
  if (S.page === "tableau") rafraichirTableau();
  majComptesMenu();
  const fiche = $(".fenetre[data-fiche]");
  if (fiche) remplirFiche(fiche);
}

/** Glisser-déposer : après 6 px, la carte suit le pointeur et bascule autour de son centre (pendule amorti) ; déposée sur
 *  une colonne, elle glisse jusqu'à sa place et se redresse. Un simple clic ouvre la fiche. */
function geste(c, p) {
  c.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0 || ev.target.closest("button")) return;
    const depart = { x: ev.clientX, y: ev.clientY };
    let flottante = null, colonne = null;
    const rect = c.getBoundingClientRect();
    const prise = { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
    const etat = { x: ev.clientX, y: ev.clientY, px: ev.clientX, vx: 0, angle: 0, elan: 0, echelle: 1, anim: 0 };

    const pas = () => {
      const dx = etat.x - etat.px; etat.px = etat.x;
      etat.vx = etat.vx * 0.6 + dx * 0.4;
      const cible = MOUVEMENT ? Math.max(-14, Math.min(14, etat.vx * 0.9)) : 0;
      etat.elan = (etat.elan + (cible - etat.angle) * 0.12) * 0.8; etat.angle += etat.elan;
      etat.echelle += (1.03 - etat.echelle) * 0.2;
      flottante.style.transform = `translate(${etat.x - prise.x}px, ${etat.y - prise.y}px) rotate(${etat.angle}deg) scale(${etat.echelle})`;
      etat.anim = requestAnimationFrame(pas);
    };
    const bouger = (e) => {
      etat.x = e.clientX; etat.y = e.clientY;
      if (!flottante) {
        if (Math.abs(e.clientX - depart.x) + Math.abs(e.clientY - depart.y) < 6) return;
        S.geste = true;
        flottante = c.cloneNode(true);
        flottante.classList.add("suspendue");
        Object.assign(flottante.style, { left: "0px", top: "0px", width: rect.width + "px", transformOrigin: "50% 50%" });
        document.body.append(flottante);
        c.classList.add("fantome");
        document.body.style.cursor = "grabbing";
        etat.anim = requestAnimationFrame(pas);
      }
      flottante.style.display = "none";
      const sous = document.elementFromPoint(e.clientX, e.clientY)?.closest(".colonne") || null;
      flottante.style.display = "";
      if (sous !== colonne) {
        colonne?.classList.remove("survol");
        colonne = sous && sous.dataset.etape !== p.etape ? sous : null;
        colonne?.classList.add("survol");
      }
    };
    const lacher = async () => {
      removeEventListener("pointermove", bouger); removeEventListener("pointerup", lacher); removeEventListener("pointercancel", lacher);
      if (!flottante) { ouvrirFiche(p.id); return; }
      cancelAnimationFrame(etat.anim);
      document.body.style.cursor = "";
      colonne?.classList.remove("survol");
      const depuis = flottante.getBoundingClientRect();
      if (colonne) {
        const etape = colonne.dataset.etape;
        try { await deplacer(p.id, etape, true); } catch { /* erreur déjà signalée : la carte revient */ }
      }
      const cible = $(`.carte[data-id="${p.id}"]`);
      atterrir(flottante, etat, prise, cible);
      S.geste = false;
    };
    addEventListener("pointermove", bouger); addEventListener("pointerup", lacher); addEventListener("pointercancel", lacher);
  });
}

/** La carte en l'air glisse jusqu'à sa place (nouvelle ou d'origine), se redresse, puis la vraie carte prend le relais. */
function atterrir(flottante, etat, prise, cible) {
  if (!cible) { flottante.remove(); return; }
  cible.classList.remove("fantome"); cible.classList.add("cachee");
  const r = cible.getBoundingClientRect();
  flottante.style.width = r.width + "px";
  const fin = () => { cible.classList.remove("cachee"); flottante.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160 }).onfinish = () => flottante.remove(); };
  if (!MOUVEMENT) { flottante.remove(); cible.classList.remove("cachee"); return; }
  const a = flottante.animate([
    { transform: `translate(${etat.x - prise.x}px, ${etat.y - prise.y}px) rotate(${etat.angle}deg) scale(${etat.echelle})` },
    { transform: `translate(${r.left}px, ${r.top}px) rotate(0deg) scale(1)`, boxShadow: "0 4px 16px var(--ombre)" },
  ], { duration: 340, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" });
  a.onfinish = fin;
}

/** Remet la pilule sous le bouton actif (son texte a changé de largeur, ex. un compteur). */
function segmentsReplacer(conteneur) {
  const b = $("button.actif", conteneur), pilule = $(".pilule", conteneur);
  if (b && pilule) { pilule.style.left = b.offsetLeft + "px"; pilule.style.width = b.offsetWidth + "px"; }
}

// ---------- Pilule glissante ----------
function segments(conteneur, valeur, auChoix) {
  const pilule = $(".pilule", conteneur);
  const placer = (b, anime) => {
    if (!anime) pilule.style.transition = "none";
    pilule.style.left = b.offsetLeft + "px"; pilule.style.width = b.offsetWidth + "px";
    if (!anime) { void pilule.offsetWidth; pilule.style.transition = ""; }
    $$("button", conteneur).forEach((x) => x.classList.toggle("actif", x === b));
  };
  const boutons = $$("button", conteneur);
  requestAnimationFrame(() => placer(boutons.find((b) => b.dataset.v === valeur) || boutons[0], false));
  boutons.forEach((b) => b.onclick = () => { placer(b, true); auChoix(b.dataset.v); });
  return { placer };
}

// ---------- Menus ----------
function fermerMenus() { $$(".menu-flottant").forEach((m) => m.remove()); }
function menu(ancre, items) {
  fermerMenus();
  const m = el(`<div class="menu-flottant" role="menu"></div>`);
  for (const it of items) {
    if (it === "-") { m.append(el("<hr>")); continue; }
    const [libelle, fn] = it;
    if (!fn) { m.append(el(`<div class="titre-menu">${echap(libelle)}</div>`)); continue; }
    const b = el(`<button role="menuitem">${echap(libelle.trim())}</button>`);
    if (libelle.startsWith("    ")) b.style.paddingLeft = "22px";
    b.onclick = () => { fermerMenus(); fn(); };
    m.append(b);
  }
  document.body.append(m);
  const r = ancre.getBoundingClientRect(), mr = m.getBoundingClientRect();
  m.style.left = Math.min(r.left, innerWidth - mr.width - 10) + "px";
  m.style.top = (r.bottom + mr.height + 6 > innerHeight ? r.top - mr.height - 6 : r.bottom + 6) + "px";
  setTimeout(() => addEventListener("pointerdown", function dehors(e) {
    if (!m.contains(e.target)) { m.remove(); removeEventListener("pointerdown", dehors); }
  }), 0);
}

// ---------- Fenêtres ----------
function fenetre({ titre, sous = "", corps = "", pied = "", classe = "", auFermer = null }) {
  const v = el(`<div class="voile"><div class="fenetre ${classe}" role="dialog" aria-modal="true">
      <div class="f-tete"><div style="min-width:0"><h2>${titre}</h2>${sous ? `<div class="sous">${sous}</div>` : ""}</div>
        <button class="rond fermer" title="Fermer (Échap)">${icone("fermer")}</button></div>
      <div class="f-corps">${corps}</div>${pied ? `<div class="f-pied">${pied}</div>` : ""}</div></div>`);
  const f = $(".fenetre", v);
  const fermer = () => {
    if (!v.isConnected || v.classList.contains("part")) return;
    removeEventListener("keydown", echap_);
    auFermer?.();
    v.classList.add("part"); setTimeout(() => v.remove(), MOUVEMENT ? 180 : 0);
  };
  const echap_ = (e) => { if (e.key === "Escape" && $("#couche-modales").lastElementChild === v) fermer(); };
  addEventListener("keydown", echap_);
  $(".fermer", f).onclick = fermer;
  v.addEventListener("pointerdown", (e) => { if (e.target === v) v.dataset.dehors = "1"; });
  v.addEventListener("pointerup", (e) => { if (e.target === v && v.dataset.dehors) fermer(); delete v.dataset.dehors; });
  $("#couche-modales").append(v);
  f.fermer = fermer;
  setTimeout(() => $("input:not([type=checkbox]):not([type=radio]), select, textarea", f)?.focus(), 60);
  return f;
}

function erreursChamps(f, champs = {}) {
  $$(".msg-erreur[data-pour]", f).forEach((m) => m.remove());
  $$(".saisie.erreur", f).forEach((x) => x.classList.remove("erreur"));
  for (const [cle, msg] of Object.entries(champs)) {
    const champ = $(`[name="${cle}"]`, f);
    if (champ) { champ.classList.add("erreur"); champ.closest(".champ")?.append(el(`<div class="msg-erreur" data-pour="${cle}">${echap(msg)}</div>`)); }
    else toast(msg, { erreur: true });
  }
}

const champ = (nom, libelle, controle, facultatif = false) =>
  `<div class="champ"><label for="c-${nom}">${libelle}${facultatif ? ' <span class="facultatif">(facultatif)</span>' : ""}</label>${controle}</div>`;
const saisie = (nom, valeur = "", attrs = "") => `<input id="c-${nom}" name="${nom}" class="saisie" value="${echap(valeur)}" ${attrs}>`;
const liste = (nom, options, valeur = "") => `<select id="c-${nom}" name="${nom}" class="saisie">${Object.entries(options)
  .map(([k, l]) => `<option value="${echap(k)}" ${k === valeur ? "selected" : ""}>${echap(l)}</option>`).join("")}</select>`;
const zoneTexte = (nom, valeur = "", attrs = "") => `<textarea id="c-${nom}" name="${nom}" class="saisie" ${attrs}>${echap(valeur)}</textarea>`;
/** Champ qui n'apparaît que si une réponse le demande (ex. « Cabinet précédent » après « Reprise d'un confrère ») :
 *  il se déplie en douceur ; replié, il n'est ni visible ni atteignable au clavier. */
const revele = (html, ouvert, cle = "") => `<div class="revele ${ouvert ? "ouvert" : ""}" data-revele="${cle}" ${ouvert ? "" : "inert"}><div>${html}</div></div>`;
function ouvrirRevele(bloc, ouvert) {
  bloc.classList.toggle("ouvert", ouvert); bloc.toggleAttribute("inert", !ouvert);
  if (ouvert) setTimeout(() => $("input", bloc)?.focus(), 200);
}
function brancherReprise(zone) {
  const origine = $('[name="origine"]', zone), bloc = $('[data-revele="reprise"]', zone);
  if (origine && bloc) origine.addEventListener("change", () => ouvrirRevele(bloc, origine.value === "REPRISE"));
  const source = $('[name="source"]', zone), autre = $('[data-revele="source"]', zone);
  if (source && autre) source.addEventListener("change", () => ouvrirRevele(autre, source.value === "AUTRE"));
  const plusTard = $('[name="cabinet_plus_tard"]', zone), cabinet = $('[name="cabinet_precedent"]', zone);
  const suivre = () => { if (!plusTard || !cabinet) return; cabinet.disabled = plusTard.checked; if (plusTard.checked) cabinet.value = ""; };
  plusTard?.addEventListener("change", suivre); suivre();
  brancherMissions(zone);
}
/** Origines selon la forme : une entreprise individuelle se crée, elle n'est pas une société. */
const originesDe = (typePro) => (typePro === "EI" ? R().origines_ei : R().origines);
/** Champs « Autre (précisez) » et « Cabinet précédent » (avec « À renseigner plus tard »), communs à l'assistant et à la fiche. */
function champsSuivi(v, pro) {
  return `${revele(champ("source_autre", "Précisez la source", saisie("source_autre", v.source_autre || "", 'maxlength="80" placeholder="ex. salon, ancien client, LinkedIn…"')), v.source === "AUTRE", "source")}
    ${pro ? revele(`${champ("cabinet_precedent", "Cabinet précédent", saisie("cabinet_precedent", v.cabinet_precedent || ""))}
      <label class="case"><input type="checkbox" name="cabinet_plus_tard" ${v.cabinet_plus_tard ? "checked" : ""}>À renseigner plus tard
        <span class="facultatif">(obligatoire avant d'envoyer la lettre de mission)</span></label>`, v.origine === "REPRISE", "reprise") : ""}`;
}
/** Missions d'une entreprise individuelle : LMNP fait partie des BIC, il n'apparaît que si « BIC (déclaration 2031) » est coché. */
const MISSION_BIC = "BIC (déclaration 2031)", MISSION_LMNP = "LMNP (location meublée)";
function casesMissions(liste, cochees) {
  return liste.map((m) => `<label class="case ${m === MISSION_LMNP && liste.includes(MISSION_BIC) ? `sous-mission ${cochees.includes(MISSION_BIC) ? "" : "cache"}` : ""}">
    <input type="checkbox" data-mission="${echap(m)}" ${cochees.includes(m) ? "checked" : ""}>${echap(m)}</label>`).join("");
}
function brancherMissions(zone, apres) {
  const bic = $(`[data-mission="${MISSION_BIC}"]`, zone), lmnp = $(`[data-mission="${MISSION_LMNP}"]`, zone);
  $$("[data-mission]", zone).forEach((x) => x.addEventListener("change", () => {
    if (x === bic && lmnp) { lmnp.closest(".case").classList.toggle("cache", !bic.checked); if (!bic.checked) lmnp.checked = false; }
    apres?.();
  }));
}
const valeurs = (f) => Object.fromEntries($$("[name]", f).map((x) => [x.name, x.type === "checkbox" ? x.checked : x.value]));

function fenetrePerdu(p) {
  const f = fenetre({
    titre: `Marquer « ${echap(p.denomination)} » comme perdu ?`, sous: "Le dossier quitte le pipeline.",
    corps: champ("motif", "Motif", liste("motif", { "": "Choisir un motif…", ...R().motifs })) + champ("precision", "Précision", zoneTexte("precision"), true),
    pied: `<button class="btn fantome" data-a="non">Garder</button><button class="btn principal" data-a="ok">Marquer perdu</button>`,
  });
  $('[data-a="non"]', f).onclick = f.fermer;
  $('[data-a="ok"]', f).onclick = async () => {
    try { await executer(api("POST", `/api/prospects/${p.id}/perdu`, valeurs(f)), `${p.denomination} : perdu.`); f.fermer(); fermerFiche(); rafraichirPage(); }
    catch (e) { erreursChamps(f, e.champs); }
  };
}

function fenetreSupprimer(p) {
  const f = fenetre({
    titre: `Supprimer « ${echap(p.denomination)} » ?`, classe: "moyenne",
    sous: "Êtes-vous sûr ? Le prospect est effacé du CRM, avec son historique : ce n'est pas « Perdu ».",
    corps: `<div class="alerte">Les lettres déjà préparées restent dans Lettres de mission, et les mails restent dans Outlook.</div>`,
    pied: `<button class="btn fantome" data-a="non">Garder</button><button class="btn principal danger-plein" data-a="ok">Supprimer définitivement</button>`,
  });
  $('[data-a="non"]', f).onclick = f.fermer;
  $('[data-a="ok"]', f).onclick = async () => {
    try { await executer(api("POST", `/api/prospects/${p.id}/supprimer`, {}), `${p.denomination} : supprimé.`); f.fermer(); fermerFiche(); rafraichirPage(); }
    catch (e) { signalerErreur(e); }
  };
}

function fenetreSignee(p) {
  const f = fenetre({
    titre: "Lettre de mission signée", sous: `${echap(p.denomination)} devient client du cabinet (onboarding : pièces à recevoir) et quitte le pipeline.`,
    corps: champ("le", "Signée le", saisie("le", S.etat.aujourdhui, 'type="date"')),
    pied: `<button class="btn fantome" data-a="non">Annuler</button><button class="btn principal" data-a="ok">Confirmer la signature</button>`,
  });
  $('[data-a="non"]', f).onclick = f.fermer;
  $('[data-a="ok"]', f).onclick = async () => {
    try {
      await executer(api("POST", `/api/prospects/${p.id}/signee`, valeurs(f)), `${p.denomination} : client du cabinet (onboarding).`);
      S.clients = null; f.fermer(); fermerFiche(); rafraichirPage();
    } catch (e) { erreursChamps(f, e.champs); }
  };
}

function fenetreRelance(p) {
  const f = fenetre({
    titre: "Prévoir une relance", sous: echap(p.denomination),
    corps: champ("le", "Date de relance", saisie("le", p.prochaine_relance || "", 'type="date"')) + champ("note", "Note", saisie("note", p.note_relance || "", 'maxlength="200"'), true),
    pied: `${p.prochaine_relance ? '<button class="btn fantome gauche danger" data-a="suppr">Supprimer la relance</button>' : ""}
      <button class="btn fantome" data-a="non">Annuler</button><button class="btn principal" data-a="ok">Enregistrer</button>`,
  });
  $('[data-a="non"]', f).onclick = f.fermer;
  const envoyer = async (d) => {
    try { await executer(api("POST", `/api/prospects/${p.id}/relance`, d), d.le ? `Relance prévue le ${dateFr(d.le, true)}.` : "Relance supprimée."); f.fermer(); rafraichirPage(); }
    catch (e) { erreursChamps(f, e.champs); }
  };
  $('[data-a="ok"]', f).onclick = () => { const d = valeurs(f); if (!d.le) return erreursChamps(f, { le: "Choisir une date." }); envoyer(d); };
  const s = $('[data-a="suppr"]', f); if (s) s.onclick = () => envoyer({ le: "", note: "" });
}

async function fenetreMailRelance(p) {
  let m;
  try { m = await api("GET", `/api/prospects/${p.id}/mail-relance`); } catch (e) { return signalerErreur(e); }
  const f = fenetre({
    titre: "Mail de relance", sous: `${echap(p.denomination)} · modèle de l'étape « ${echap(R().etapes.find(([e]) => e === p.etape)[1])} » (modifiable dans Paramètres)`,
    classe: "moyenne",
    corps: champ("a", "À", saisie("a", m.a, 'type="email"')) + champ("objet", "Objet", saisie("objet", m.objet)) + champ("texte", "Message", zoneTexte("texte", m.texte, 'style="min-height:220px"')),
    pied: `<button class="btn fantome gauche" data-a="copier">Copier le message</button>
      <button class="btn" data-a="faite">Relance faite</button><button class="btn principal" data-a="outlook">${icone("mail")} Ouvrir dans Outlook</button>`,
  });
  $('[data-a="copier"]', f).onclick = async () => { await navigator.clipboard?.writeText($('[name="texte"]', f).value); toast("Message copié."); };
  $('[data-a="faite"]', f).onclick = () => { f.fermer(); relanceFaite(p); };
  etatOutlook().then((e) => {
    if (!e.adresse || !f.isConnected) return;
    const b = el(`<button class="btn principal">${icone("mail")} Envoyer depuis le CRM</button>`);
    $('[data-a="outlook"]', f).classList.remove("principal"); $('[data-a="outlook"]', f).after(b);
    b.onclick = async () => {
      const d = valeurs(f);
      try {
        b.disabled = true; b.textContent = "Envoi…";
        const r = await api("POST", `/api/prospects/${p.id}/mails`, { a: [d.a], objet: d.objet, texte: d.texte });
        await charger(); f.fermer(); rafraichirPage();
        toast(r.prochaine ? `Relance envoyée. Prochaine relance le ${dateFr(r.prochaine, true)}.` : "Relance envoyée.");
      } catch (e2) { b.disabled = false; b.innerHTML = `${icone("mail")} Envoyer depuis le CRM`; signalerErreur(e2); }
    };
  }).catch(() => {});
  $('[data-a="outlook"]', f).onclick = () => {
    const d = valeurs(f);
    location.href = `mailto:${encodeURIComponent(d.a)}?subject=${encodeURIComponent(d.objet)}&body=${encodeURIComponent(d.texte)}`;
  };
}

const UNITES = { mois: "par mois", an: "par an", trimestre: "par trimestre", forfait: "forfait (ponctuel)", declaration: "par déclaration", bulletin: "par bulletin" };
const FACTEUR_AN = { mois: 12, trimestre: 4, an: 1 };
const nombre = (x) => parseFloat(String(x ?? "").replace(",", ".").replace(/\s/g, "")) || 0;
/** Remise d'une ligne (0 à 100 %) ; une ancienne ligne « offert » vaut 100. Chaîne vide : pas de remise. */
const remiseDe = (l) => (l.remise !== undefined && l.remise !== null && nombre(l.remise) > 0 ? String(l.remise) : l.offert && !(l.remise !== undefined && l.remise !== null) ? "100" : "");
const montantRemise = (l) => nombre(l.montant) * (1 - Math.min(100, Math.max(0, nombre(remiseDe(l)))) / 100);
/** Champ remise : des chiffres, 100 au plus. */
function bornerRemise(champ) { champ.value = champ.value.replace(/\D/g, "").slice(0, 3); if (+champ.value > 100) champ.value = "100"; }
/** Type de dossier d'un prospect (SOCIETE, EI, PARTICULIER), comme type_prospect() côté serveur. */
function typeProspect(p) {
  if (p.nature === "PARTICULIER") return "PARTICULIER";
  if (["SOCIETE", "EI"].includes(p.type_pro)) return p.type_pro;
  return (p.missions || []).some((m) => (R().missions.EI || []).slice(0, 3).includes(m) || ["LMNP", "BNC", "BNC (2035)"].includes(m)) ? "EI" : "SOCIETE";
}
/** Puces de proposition du gain potentiel : celles de l'assistant lettre (propositionsPresta), pour les lettres qu'appellent les
 *  missions envisagées (sans mission : la lettre habituelle du type de dossier). */
function propositionsGain(p) {
  const type = typeProspect(p);
  const modeles = [...new Set((p.missions || []).map((m) => (R().mission_modele || {})[m]).filter(Boolean))];
  if (!modeles.length) modeles.push(type === "SOCIETE" ? "PRESENTATION" : type === "EI" ? "BIC" : "IR");
  const vus = new Set(), out = [];
  for (const m of modeles) for (const x of propositionsPresta(m, { type })) if (!vus.has(x.libelle)) { vus.add(x.libelle); out.push(x); }
  return out;
}
/** Lignes du gain potentiel (libellé, montant HT, périodicité, remise en %) et leur total : dans la fenêtre « Gain potentiel »
 *  et directement dans le formulaire « Nouveau prospect ». propositions : puces « Proposer aussi », un clic ajoute la ligne. */
const gainHtml = (lignes, propositions = []) => {
  const ls = lignes && lignes.length ? lignes : [{ libelle: "Mission comptable", montant: "", unite: "mois" }];
  return `<div class="gain-editeur"><div class="lignes-h" style="display:flex;flex-direction:column;gap:8px">${ls.map(ligneGain).join("")}</div>
    ${propositions.length ? `<div class="presta-proposees"><span>Proposer aussi :</span>${propositions.map((x, i) =>
      `<button type="button" class="btn petit" data-prop="${i}" title="${echap(x.precision || "")}">＋ ${echap(x.libelle)} <small>${echap(UNITES[x.unite] || UNITES_PRESTA[x.unite] || "")}</small></button>`).join("")}</div>` : ""}
    <div><button type="button" class="btn petit" data-a="ajout">${icone("plus")} Ajouter une ligne</button></div>
    <div class="total-h" style="font-weight:700;color:var(--green)"></div></div>`;
};
const ligneGain = (l) => `<div class="honoraires-ligne">
    <input class="saisie" data-k="libelle" value="${echap(l.libelle)}" placeholder="Libellé">
    <input class="saisie" data-k="montant" value="${l.montant === "" ? "" : echap(l.montant)}" placeholder="Montant HT" inputmode="decimal">
    <select class="saisie" data-k="unite">${Object.entries(UNITES).map(([k, v]) => `<option value="${k}" ${k === (l.unite || "forfait") ? "selected" : ""}>${v}</option>`).join("")}</select>
    <label class="remise" title="Remise sur cette ligne, en % (100 = offert)"><input class="saisie" data-k="remise" value="${echap(remiseDe(l))}" placeholder="Remise" inputmode="numeric" maxlength="3"><span>%</span></label>
    <button type="button" class="btn fantome petit" data-a="suppr" title="Retirer">${icone("fermer")}</button></div>`;
/** Branche l'éditeur posé dans « z » ; renvoie lire() (lignes avec un montant). auChangement : après chaque saisie.
 *  propositions : la liste des puces posées par gainHtml (même ordre). */
function brancherGain(z, auChangement = () => {}, propositions = []) {
  const toutes = () => $$(".honoraires-ligne", z).map((x) => ({ libelle: $('[data-k="libelle"]', x).value, montant: $('[data-k="montant"]', x).value,
    unite: $('[data-k="unite"]', x).value, remise: $('[data-k="remise"]', x).value.trim() }));
  const lire = () => toutes().filter((l) => String(l.montant).trim() !== "");
  const total = () => {
    let r = 0, pt = 0;
    for (const l of lire()) {
      const m = montantRemise(l);
      if (FACTEUR_AN[l.unite]) r += m * FACTEUR_AN[l.unite]; else if (l.unite === "forfait" || l.unite === "declaration") pt += m;
    }
    $(".total-h", z).textContent = `${euros(r)} HT par an` + (pt ? ` · ${euros(pt)} HT ponctuel` : "");
    auChangement(toutes());
  };
  /** Proposition déjà dans les lignes : sa puce disparaît (elle revient si la ligne est retirée). */
  const majPropositions = () => {
    const pris = new Set($$('.honoraires-ligne [data-k="libelle"]', z).map((i) => i.value.trim().toLowerCase()));
    $$("[data-prop]", z).forEach((bt) => bt.classList.toggle("cache", pris.has(propositions[+bt.dataset.prop].libelle.toLowerCase())));
    $(".presta-proposees", z)?.classList.toggle("cache", $$("[data-prop]:not(.cache)", z).length === 0);
  };
  const brancher = () => { $$('[data-a="suppr"]', z).forEach((b) => b.onclick = () => { b.closest(".honoraires-ligne").remove(); total(); majPropositions(); }); };
  const ajouter = (l, focus) => {
    const x = el(ligneGain(l));
    $(".lignes-h", z).append(x); brancher(); total(); majPropositions();
    if (MOUVEMENT) x.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: "cubic-bezier(.33,1,.68,1)" });
    $(focus, x).focus();
  };
  $(".lignes-h", z).addEventListener("input", (e) => { if (e.target.dataset.k === "remise") bornerRemise(e.target); total(); if (e.target.dataset.k === "libelle") majPropositions(); });
  $(".lignes-h", z).addEventListener("change", total);
  brancher(); total(); majPropositions();
  $('[data-a="ajout"]', z).onclick = () => ajouter({ libelle: "", montant: "", unite: "forfait" }, '[data-k="libelle"]');
  $$("[data-prop]", z).forEach((bt) => bt.onclick = () => ajouter({ libelle: propositions[+bt.dataset.prop].libelle, montant: "", unite: propositions[+bt.dataset.prop].unite }, '[data-k="montant"]'));
  return lire;
}
function fenetreHonoraires(p) {
  const h = p.honoraires || { lignes: [] }, propositions = propositionsGain(p);
  const f = fenetre({
    titre: "Gain potentiel", sous: `${echap(p.denomination)} · honoraires envisagés, toujours en HT (récurrents sur un an, ponctuels à part)`, classe: "moyenne",
    corps: gainHtml(h.lignes, propositions),
    pied: `<button class="btn fantome" data-a="non">Annuler</button><button class="btn principal" data-a="ok">Enregistrer</button>`,
  });
  const taxe = "HT";  // le gain potentiel est toujours exprimé hors taxes
  const lire = brancherGain(f, () => {}, propositions);
  $('[data-a="non"]', f).onclick = f.fermer;
  $('[data-a="ok"]', f).onclick = async () => {
    try { await executer(api("POST", `/api/prospects/${p.id}/honoraires`, { lignes: lire(), taxe }), "Gain potentiel enregistré."); f.fermer(); rafraichirPage(); }
    catch (e) { erreursChamps(f, e.champs); }
  };
}

// ---------- Fiche prospect ----------
function ouvrirFiche(pid, onglet = "infos") {
  const p = S.etat.prospects.find((x) => x.id === pid);
  if (!p) return false;
  const remplace = !!NAV.fiche;  // une fiche à la place d'une autre : même entrée d'historique
  if (NAV.fiche) NAV.fiche.f.sansAdresse = true;
  fermerFiche();
  const f = fenetre({ titre: echap(p.denomination), sous: "", classe: "large", corps: "", auFermer: () => ficheFermee(f) });
  f.dataset.fiche = pid;
  f.onglet = onglet;
  NAV.fiche = { pid, onglet, f };
  remplirFiche(f, true);
  majAdresse({ remplacer: remplace });  // /pipeline/<id> : rafraîchir ou copier le lien rouvre cette fiche
  return true;
}
function fermerFiche() { $(".fenetre[data-fiche]")?.fermer(); }
/** Fiche fermée : retour à l'adresse de la page (l'entrée de la fiche est retirée si c'est elle qui l'avait ajoutée). */
function ficheFermee(f) {
  if (NAV.fiche?.f !== f) return;
  NAV.fiche = null;
  if (f.sansAdresse || NAV.pop || !S.moi) return majTitre();
  const st = history.state;
  if (st?.fiche && st.empile && st.doc === DOC_ADRESSES) { NAV.retourFiche = true; history.back(); majTitre(); }
  else majAdresse({ remplacer: true });
}

function remplirFiche(f, premiere = false) {
  const p = S.etat.prospects.find((x) => x.id === f.dataset.fiche);
  if (!p) return f.fermer();
  const etape = R().etapes.find(([e]) => e === p.etape)?.[1] || "";
  $(".f-tete h2", f).textContent = p.denomination;
  const sous = $(".f-tete .sous", f) || $(".f-tete > div", f).appendChild(el('<div class="sous"></div>'));
  sous.innerHTML = `${echap(p.code)} · ${echap(R().natures[p.nature] || "")}${p.siren ? " · SIREN " + echap(p.siren) : ""} · <span class="pastille p-gris">${echap(p.statut === "PROSPECT" ? etape : p.statut === "CLIENT" ? "Client" : "Perdu")}</span>`;
  const corps = $(".f-corps", f);
  if (premiere) {
    corps.innerHTML = `<div class="segments" id="onglets" style="align-self:flex-start"><span class="pilule"></span>
        <button data-v="infos">Informations</button><button data-v="echanges">Échanges<span class="compte-message"></span></button><button data-v="contacts">Contacts</button>
        ${estReprise(p) ? `<button data-v="ancien" class="onglet-ancien">Ancien cabinet<span class="point-jaune ${repriseReglee(p) ? "cache" : ""}"></span></button>` : ""}
        <button data-v="historique">Historique</button></div><div class="onglets-contenu"></div>`;
    segments($("#onglets", corps), f.onglet, async (v) => {
      f.onglet = v;
      if (NAV.fiche?.f === f && NAV.fiche.onglet !== v) { NAV.fiche.onglet = v; majAdresse({ remplacer: true }); }  // /pipeline/<id>/<onglet>
      const zone = $(".onglets-contenu", corps);
      if (MOUVEMENT) { await zone.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: "forwards" }).finished; }
      ongletFiche(f, p.id);
      if (MOUVEMENT) zone.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: "cubic-bezier(.33,1,.68,1)", fill: "forwards" });
    });
  }
  ongletFiche(f, p.id);
  majCompteFiche(f);
  $(".onglet-ancien .point-jaune", f)?.classList.toggle("cache", repriseReglee(p));
}
/** Échanges avec l'ancien cabinet, dans une fenêtre par-dessus la fiche (qui reste ouverte) : à part des échanges avec le client.
 *  o : mail à écrire tout de suite (lettre confraternelle jointe). */
function echangesAncien(p, o = null) {
  const a = p.ancien || {};
  const f = fenetre({ titre: "Échanges avec l'ancien cabinet", sous: echap([p.cabinet_precedent || a.cabinet, a.email].filter(Boolean).join(" · ")),
    classe: "large", corps: '<div class="mx-pop"></div>' });
  f.classList.add("fenetre-echanges");
  if (o) S.aEcrire = { pid: `${p.id}:ancien`, o };
  ongletEchanges($(".mx-pop", f), { ...p, _avec: "ancien", contacts: [{ email: a.email, civilite: a.civilite, prenom: a.prenom, nom: a.nom || a.cabinet }] });
}
const estReprise = (p) => p.nature === "PROFESSIONNEL" && p.origine === "REPRISE";
const repriseReglee = (p) => !!(String(p.cabinet_precedent || "").trim() && p.confraternelle?.envoyee_le);
/** Pourquoi la lettre de mission ne peut pas encore partir (même règle que le serveur), ou "". */
function blocageReprise(p) {
  if (!p || !estReprise(p)) return "";
  if (!String(p.cabinet_precedent || "").trim()) return "Reprise d'un confrère : renseignez d'abord l'ancien cabinet.";
  if (!p.confraternelle?.envoyee_le) return "Reprise d'un confrère : envoyez d'abord la lettre confraternelle à l'ancien cabinet.";
  return "";
}

/** Onglet « Ancien cabinet » : coordonnées du confrère, puis lettre confraternelle (créée, envoyée), avant la lettre de mission. */
async function ongletAncien(zone, p, f) {
  const a = { cabinet: p.cabinet_precedent || "", ...(p.ancien || {}) };
  a.cabinet = a.cabinet || p.cabinet_precedent || "";
  let lettre = null;
  if (p.confraternelle?.lettre) { try { lettre = (await api("GET", `/api/lettres/${p.confraternelle.lettre}`)).lettre; } catch { /* supprimée */ } }
  const envoyee = p.confraternelle?.envoyee_le;
  const etat = [!!a.cabinet, !!lettre, !!envoyee];
  zone.innerHTML = `<div class="bandeau-jaune">${icone("bouclier")}<div><b>Reprise du dossier d'un confrère</b>
      Envoyez d'abord la <b>lettre confraternelle</b> à l'ancien expert-comptable (obligation déontologique) : la lettre de mission ne part qu'ensuite.</div></div>
    <ol class="etapes-reprise">${["Coordonnées de l'ancien cabinet", "Lettre confraternelle créée", envoyee ? `Envoyée le ${dateFr(envoyee, true)}` : "Lettre confraternelle envoyée",
      "Lettre de mission : envoi possible"].map((l, i) => `<li class="${(i < 3 ? etat[i] : etat.every(Boolean)) ? "fait" : ""}">${echap(l)}</li>`).join("")}</ol>
    <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:14px">
      <div class="groupe"><div class="groupe-titre">ANCIEN EXPERT-COMPTABLE</div>
        ${champ("cabinet", "Cabinet", saisie("cabinet", a.cabinet, 'placeholder="ex. CABINET MARTIN & ASSOCIÉS"'))}
        <div class="grille2">${champ("civilite", "Civilité", liste("civilite", R().civilites, a.civilite || ""), true)}<div></div>
          ${champ("prenom", "Prénom de l'expert-comptable", saisie("prenom", a.prenom || ""), true)}${champ("nom", "Nom de l'expert-comptable", saisie("nom", a.nom || ""), true)}</div>
        ${champ("adresse", "Adresse", saisie("adresse", a.adresse || ""), true)}
        <div class="grille2">${champ("cp", "Code postal", saisie("cp", a.cp || "", 'maxlength="10"'), true)}${champ("ville", "Ville", saisie("ville", a.ville || ""), true)}
          ${champ("email", "E-mail", saisie("email", a.email || "", 'type="email"'), true)}${champ("telephone", "Téléphone", saisie("telephone", a.telephone || ""), true)}</div>
        <div><button class="btn principal petit" data-a="enreg">Enregistrer</button></div></div>
      <div class="groupe"><div class="groupe-titre">LETTRE CONFRATERNELLE</div>
        ${lettre ? `<div>Créée le ${instantFr(lettre.le)} par ${echap(lettre.par)}${envoyee ? ` · <b style="color:var(--green)">envoyée le ${dateFr(envoyee, true)}</b>` : ""}.</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="btn principal petit" data-a="envoyer" ${a.email ? "" : 'disabled title="Indiquez l\'e-mail de l\'ancien cabinet"'}>${icone("mail")} Envoyer par mail</button>
            <a class="btn petit" href="/api/lettres/${lettre.id}/fichier">Word</a>
            ${lettre.pdf ? `<a class="btn petit" href="/api/lettres/${lettre.id}/pdf?voir=1" target="_blank" rel="noopener">PDF</a>`
              : `<button class="btn petit" data-a="pdf" title="${echap(lettre.pdf_erreur || "Ranger dans SharePoint et convertir en PDF")}">${lettre.pdf_erreur ? "⚠ " : ""}PDF</button>`}
            <button class="btn petit fantome" data-a="creer">Refaire la lettre</button>
            ${a.email ? `<button class="btn petit" data-a="echanges">${icone("mail")} Échanges</button>` : ""}</div>
          ${envoyee ? "" : '<div><button class="btn lien" data-a="courrier">Envoyée par courrier (recommandé) : la noter comme envoyée</button></div>'}`
        : `<div style="color:var(--muted)">Le CRM la rédige sur le papier du cabinet, avec les coordonnées ci-contre. Vous pourrez l'ajuster dans Word.</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn principal petit" data-a="creer" ${a.cabinet ? "" : 'disabled title="Indiquez d\'abord le cabinet"'}>Créer la lettre confraternelle</button>
            ${a.email ? `<button class="btn petit" data-a="echanges">${icone("mail")} Échanges</button>` : ""}</div>`}
        <div class="msg-erreur" data-err="cabinet"></div></div></div>`;
  $$('[data-a="echanges"]', zone).forEach((b) => b.onclick = () => echangesAncien(p));
  $('[data-a="pdf"]', zone)?.addEventListener("click", async (ev) => {  // PDF pas encore fait : créé (SharePoint + Microsoft), puis ouvert
    const b = ev.currentTarget, onglet = window.open("", "_blank");
    b.disabled = true; b.textContent = "PDF en cours…";
    let r = null;
    try { r = await fairePdf(lettre.id); } catch (err) { signalerErreur(err); }
    if (r?.lettre.pdf) { if (onglet) onglet.location = `/api/lettres/${lettre.id}/pdf?voir=1`; toast(`PDF créé et rangé dans SharePoint › ${r.lettre.classement.dossier}.`); }
    else { onglet?.close(); if (r) toast(r.lettre.pdf_erreur, { erreur: true, duree: 9000 }); }
    recharger();
  });
  const recharger = async () => { await charger(); const q = S.etat.prospects.find((x) => x.id === p.id); if (q) { remplirFiche(f); } };
  $('[data-a="enreg"]', zone).onclick = async () => {
    try { await executer(api("POST", `/api/prospects/${p.id}/ancien-cabinet`, valeurs($(".groupe", zone))), "Ancien cabinet enregistré."); recharger(); }
    catch (e) { erreursChamps(zone, e.champs); }
  };
  $$('[data-a="creer"]', zone).forEach((b) => b.onclick = async () => {
    b.disabled = true; b.textContent = "Rédaction…";
    try { await api("POST", `/api/prospects/${p.id}/confraternelle`); toast("Lettre confraternelle créée (aussi dans Lettres de mission)."); recharger(); }
    catch (e) { $('[data-err="cabinet"]', zone).textContent = e.champs ? Object.values(e.champs)[0] : e.message; b.disabled = false; b.textContent = "Créer la lettre confraternelle"; }
  });
  $('[data-a="courrier"]', zone)?.addEventListener("click", async () => {
    if (!confirm("Noter la lettre confraternelle comme envoyée aujourd'hui, par courrier ?")) return;
    try { await executer(api("POST", `/api/prospects/${p.id}/confraternelle-envoyee`, { comment: "par courrier" }), "Lettre confraternelle notée comme envoyée."); recharger(); }
    catch (e) { signalerErreur(e); }
  });
  $('[data-a="envoyer"]', zone)?.addEventListener("click", () => envoyerLettre({ ...lettre, modele: "CONFRATERNELLE", dossier: { source: "prospect", ref: p.id, nom: p.denomination } }));
}

function majCompteFiche(f) {
  const n = S.nonLus[f.dataset.fiche]?.non_lus || 0;
  const b = $(".compte-message", f);
  if (b) { b.textContent = n || ""; b.classList.toggle("cache", !n); }
}

function ongletFiche(f, pid) {
  const p = S.etat.prospects.find((x) => x.id === pid);
  const zone = $(".onglets-contenu", f);
  const r = R();
  if (f.onglet === "infos") {
    const missions = r.missions[p.nature === "PARTICULIER" ? "PARTICULIER" : p.type_pro === "EI" ? "EI" : "SOCIETE"];
    const toutes = [...new Set([...missions, ...(p.missions || [])])];
    zone.innerHTML = `<div style="display:grid;grid-template-columns:1.2fr 1fr;gap:14px">
      <div class="groupe"><div class="groupe-titre">DOSSIER</div>
        <div class="grille2">
          ${champ("denomination", p.nature === "PARTICULIER" ? "Nom du foyer" : "Dénomination", saisie("denomination", p.denomination))}
          ${p.nature === "PROFESSIONNEL" ? champ("siren", "SIREN", saisie("siren", p.siren, 'maxlength="11"'), true) : "<div></div>"}
          ${champ("source", "Source", liste("source", { "": "–", ...r.sources }, p.source || ""), true)}
          ${p.nature === "PROFESSIONNEL" ? champ("origine", "Origine", liste("origine", { "": "Choisir…", ...originesDe(p.type_pro) }, p.origine || "")) : ""}
        </div>
        ${champsSuivi(p, p.nature === "PROFESSIONNEL")}
        <div class="champ"><label>Missions envisagées</label>${casesMissions(toutes, p.missions || [])}</div>
        <div><button class="btn principal petit" data-a="enreg">Enregistrer la fiche</button></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:14px">
        <div class="groupe"><div class="groupe-titre">RELANCE</div>
          <div>${p.prochaine_relance ? `Prochaine relance le <b>${dateFr(p.prochaine_relance, true)}</b>${p.note_relance ? ` · ${echap(p.note_relance)}` : ""}` : "Aucune relance prévue."}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="btn petit" data-a="mail">${icone("mail")} Préparer la relance</button>
            ${p.prochaine_relance ? '<button class="btn petit" data-a="faite">Relance faite</button>' : ""}
            <button class="btn petit fantome" data-a="prevoir">${p.prochaine_relance ? "Reporter…" : "Prévoir…"}</button></div></div>
        ${p.nature === "PROFESSIONNEL" && p.siren ? (() => { const g = p.registre || {}, l = (t, v) => v ? `<dt>${t}</dt><dd>${echap(v)}</dd>` : "";
          return `<div class="groupe"><div class="groupe-titre">REGISTRE DES ENTREPRISES</div>
          ${Object.keys(g).length ? `<dl class="lignes">${l("Forme", p.forme)}${l("Siège", [p.adresse, p.cp, p.ville].filter(Boolean).join(" "))}${l("SIRET du siège", g.siret)}
            ${l("TVA intracom.", g.tva)}${l("Activité", [g.naf, g.activite].filter(Boolean).join(" · "))}${l("Nom commercial", g.nom_commercial)}
            ${l("Créée le", g.creee_le && dateFr(g.creee_le, true))}${l("Début d'activité", g.debut_activite && dateFr(g.debut_activite, true))}${l("Effectif", g.effectif)}
            ${l("Établissements", g.etablissements && g.etablissements !== "1" ? g.etablissements : "")}${l("Convention", g.convention)}
            ${l(`Chiffre d'affaires ${g.annee_finances || ""}`, g.ca && euros(+g.ca))}${l(`Résultat net ${g.annee_finances || ""}`, g.resultat && euros(+g.resultat))}</dl>
            <div style="color:var(--muted);font-size:12px">Lu le ${dateFr(g.maj, true)} · INSEE et INPI</div>` : '<div style="color:var(--muted)">Pas encore lu.</div>'}
          <div><button class="btn petit" data-a="registre">Actualiser depuis le registre</button></div></div>`; })() : ""}
        <div class="groupe" id="bloc-qualification"></div>
        <div class="groupe"><div class="groupe-titre">GAIN POTENTIEL</div>
          <div style="font-weight:700;color:var(--green)">${p.recurrent || p.ponctuel ? `${euros(p.recurrent)} HT/an${p.ponctuel ? ` · ${euros(p.ponctuel)} HT ponctuel` : ""}` : '<span style="color:var(--muted);font-weight:500">Non saisi</span>'}</div>
          <div><button class="btn petit" data-a="gain">Saisir le gain potentiel</button></div></div>
        ${p.statut === "PROSPECT" ? `<div class="groupe"><div class="groupe-titre">ISSUE</div><div style="display:flex;gap:6px">
          <button class="btn principal petit" data-a="signee">Lettre signée</button><button class="btn petit danger" data-a="perdu">Perdu</button>
          <span class="espace"></span><button class="btn petit fantome danger" data-a="supprimer">Supprimer</button></div></div>` : ""}
      </div></div>`;
    brancherReprise(zone);
    $('[data-a="enreg"]', zone).onclick = async () => {
      const d = valeurs(zone);
      d.missions = $$("[data-mission]", zone).filter((x) => x.checked).map((x) => x.dataset.mission);
      const avant = p.origine;
      try {
        await executer(api("POST", `/api/prospects/${p.id}/modifier`, d), "Fiche enregistrée."); rafraichirPage();
        if ((avant === "REPRISE") !== (d.origine === "REPRISE")) ouvrirFiche(p.id, "infos");  // onglet « Ancien cabinet » ajouté ou retiré
      } catch (e) { erreursChamps(zone, e.champs); }
    };
    $('[data-a="mail"]', zone).onclick = () => fenetreMailRelance(p);
    $('[data-a="prevoir"]', zone).onclick = () => fenetreRelance(p);
    $('[data-a="gain"]', zone).onclick = () => fenetreHonoraires(p);
    blocQualification($("#bloc-qualification", zone), p.id);  // catalogue.js : variables qui sélectionnent les pièces du questionnaire d'onboarding
    $('[data-a="registre"]', zone)?.addEventListener("click", async (ev) => {
      ev.currentTarget.disabled = true; ev.currentTarget.textContent = "Lecture du registre…";
      try { await executer(api("POST", `/api/prospects/${p.id}/registre`, {}), `${p.denomination} : informations du registre à jour.`); rafraichirPage(); }
      catch (e) { signalerErreur(e); ongletFiche(f, pid); }
    });
    $('[data-a="faite"]', zone)?.addEventListener("click", () => relanceFaite(p));
    $('[data-a="signee"]', zone)?.addEventListener("click", () => fenetreSignee(p));
    $('[data-a="perdu"]', zone)?.addEventListener("click", () => fenetrePerdu(p));
    $('[data-a="supprimer"]', zone)?.addEventListener("click", () => fenetreSupprimer(p));
  } else if (f.onglet === "contacts") {
    zone.innerHTML = `<div class="groupe"><div class="groupe-titre">CONTACTS</div>
      <div>${(p.contacts || []).map((c) => `<div class="contact-ligne">${avatar([c.prenom, c.nom].filter(Boolean).join(" "))}
          <div class="qui"><b>${echap([r.civilites[c.civilite] !== "–" ? r.civilites[c.civilite] : "", c.prenom, (c.nom || "").toUpperCase()].filter(Boolean).join(" "))}</b>
          <small>${echap([r.roles[c.role], c.email, c.telephone].filter(Boolean).join(" · "))}</small></div>
          ${c.email ? `<a class="btn petit" href="mailto:${echap(c.email)}">${icone("mail")} Écrire</a>` : ""}
          <button class="btn petit fantome" data-c="${c.id}">Modifier</button></div>`).join("") || '<div style="color:var(--muted)">Aucun contact.</div>'}</div>
      <div><button class="btn petit" data-a="ajout">${icone("plus")} Ajouter un contact</button></div></div>`;
    $('[data-a="ajout"]', zone).onclick = () => fenetreContact(p, {});
    $$("[data-c]", zone).forEach((b) => b.onclick = () => fenetreContact(p, p.contacts.find((c) => c.id === b.dataset.c)));
  } else if (f.onglet === "ancien") {
    ongletAncien(zone, p, $(".fenetre[data-fiche]"));
  } else if (f.onglet === "historique") {
    zone.innerHTML = `<div class="groupe"><div class="groupe-titre">HISTORIQUE</div><div class="historique">
      ${[...(p.historique || [])].reverse().map((h) => `<div><time>${instantFr(h.le)}</time><span>${echap(h.texte)}</span></div>`).join("")}</div></div>`;
  } else {
    ongletEchanges(zone, p);
  }
}

function fenetreContact(p, c) {
  const r = R();
  const f = fenetre({
    titre: c.id ? "Modifier le contact" : "Ajouter un contact", sous: echap(p.denomination),
    corps: `<div class="grille2">${champ("civilite", "Civilité", liste("civilite", r.civilites, c.civilite || ""), true)}
      ${champ("role", "Rôle", liste("role", r.roles, c.role || (p.nature === "PARTICULIER" ? "DECLARANT" : "REPRESENTANT_LEGAL")))}
      ${champ("prenom", "Prénom", saisie("prenom", c.prenom), true)}${champ("nom", "Nom", saisie("nom", c.nom))}
      ${champ("email", "E-mail", saisie("email", c.email, 'type="email"'), true)}${champ("telephone", "Téléphone", saisie("telephone", c.telephone), true)}</div>`,
    pied: `<button class="btn fantome" data-a="non">Annuler</button><button class="btn principal" data-a="ok">Enregistrer</button>`,
  });
  $('[data-a="non"]', f).onclick = f.fermer;
  $('[data-a="ok"]', f).onclick = async () => {
    try { await executer(api("POST", `/api/prospects/${p.id}/contacts`, { ...valeurs(f), id: c.id }), "Contact enregistré."); f.fermer(); rafraichirPage(); }
    catch (e) { erreursChamps(f, e.champs); }
  };
}

// ---------- Nouveau prospect (assistant) ----------
function nouveauProspect() {
  const ETAPES = ["Nature", "Identité", "Suivi", "Contact", "Relance"];
  const d = { nature: "", type_pro: "", en_creation: false, missions: [], contacts: [{}], repertoire: null };
  let etape = 0;
  const f = fenetre({ titre: "Nouveau prospect", classe: "moyenne", corps: "",
    pied: `<button class="btn fantome gauche" data-a="prec">Précédent</button><button class="btn principal" data-a="suiv">Suivant</button>` });
  const corps = $(".f-corps", f), prec = $('[data-a="prec"]', f), suiv = $('[data-a="suiv"]', f);
  const pro = () => d.nature === "PROFESSIONNEL";
  const typeActuel = () => (pro() ? d.type_pro || "SOCIETE" : "PARTICULIER");

  const recueillir = () => {
    const v = valeurs(corps);
    Object.assign(d, Object.fromEntries(Object.entries(v).filter(([k]) => !k.startsWith("contact."))));
    for (const [k, x] of Object.entries(v)) {
      const m = k.match(/^contact\.(\d+)\.(\w+)$/);
      if (m && d.contacts[+m[1]]) d.contacts[+m[1]][m[2]] = x;
    }
  };
  /** Fiche du registre (INSEE + INPI) : forme, siège et dirigeants, repris dans le prospect et proposés comme contacts. */
  const chargerRepertoire = async (siren, z) => {
    const s = String(siren || "").replace(/\s/g, "");
    if (!/^\d{9}$/.test(s) || d.repertoire?.siren === s) return;
    const info = $(".repertoire-info", z);
    if (info) info.innerHTML = '<span style="color:var(--muted)">Lecture du registre des entreprises…</span>';
    let e;
    try { e = (await api("GET", "/api/entreprises/fiche?siren=" + s)).entreprise; } catch { if (info) info.innerHTML = ""; return; }
    d.repertoire = e;
    d.coordonnees = null; d.recherche_coord = false;  // nouvelle société : les adresses trouvées dans Outlook sont à rechercher de nouveau
    Object.assign(d, { adresse: e.adresse, cp: e.cp, ville: e.ville, registre: e.registre });
    const forme = $('[name="forme"]', z);
    if (forme && !forme.value) forme.value = e.forme || "";
    const vide = (c) => !c.nom && !c.prenom && !c.email && !c.lie;
    if (e.dirigeants.length && d.contacts.every(vide)) d.contacts = [{ ...contactDuDirigeant(e.dirigeants[0]), auto: true }];
    if (info) info.innerHTML = e.ferme ? '<div class="alerte"><b style="color:var(--red)">Entreprise fermée au registre.</b></div>' : "";
  };
  /** Autre société tapée : le SIREN, la forme, le siège et les dirigeants de la précédente ne la suivent pas. */
  function oublierSociete(nom) {
    const e = d.repertoire;
    if (!e || plat(nom) === plat(e.nom)) return;
    const z = corps;
    const siren = $('[name="siren"]', z), forme = $('[name="forme"]', z);
    if (siren && siren.value.replace(/\s/g, "") === e.siren) siren.value = "";
    if (forme && forme.value === (e.forme || "")) forme.value = "";
    Object.assign(d, { repertoire: null, registre: null, adresse: "", cp: "", ville: "", siren: siren ? siren.value : "", forme: forme ? forme.value : "",
      coordonnees: null, recherche_coord: false });
    d.contacts = d.contacts.filter((c) => !c.auto);
    if (!d.contacts.length) d.contacts = [{}];
    const info = $(".repertoire-info", z);
    if (info) info.innerHTML = "";
  }
  const contactDuDirigeant = (x) => {
    const c = { civilite: "", prenom: x.prenom, nom: x.nom, fonction: x.fonction, role: x.role, email: "", telephone: "" };
    remplirDepuisMails(c);
    return c;
  };
  /** Adresses et téléphones de la société retrouvés dans la boîte Outlook (aucun registre public ne les donne). */
  const plat = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const personnesCherchees = () => [...(d.repertoire?.dirigeants || []), ...d.contacts.filter((c) => c.nom && !c.lie)]
    .filter((p, i, t) => t.findIndex((q) => plat(q.nom) === plat(p.nom) && plat(q.prenom) === plat(p.prenom)) === i).slice(0, 4)
    .map((p) => ({ prenom: p.prenom || "", nom: p.nom }));
  const coordonneeDe = (c) => {
    const ps = d.coordonnees?.personnes || [];
    return (d.coordonnees?.liste || []).find((x) => x.personne != null && plat(ps[x.personne]?.nom) === plat(c.nom) && (!c.prenom || !ps[x.personne]?.prenom
      || plat(ps[x.personne].prenom) === plat(c.prenom)));
  };
  function remplirDepuisMails(c) {
    const x = c.nom ? coordonneeDe(c) : null;
    if (!x) return false;
    let fait = false;
    if (!c.email) { c.email = x.email; fait = true; }
    if (!c.telephone && x.telephones[0]) { c.telephone = x.telephones[0]; fait = true; }
    if (fait) c.depuis_mails = x;
    return fait;
  }
  async function chercherCoordonnees(z) {
    if (d.coordonnees || d.recherche_coord || !String(d.denomination || "").trim()) return;
    d.recherche_coord = true;
    const zone = $(".coordonnees-mails", z);
    zone.innerHTML = '<span style="color:var(--muted)">Recherche des e-mails et téléphones dans votre boîte Outlook…</span>';
    const personnes = personnesCherchees();
    let r;
    try { r = await api("POST", "/api/entreprises/coordonnees", { societe: d.denomination, personnes }); } catch { zone.innerHTML = ""; d.recherche_coord = false; return; }
    d.coordonnees = { liste: r.coordonnees, personnes, boite: r.boite, erreur: r.erreur };
    recueillir();
    let rempli = false;
    d.contacts.forEach((c) => { if (!c.lie && remplirDepuisMails(c)) rempli = true; });
    if (etape !== 3) return;
    corps.lastElementChild.remove(); pageContact();
    if (rempli) toast("E-mail et téléphone repris de vos échanges Outlook : vérifiez-les.");
  }

  const titres = () => ({
    0: ["Quelle nature de dossier ?", "Le dossier est créé au statut Prospect, à l'étape « À qualifier »."],
    1: [d.en_creation ? "Quel projet ?" : pro() ? (d.type_pro === "EI" ? "Quelle entreprise individuelle ?" : "Quelle société ?") : "Quel foyer ?",
      pro() && !d.en_creation ? "Tapez au moins 3 lettres : le répertoire officiel des entreprises propose les correspondances." : ""],
    2: ["Suivi du dossier", "Source, origine, missions envisagées (les lettres de mission du cabinet) et gain potentiel."],
    3: ["Contact", "La personne à qui écrire. Facultatif : vous pourrez l'ajouter plus tard."],
    4: ["Première relance", "Facultatif : sans date, le prospect est signalé « Sans relance prévue » après 15 jours sans activité."],
  })[etape];

  async function afficher(sens = 0) {
    if (sens && MOUVEMENT) await corps.animate([{ opacity: 1 }, { opacity: 0, transform: `translateX(${-sens * 8}px)` }], { duration: 120, fill: "forwards" }).finished;
    const [t, s] = titres();
    corps.innerHTML = `<div class="etapes">${ETAPES.map((e, i) => `<span class="${i === etape ? "courante" : i < etape ? "faite" : ""}">${i + 1} ${e}</span>`).join("<span>›</span>")}</div>
      <div><h3 style="margin:4px 0 2px;font-size:18px">${t}</h3><div style="color:var(--muted)">${s}</div></div>`;
    [pageNature, pageIdentite, pageSuivi, pageContact, pageRelance][etape]();
    prec.style.visibility = etape ? "visible" : "hidden";
    suiv.textContent = etape === 4 ? "Créer le prospect" : "Suivant";
    suiv.classList.toggle("cache", etape === 0 && !(pro() && d.type_pro));
    if (sens && MOUVEMENT) corps.animate([{ opacity: 0, transform: `translateX(${sens * 10}px)` }, { opacity: 1, transform: "none" }], { duration: 240, easing: "cubic-bezier(.33,1,.68,1)", fill: "forwards" });
    setTimeout(() => $("input.saisie", corps)?.focus(), 50);
  }

  function pageNature() {
    const z = el(`<div><div class="cartes-choix">
        <button class="choix ${d.nature === "PROFESSIONNEL" ? "choisi" : ""}" data-n="PROFESSIONNEL"><b>Professionnel</b><span>Société ou entreprise individuelle (micro, libéral, LMNP…).</span></button>
        <button class="choix ${d.nature === "PARTICULIER" ? "choisi" : ""}" data-n="PARTICULIER"><b>Particulier</b><span>Foyer : déclaration de revenus, revenus fonciers, IFI.</span></button></div>
      <div class="bloc-pro ${pro() ? "" : "cache"}"><div class="arbre"></div>
        <div class="cartes-choix">
          <button class="choix ${d.type_pro === "SOCIETE" ? "choisi" : ""}" data-t="SOCIETE"><b>Société</b><span>SAS, SASU, SARL, EURL, SCI…</span></button>
          <button class="choix ${d.type_pro === "EI" ? "choisi" : ""}" data-t="EI"><b>Entreprise individuelle</b><span>Profession libérale (BNC), BIC (déclaration 2031), location meublée (LMNP), micro-entreprise.</span></button></div>
        <label class="case" style="margin-top:10px"><input type="checkbox" name="en_creation" ${d.en_creation ? "checked" : ""}>En cours de création (pas encore immatriculée : ni SIREN ni recherche)</label>
      </div></div>`);
    corps.append(z);
    $$("[data-n]", z).forEach((b) => b.onclick = () => {
      const avant = d.nature;
      d.nature = b.dataset.n;
      $$("[data-n]", z).forEach((x) => x.classList.toggle("choisi", x === b));
      if (d.nature === "PARTICULIER") { d.type_pro = ""; d.en_creation = false; etape = 1; afficher(1); return; }
      const bloc = $(".bloc-pro", z);
      if (avant !== "PROFESSIONNEL") {
        bloc.classList.remove("cache"); dessinerArbre(z, true);
        $$("[data-t]", z).forEach((x, i) => { x.classList.remove("arrive"); void x.offsetWidth; x.style.animationDelay = `${300 + i * 90}ms`; x.classList.add("arrive"); });
      }
    });
    $$("[data-t]", z).forEach((b) => b.onclick = () => {
      d.type_pro = b.dataset.t; $$("[data-t]", z).forEach((x) => x.classList.toggle("choisi", x === b));
      dessinerArbre(z, false); suiv.classList.remove("cache");
    });
    $('[name="en_creation"]', z).onchange = (e) => { d.en_creation = e.target.checked; };
    if (pro()) requestAnimationFrame(() => dessinerArbre(z, false));
  }

  /** Embranchement Professionnel -> Société / EI : le trait part de la carte, se divise, descend en flèches. */
  function dessinerArbre(z, anime) {
    const arbre = $(".arbre", z), source = $('[data-n="PROFESSIONNEL"]', z), cibles = $$("[data-t]", z);
    const base = arbre.getBoundingClientRect();
    const xs = source.getBoundingClientRect().left + source.offsetWidth / 2 - base.left;
    const h = 64, mi = 27, r = 10;
    const branches = cibles.map((c) => {
      const x = c.getBoundingClientRect().left + c.offsetWidth / 2 - base.left, s = x > xs ? 1 : -1;
      const chemin = Math.abs(x - xs) < 2 * r ? `M${xs},0 L${x},${h - 3}`
        : `M${xs},0 L${xs},${mi - r} Q${xs},${mi} ${xs + s * r},${mi} L${x - s * r},${mi} Q${x},${mi} ${x},${mi + r} L${x},${h - 3}`;
      const etat = !d.type_pro ? "" : c.dataset.t === d.type_pro ? "actif" : "inactif";
      return { x, chemin, etat };
    });
    const loin = branches.reduce((a, b) => (Math.abs(b.x - xs) > Math.abs(a.x - xs) ? b : a)).x;
    const q = "Sous quelle forme ?", lq = q.length * 6.6 + 22;
    arbre.innerHTML = `<svg class="embranchement" viewBox="0 0 ${base.width} ${h}" preserveAspectRatio="none">
      ${branches.map((b) => `<path class="${anime ? "trace" : ""} ${b.etat}" d="${b.chemin}"/>
        <path class="${anime ? "fleche" : ""} ${b.etat === "actif" ? "actif" : ""}" d="M${b.x - 4.5},${h - 8.5} L${b.x},${h - 3} L${b.x + 4.5},${h - 8.5}"/>`).join("")}
      <g class="question" style="${anime ? "" : "opacity:1;animation:none"}"><rect x="${(xs + loin) / 2 - lq / 2}" y="${mi - 12}" width="${lq}" height="24" rx="12"/>
        <text x="${(xs + loin) / 2}" y="${mi + 4}" text-anchor="middle">${q}</text></g></svg>`;
    if (anime) $$("path.trace", arbre).forEach((pth) => pth.style.setProperty("--l", pth.getTotalLength()));
  }

  function pageIdentite() {
    const z = el(`<div style="display:flex;flex-direction:column;gap:12px">
      ${champ("denomination", pro() ? (d.en_creation ? "Nom du projet" : "Dénomination") : "Nom du foyer", saisie("denomination", d.denomination || "", 'autocomplete="off"'))}
      <div class="suggestions cache"></div>
      ${pro() && !d.en_creation ? `<div class="grille2">${champ("siren", "SIREN", saisie("siren", d.siren || "", 'maxlength="11"'), true)}${champ("forme", "Forme juridique", saisie("forme", d.forme || ""), true)}</div>
        <div class="repertoire-info"></div>` : ""}
      ${pro() && d.en_creation ? `<div class="grille2">${d.type_pro === "SOCIETE" ? champ("forme_envisagee", "Forme envisagée", liste("forme_envisagee", R().formes, d.forme_envisagee || ""), true) : "<div></div>"}
        ${champ("creation_prevue", "Création prévue", saisie("creation_prevue", d.creation_prevue || "", 'placeholder="ex. janvier 2027" maxlength="40"'), true)}</div>` : ""}
    </div>`);
    corps.append(z);
    if (!pro() || d.en_creation) return;
    const champDen = $('[name="denomination"]', z), sugg = $(".suggestions", z);
    let minuterie, derniere = "";
    champDen.oninput = () => {
      clearTimeout(minuterie);
      const q = champDen.value.trim();
      oublierSociete(q);
      if (q.length < 3 || q === derniere) { sugg.classList.add("cache"); return; }
      minuterie = setTimeout(async () => {
        const { resultats } = await api("GET", "/api/entreprises?q=" + encodeURIComponent(q)).catch(() => ({ resultats: [] }));
        if (champDen.value.trim() !== q) return;
        sugg.innerHTML = resultats.map((e, i) => `<button data-i="${i}"><b>${echap(e.nom)}</b> <small>${echap([e.siren, e.forme, e.ville, e.ferme ? "fermée" : ""].filter(Boolean).join(" · "))}</small></button>`).join("");
        sugg.classList.toggle("cache", !resultats.length);
        $$("button", sugg).forEach((b) => b.onclick = () => {
          const e = resultats[b.dataset.i];
          derniere = e.nom; champDen.value = e.nom; $('[name="siren"]', z).value = e.siren; $('[name="forme"]', z).value = e.forme || "";
          sugg.classList.add("cache");
          chargerRepertoire(e.siren, z);
        });
      }, 350);
    };
    $('[name="siren"]', z).addEventListener("change", (ev) => chargerRepertoire(ev.target.value, z));
    if (d.repertoire && d.repertoire.siren === String(d.siren || "").replace(/\s/g, "")) { const r = d.repertoire; d.repertoire = null; chargerRepertoire(r.siren, z); }
  }

  function pageSuivi() {
    const r = R(), missions = r.missions[typeActuel()];
    const z = el(`<div style="display:flex;flex-direction:column;gap:12px"><div class="grille2">
      ${champ("source", "Source", liste("source", { "": "–", ...r.sources }, d.source || ""), true)}
      ${pro() ? champ("origine", "Origine", liste("origine", { "": "Choisir…", ...originesDe(d.type_pro) }, d.origine || (d.en_creation ? "CREATION" : ""))) : ""}
      ${!pro() ? champ("nb_biens", "Nombre de biens locatifs", saisie("nb_biens", d.nb_biens || "", 'inputmode="numeric"'), true) + champ("nb_personnes", "Personnes du foyer", saisie("nb_personnes", d.nb_personnes || "", 'inputmode="numeric"'), true) : ""}
      </div>
      ${champsSuivi(d, pro())}
      <div class="champ"><label>Missions envisagées <span class="facultatif">(facultatif)</span></label>
        ${casesMissions(missions, d.missions)}
        ${!pro() ? `<label class="case"><input type="checkbox" name="partenaire" ${d.partenaire ? "checked" : ""}>Partenaire services à la personne (lettre avec crédit d'impôt)</label>` : ""}</div>
      <div class="champ gain-saisie"><label>Gain potentiel <span class="facultatif">(facultatif · honoraires envisagés en HT, récurrents sur un an, ponctuels à part)</span></label>
        ${gainHtml(d.honoraires, propositionsGain(d))}</div></div>`);
    corps.append(z);
    brancherReprise(z);
    const gain = $(".gain-saisie", z);
    brancherGain(gain, (lignes) => { d.honoraires = lignes; }, propositionsGain(d));
    const lire = () => { d.missions = $$("[data-mission]", z).filter((y) => y.checked).map((y) => y.dataset.mission); };
    $$("[data-mission]", z).forEach((x) => x.addEventListener("change", () => {
      lire();  // les puces de proposition suivent les missions cochées ; les lignes saisies restent
      $(".gain-editeur", gain).replaceWith(el(gainHtml(d.honoraires, propositionsGain(d))));
      brancherGain(gain, (lignes) => { d.honoraires = lignes; }, propositionsGain(d));
    }));
  }

  function pageContact() {
    const r = R();
    if (!d.contacts.length) d.contacts = [{}];
    const dirigeants = (d.repertoire?.dirigeants || []).filter((x) => !d.contacts.some((c) => c.nom === x.nom && c.prenom === x.prenom));
    const z = el(`<div style="display:flex;flex-direction:column;gap:12px">
      <label class="case"><input type="checkbox" name="avec_contact" ${d.avec_contact !== false ? "checked" : ""}>Ajouter un contact maintenant</label>
      <div class="bloc-contact">
        ${d.contacts.map((c, i) => `<div class="contact-saisi" data-i="${i}">
          <div class="contact-tete"><b>${d.contacts.length > 1 ? `Contact ${i + 1}` : "Contact"}</b>
            ${c.auto ? '<span class="pastille p-bleu">repris du registre</span>' : ""}${c.depuis_mails ? `<span class="pastille p-vert" title="${echap(`${c.depuis_mails.mails} mail${c.depuis_mails.mails > 1 ? "s" : ""}, le dernier le ${dateFr(c.depuis_mails.dernier, true)}`)}">e-mail trouvé dans Outlook</span>` : ""}${c.fonction ? `<span class="pastille p-gris">${echap(c.fonction)}</span>` : ""}
            ${d.contacts.length > 1 ? `<button class="btn lien danger" data-retirer="${i}">Retirer</button>` : ""}</div>
          ${c.lie ? `<div class="alerte">Contact lié : <b>${echap(c.lie.prenom || "")} ${echap(c.lie.nom)}</b> (même personne que dans un autre dossier).
              <button class="btn lien" data-delier="${i}">Délier</button></div>
            ${champ(`contact.${i}.role`, "Rôle dans ce dossier", liste(`contact.${i}.role`, r.roles, c.role || "AUTRE"))}`
          : `<div class="grille2">${champ(`contact.${i}.civilite`, "Civilité", liste(`contact.${i}.civilite`, r.civilites, c.civilite || ""), true)}
            ${champ(`contact.${i}.role`, "Rôle", liste(`contact.${i}.role`, r.roles, c.role || (i ? "AUTRE" : pro() ? "REPRESENTANT_LEGAL" : "DECLARANT")))}
            ${champ(`contact.${i}.prenom`, "Prénom", saisie(`contact.${i}.prenom`, c.prenom || ""), true)}${champ(`contact.${i}.nom`, "Nom", saisie(`contact.${i}.nom`, c.nom || ""))}
            ${champ(`contact.${i}.email`, "E-mail", saisie(`contact.${i}.email`, c.email || "", 'type="email"'), true)}${champ(`contact.${i}.telephone`, "Téléphone", saisie(`contact.${i}.telephone`, c.telephone || ""), true)}</div>`}
          <div class="doublons"></div></div>`).join("")}
        ${dirigeants.length ? `<div class="dirigeants-proposes"><span>Autres dirigeants au registre :</span>
          ${dirigeants.map((x, k) => `<button class="btn petit" data-dirigeant="${k}">＋ ${echap(`${x.prenom} ${x.nom}`)} <small>${echap(x.fonction)}</small></button>`).join("")}</div>` : ""}
        <div class="coordonnees-mails">${blocCoordonnees()}</div>
        <div><button class="btn" data-a="plus-contact">＋ Ajouter un contact supplémentaire</button></div>
      </div></div>`);
    corps.append(z);
    chercherCoordonnees(z);
    $$("[data-coord]", z).forEach((b) => b.onclick = () => {
      recueillir();
      const x = d.coordonnees.liste[+b.dataset.coord];
      const [prenom, ...reste] = (x.nom.includes("@") ? "" : x.nom).split(" ");
      let i = d.contacts.findIndex((c) => !c.lie && !c.email && (!c.nom || coordonneeDe(c) === x));
      if (i < 0) { d.contacts.push({ role: "AUTRE", prenom: reste.length ? prenom : "", nom: reste.join(" ") || prenom || "" }); i = d.contacts.length - 1; }
      const c = d.contacts[i];
      c.email = x.email; if (!c.telephone && x.telephones[0]) c.telephone = x.telephones[0];
      if (!c.nom && x.nom && !x.nom.includes("@")) { c.prenom = reste.length ? prenom : ""; c.nom = reste.join(" ") || prenom; }
      c.depuis_mails = x;
      corps.lastElementChild.remove(); pageContact();
    });
    const bascule = () => $(".bloc-contact", z).classList.toggle("cache", !$('[name="avec_contact"]', z).checked);
    $('[name="avec_contact"]', z).onchange = bascule; bascule();
    const redessiner = () => { recueillir(); corps.lastElementChild.remove(); pageContact(); };
    $('[data-a="plus-contact"]', z).onclick = () => { recueillir(); d.contacts.push({ role: "AUTRE" }); corps.lastElementChild.remove(); pageContact();
      setTimeout(() => $$(".contact-saisi", corps).pop()?.querySelector('input[name$=".prenom"]')?.focus(), 30); };
    $$("[data-retirer]", z).forEach((b) => b.onclick = () => { recueillir(); d.contacts.splice(+b.dataset.retirer, 1); corps.lastElementChild.remove(); pageContact(); });
    $$("[data-delier]", z).forEach((b) => b.onclick = () => { recueillir(); const c = d.contacts[+b.dataset.delier]; c.lie = null; c.doublons_vus = true; corps.lastElementChild.remove(); pageContact(); });
    $$("[data-dirigeant]", z).forEach((b) => b.onclick = () => {
      recueillir();
      const x = dirigeants[+b.dataset.dirigeant], vide = d.contacts.findIndex((c) => !c.nom && !c.prenom && !c.lie);
      const c = { ...contactDuDirigeant(x), auto: true };
      if (vide >= 0) d.contacts[vide] = c; else d.contacts.push(c);
      corps.lastElementChild.remove(); pageContact();
    });
    void redessiner;
  }

  /** Adresses trouvées dans Outlook qui ne sont pas encore dans un contact : « Utiliser » les reprend. */
  function blocCoordonnees() {
    const k = d.coordonnees;
    if (!k) return "";
    if (!k.boite) return '<span style="color:var(--muted)">Connectez votre boîte Outlook (Paramètres) pour retrouver les e-mails et téléphones de vos échanges avec cette société.</span>';
    const pris = new Set(d.contacts.map((c) => String(c.email || "").toLowerCase()));
    const libres = k.liste.map((x, i) => [x, i]).filter(([x]) => !pris.has(x.email));
    if (!libres.length) return k.liste.length ? "" : `<span style="color:var(--muted)">${k.erreur ? echap(k.erreur) : "Aucun échange avec cette société dans votre boîte Outlook : e-mail et téléphone à saisir."}</span>`;
    return `<div class="trouves-mails"><span>Trouvés dans vos mails :</span>${libres.map(([x, i]) => `<button class="btn petit" data-coord="${i}"
      title="${echap(`${x.mails} mail${x.mails > 1 ? "s" : ""}, le dernier le ${dateFr(x.dernier, true)}`)}">＋ ${echap(x.nom && !x.nom.includes("@") ? `${x.nom} · ` : "")}${echap(x.email)}${x.telephones.length ? ` · ${echap(x.telephones.join(", "))}` : ""}</button>`).join("")}</div>`;
  }

  function pageRelance() {
    const z = el(`<div class="grille2">${champ("prochaine_relance", "Date de relance", saisie("prochaine_relance", d.prochaine_relance || "", 'type="date"'), true)}
      ${champ("note_relance", "Note", saisie("note_relance", d.note_relance || "", 'maxlength="200"'), true)}</div>`);
    corps.append(z);
  }

  async function verifierDoublons() {
    for (const [i, c] of d.contacts.entries()) {
      if (c.lie || c.doublons_vus || !(c.nom || c.email)) continue;
      const { doublons } = await api("GET", `/api/doublons?prenom=${encodeURIComponent(c.prenom || "")}&nom=${encodeURIComponent(c.nom || "")}&email=${encodeURIComponent(c.email || "")}`);
      c.doublons_vus = true;
      if (!doublons.length) continue;
      const zone = $(`.contact-saisi[data-i="${i}"] .doublons`, corps);
      zone.innerHTML = `<div class="alerte"><b>Contact déjà connu.</b> Même personne ? Liez-la pour garder une seule fiche (ses coordonnées seront partagées).
        ${doublons.map((x, k) => `<div style="margin-top:6px">${echap([x.contact.prenom, x.contact.nom].filter(Boolean).join(" "))} · ${echap(x.contact.email || "")} · dans ${echap(x.dossiers.join(", "))}
          <button class="btn petit" data-lier="${k}">Lier</button></div>`).join("")}
        <div style="margin-top:6px">Sinon, « Suivant » crée un nouveau contact.</div></div>`;
      $$("[data-lier]", zone).forEach((b) => b.onclick = () => { recueillir(); c.lie = doublons[+b.dataset.lier].contact; corps.lastElementChild.remove(); pageContact(); });
      zone.scrollIntoView({ block: "nearest", behavior: "smooth" });
      return false;
    }
    return true;
  }

  prec.onclick = () => { recueillir(); etape = etape === 1 && !pro() ? 0 : etape - 1; afficher(-1); };
  suiv.onclick = async () => {
    recueillir();
    if (etape === 1 && !String(d.denomination || "").trim()) return erreursChamps(corps, { denomination: pro() ? "La dénomination est obligatoire." : "Le nom du foyer est obligatoire." });
    if (etape === 2 && pro() && !d.origine) return erreursChamps(corps, { origine: "Choisir l'origine du dossier." });
    if (etape === 2 && pro() && d.origine === "REPRISE" && !String(d.cabinet_precedent || "").trim() && !d.cabinet_plus_tard)
      return erreursChamps(corps, { cabinet_precedent: "Indiquer le cabinet précédent, ou cocher « À renseigner plus tard »." });
    if (etape === 3) {
      d.avec_contact = $('[name="avec_contact"]', corps).checked;
      if (d.avec_contact) {
        d.contacts = d.contacts.filter((c, i) => i === 0 || c.lie || c.nom || c.prenom || c.email || c.telephone);  // lignes vides ajoutées par erreur
        const manque = d.contacts.findIndex((c) => !c.lie && !String(c.nom || "").trim());
        if (manque >= 0) return erreursChamps(corps, { [`contact.${manque}.nom`]: "Le nom du contact est obligatoire." });
        if (!(await verifierDoublons())) return;
      }
    }
    if (etape < 4) { etape += 1; return afficher(1); }
    const { contacts, repertoire, coordonnees, recherche_coord, ...reste } = d;
    const envoi = { ...reste, missions: d.missions, honoraires: (d.honoraires || []).filter((l) => String(l.montant).trim() !== ""), contacts: d.avec_contact === false ? []
      : contacts.map((c) => c.lie ? { id_lie: c.lie.id, role: c.role } : { civilite: c.civilite, role: c.role, prenom: c.prenom, nom: c.nom, email: c.email, telephone: c.telephone, fonction: c.fonction || "" }) };
    try {
      suiv.disabled = true;
      const r = await executer(api("POST", "/api/prospects", envoi), `${d.denomination} : prospect créé (À qualifier).`);
      f.fermer();
      if (S.page !== "pipeline") await aller("pipeline"); else remplirColonnes(false, r.resultat);
      if (S.page === "pipeline") remplirColonnes(false, r.resultat);
    } catch (e) {
      suiv.disabled = false;
      const c = e.champs || {};
      if (c.nature) { etape = 0; } else if (c.denomination || c.siren) { etape = 1; } else if (c.origine || c.cabinet_precedent || c.nb_biens || c.nb_personnes) { etape = 2; }
      else if (Object.keys(c).some((k) => k.startsWith("contact."))) { etape = 3; } else if (c.prochaine_relance) { etape = 4; }
      await afficher(0);
      erreursChamps(corps, Object.fromEntries(Object.entries(c).map(([k, v]) => [k === "contact.nom" || k === "contact.email" ? `contact.0.${k.slice(8)}` : k, v])));
    }
  };
  afficher(0);
}

// ---------- Clients ----------
async function chargerClients() {
  const d = await api("GET", "/api/clients");
  // Lien d'ouverture dans l'Explorateur : fourni par le serveur, sinon refait ici à partir du nom du dossier
  S.clients = d.clients.map((c) => ({ ...c, dossier_lien: c.dossier_lien || (c.dossier ? "crm-dossier:" + encodeURIComponent(c.dossier) : "") }));
  S.clientsMaj = d.maj; S.dossiersMaj = d.dossiers_maj; S.dossiersARelire = !!d.dossiers_a_relire;
  // Ce que montre la page à propos des dossiers : si la relecture en arrière-plan n'y change rien, la page n'est pas redessinée
  S.clientsEmpreinte = JSON.stringify(S.clients.map((c) => [c.id, c.dossier, c.dossier_societe, c.dossier_juridique, c.compta_annees, c.juridique_annees]));
}

/** La liste des dossiers SharePoint date de plus de 30 minutes : relue une fois la page affichée (une vingtaine d'appels Graph,
 *  qui ne bloquent plus l'affichage), puis la page suit, seulement si un dossier a changé et qu'aucune fiche ni fenêtre n'est ouverte. */
async function relireDossiersEnFond() {
  if (S.relectureDossiers || !S.dossiersARelire) return;
  S.relectureDossiers = true; S.dossiersARelire = false;
  try {
    await api("POST", "/api/clients/dossiers");
    const avant = S.clientsEmpreinte;
    await chargerClients();
    if (S.clientsEmpreinte !== avant && S.page === "clients" && !S.clientCourant && !$("#couche-modales").children.length) rendre(false);
  } catch { /* SharePoint injoignable : la dernière liste connue reste affichée, nouvel essai dans 30 minutes */ }
  S.relectureDossiers = false;
}

/** Import de clients : fichier CSV, tableau collé (presse-papiers, Excel) ou modèle à remplir. Aperçu d'abord, import ensuite. */
function fenetreImport() {
  let texte = "", analyse = null, n = 0;
  const f = fenetre({ titre: "Importer des clients", classe: "large",
    sous: "Fichier CSV (Excel, Pennylane, export du CRM) ou tableau copié. Vous voyez le résultat avant d'importer : rien n'est modifié avant.",
    corps: `<div class="import-choix">
        <label class="import-carte" data-a="fichier"><input type="file" accept=".csv,.txt,.tsv,text/csv,text/plain" hidden>${icone("dossier")}
          <b>Choisir un fichier CSV</b><span>ou le glisser ici</span></label>
        <button class="import-carte" data-a="coller" type="button">${icone("trombone")}<b>Coller le presse-papiers</b><span>tableau copié dans Excel</span></button>
        <a class="import-carte" href="/api/clients/modele.csv" download>${icone("telecharger")}<b>Télécharger le modèle</b><span>CSV à remplir dans Excel</span></a></div>
      <div class="champ"><label>Ou collez directement ici (Ctrl+V)</label>
        <textarea class="saisie" name="texte" spellcheck="false" placeholder="Société;Type;Forme juridique;SIREN;Contact;E-mail;…" style="min-height:110px;font-family:ui-monospace,Consolas,monospace;font-size:12px"></textarea></div>
      <div class="import-apercu"></div>`,
    pied: `<button class="btn fantome" data-a="annuler">Annuler</button><button class="btn principal" data-a="importer" disabled>Importer</button>` });
  const zoneTexte_ = $('[name="texte"]', f), apercu = $(".import-apercu", f), bouton = $('[data-a="importer"]', f);
  const pastille = (classe, x, libelle) => x ? `<span class="pastille ${classe}">${x} ${libelle}</span>` : "";
  const afficher = () => {
    if (!analyse) { apercu.innerHTML = ""; bouton.disabled = true; bouton.textContent = "Importer"; return; }
    const t = analyse.totaux;
    n = t.ajout + t.maj;
    bouton.disabled = !n; bouton.textContent = n ? `Importer ${n} client${n > 1 ? "s" : ""}` : "Rien à importer";
    const resultat = (l) => l.action === "ajout" ? '<span class="pastille p-vert">Nouveau</span>'
      : l.action === "maj" ? `<span class="pastille p-bleu">Mis à jour</span> <small>${echap(l.changements.join(", "))}</small>` : '<span class="pastille p-gris">Inchangé</span>';
    apercu.innerHTML = `<div class="import-totaux">${pastille("p-vert", t.ajout, t.ajout > 1 ? "nouveaux" : "nouveau")}${pastille("p-bleu", t.maj, "mis à jour")}
        ${pastille("p-gris", t.identique, t.identique > 1 ? "inchangés" : "inchangé")}${pastille("p-rouge", t.erreur, t.erreur > 1 ? "lignes en erreur, ignorées" : "ligne en erreur, ignorée")}</div>
      <div class="import-colonnes"><b>Colonnes reconnues :</b> ${analyse.colonnes.map((c) => `<span class="pastille p-gris">${echap(c)}</span>`).join(" ")}
        ${analyse.ignorees.length ? `<div style="color:var(--muted)">Ignorées : ${echap(analyse.ignorees.join(", "))}</div>` : ""}</div>
      ${analyse.erreurs.length ? `<div class="alerte">${analyse.erreurs.slice(0, 50).map((e) => `<div>Ligne ${e.ligne}${e.nom ? ` · ${echap(e.nom)}` : ""} : ${echap(e.message)}</div>`).join("")}
        ${analyse.erreurs.length > 50 ? `<div>… et ${analyse.erreurs.length - 50} autres.</div>` : ""}</div>` : ""}
      ${analyse.lignes.length ? `<div class="import-table"><table><thead><tr><th>LIGNE</th><th>CLIENT</th><th>RÉSULTAT</th></tr></thead><tbody>
        ${analyse.lignes.slice(0, 300).map((l) => `<tr><td>${l.ligne}</td><td><b>${echap(l.nom)}</b>${l.avertissements.map((a) => `<div class="import-avert">${echap(a)}</div>`).join("")}</td>
          <td>${resultat(l)}</td></tr>`).join("")}</tbody></table>
        ${analyse.lignes.length > 300 ? `<div style="color:var(--muted);padding:8px 12px">… et ${analyse.lignes.length - 300} autres lignes.</div>` : ""}</div>` : ""}`;
  };
  let tour = 0;
  const verifier = async () => {
    const mien = ++tour;
    if (!texte.trim()) { analyse = null; return afficher(); }
    apercu.innerHTML = '<div style="color:var(--muted)">Vérification…</div>';
    try {
      const r = await api("POST", "/api/clients/import", { texte, appliquer: false });
      if (mien !== tour) return;
      analyse = r; afficher();
    } catch (e) {
      if (mien !== tour) return;
      analyse = null; afficher();
      apercu.innerHTML = `<div class="alerte">${echap(e.champs?.texte || e.message)}</div>`;
    }
  };
  const prendre = (t, origine) => { texte = t; zoneTexte_.value = t.length > 200000 ? t.slice(0, 200000) + "\n…" : t; if (origine) toast(origine); verifier(); };
  // Fichier : UTF-8, sinon Windows-1252 (CSV enregistré par Excel)
  const lireFichier = async (fichier) => {
    if (!fichier) return;
    if (fichier.size > 8 * 1024 * 1024) return toast("Fichier trop volumineux (8 Mo au plus).", { erreur: true });
    const octets = await fichier.arrayBuffer();
    let t;
    try { t = new TextDecoder("utf-8", { fatal: true }).decode(octets); } catch { t = new TextDecoder("windows-1252").decode(octets); }
    prendre(t, `Fichier lu : ${fichier.name}`);
  };
  $('[data-a="fichier"] input', f).onchange = (e) => lireFichier(e.target.files[0]);
  const carte = $('[data-a="fichier"]', f);
  carte.addEventListener("dragover", (e) => { e.preventDefault(); carte.classList.add("survol"); });
  carte.addEventListener("dragleave", () => carte.classList.remove("survol"));
  carte.addEventListener("drop", (e) => { e.preventDefault(); carte.classList.remove("survol"); lireFichier(e.dataTransfer.files[0]); });
  $('[data-a="coller"]', f).onclick = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (!t.trim()) return toast("Le presse-papiers est vide : copiez d'abord le tableau (avec sa ligne d'intitulés) dans Excel.", { erreur: true });
      prendre(t, "Tableau collé depuis le presse-papiers.");
    } catch {
      zoneTexte_.focus();
      toast("Le navigateur ne laisse pas lire le presse-papiers ici : collez avec Ctrl+V dans la zone.", { erreur: true, duree: 6000 });
    }
  };
  let attente;
  zoneTexte_.addEventListener("input", () => { clearTimeout(attente); attente = setTimeout(() => { texte = zoneTexte_.value; verifier(); }, 450); });
  $('[data-a="annuler"]', f).onclick = f.fermer;
  bouton.onclick = async () => {
    bouton.disabled = true; bouton.textContent = "Import…";
    try {
      const r = await api("POST", "/api/clients/import", { texte, appliquer: true });
      const t = r.totaux;
      toast(`Import terminé : ${t.ajout} nouveau${t.ajout > 1 ? "x" : ""}, ${t.maj} mis à jour.`);
      f.fermer();
      await chargerClients(); if (S.page === "clients") rendre(false);
    } catch (e) { signalerErreur(e); afficher(); }
  };
}

function pageClients(zone) {
  if (!S.clients) { zone.innerHTML = '<div class="chantier">Chargement…</div>'; chargerClients().then(() => S.page === "clients" && rendre(false)).catch(signalerErreur); return; }
  if (S.clientCourant) return ficheClient(zone, S.clients.find((c) => c.id === S.clientCourant));
  const n = (s) => S.clients.filter((c) => !s || c.statut === s).length;
  const barre = el(`<div class="barre">
      <label class="recherche">${icone("recherche")}<input class="saisie" placeholder="Rechercher : société, contact, e-mail, SIREN…" value="${echap(S.clientRecherche)}"></label>
      <div class="segments" id="f-clients"><span class="pilule"></span><button data-v="TOUS">Tous <span class="compte">${n()}</span></button>
        <button data-v="ACTIF">Actifs <span class="compte">${n("ACTIF")}</span></button><button data-v="ONBOARDING">Onboarding <span class="compte">${n("ONBOARDING")}</span></button></div>
      <span style="color:var(--muted);white-space:nowrap">${S.clientsMaj ? `Pennylane : ${dateFr(S.clientsMaj, true)}` : ""}</span>
      <span class="espace"></span><button class="btn principal" data-a="synchro">${icone("actualiser")} Synchro Pennylane</button>
      <button class="btn rond-plus" data-a="plus" title="Importer, exporter">${icone("points")}</button></div>`);
  zone.append(barre);
  $('[data-a="plus"]', barre).onclick = (ev) => menu(ev.currentTarget, [["Importer des clients (CSV, Excel)…", () => fenetreImport()],
    ["Exporter la liste (CSV)", () => { location.href = "/api/clients.csv"; }]]);
  $('[data-a="synchro"]', barre).onclick = () => synchroPennylane();
  majBoutonSynchro();
  const tab = el(`<div class="tableau tableau-clients"><table><thead><tr></tr></thead><tbody></tbody></table></div>`);
  zone.append(tab);
  const COLS = [["SOCIÉTÉ", "nom"], ["CONTACT", "contact"], ["E-MAIL", "email"], ["STATUT", "statut"], ["PENNYLANE", "pennylane"], ["DOSSIER COMPTABLE", "dossier"], ["DOSSIER PERMANENT", "dossier_societe"], ["JURIDIQUE ANNUEL", "dossier_juridique"]];
  const entete = () => {
    $("thead tr", tab).innerHTML = COLS.map(([t, k]) => `<th data-k="${k}">${t}${S.clientTri[0] === k ? `<span class="tri">${S.clientTri[1] > 0 ? "▲" : "▼"}</span>` : ""}</th>`).join("");
    $$("th", tab).forEach((th) => th.onclick = () => { S.clientTri = [th.dataset.k, S.clientTri[0] === th.dataset.k ? -S.clientTri[1] : 1]; entete(); lignes(); });
  };
  const lignes = (doux) => {
    const q = S.clientRecherche.trim().toLowerCase();
    const [k, s] = S.clientTri;
    const ls = S.clients.filter((c) => (S.clientFiltre === "TOUS" || c.statut === S.clientFiltre)
      && (!q || [c.nom, c.contact, c.email, c.siren].join(" ").toLowerCase().includes(q)))
      .sort((a, b) => String(a[k] || "").localeCompare(String(b[k] || ""), "fr", { sensitivity: "base" }) * s);
    $("tbody", tab).innerHTML = ls.map((c) => `<tr data-id="${echap(c.id)}"><td class="nom" title="${echap(c.nom)}">${echap(c.nom)}</td><td title="${echap(c.contact || "")}">${echap(c.contact || "")}</td><td title="${echap(c.email || "")}">${echap(c.email || "")}</td>
      <td class="statut-${c.statut}">${c.statut === "ACTIF" ? "Actif" : "Onboarding"}</td>
      <td>${c.pennylane ? `<a href="${echap(c.pennylane)}" target="_blank" rel="noopener">Ouvrir ↗</a>` : "–"}</td>
      <td class="annees">${c.dossier ? `<a class="racine" href="${echap(c.dossier_url)}" data-ouvrir="${echap(c.dossier)}" title="Comptabilité › ${echap(c.dossier)} : ouvrir le dossier">${icone("dossier")}</a>` : '<span class="racine"></span>'}${friseAnnees(c, "compta")}</td>
      <td>${c.dossier_societe ? `<a href="${echap(c.dossier_societe_url)}" data-ouvrir="${echap(c.dossier_societe)}" data-type="societe" title="Permanent › ${echap(c.dossier_societe)}">Ouvrir ↗</a>`
        : `<button class="lien-creer" data-creer="societe" data-client="${echap(c.id)}" title="Créer Permanent › ${echap(c.nom_nouveau_dossier)}">＋ Créer</button>`}</td>
      <td class="annees">${friseAnnees(c, "juridique")}</td></tr>`).join("")
      || `<tr><td colspan="8" style="text-align:center;color:var(--muted);padding:30px">Aucun client.</td></tr>`;
    $$("tbody tr[data-id]", tab).forEach((tr) => tr.onclick = (e) => { if (!e.target.closest("a, button")) ouvrirClient(tr.dataset.id); });
    if (doux && MOUVEMENT) $("tbody", tab).animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 240 });
  };
  const champR = $("input", barre);
  champR.oninput = () => { S.clientRecherche = champR.value; lignes(); };
  if (!["TOUS", "ACTIF", "ONBOARDING"].includes(S.clientFiltre)) S.clientFiltre = "TOUS";
  segments($("#f-clients", barre), S.clientFiltre, (v) => { S.clientFiltre = v; lignes(true); });
  entete(); lignes();
  if (S.dossiersARelire) setTimeout(relireDossiersEnFond, 300);  // une fois la page affichée
}

async function changerEcranClients(id) {
  const zone = $("#page");
  if (MOUVEMENT) { zone.classList.remove("entree"); zone.classList.add("sortie"); await attendre(140); }
  S.clientCourant = id; rendre(false);
  if (MOUVEMENT) { zone.classList.remove("sortie"); void zone.offsetWidth; zone.classList.add("entree"); }
}
const ouvrirClient = (id) => changerEcranClients(id);

function ficheClient(zone, c) {
  if (!c) { S.clientCourant = null; NAV.remplacer = true; return pageClients(zone); }  // adresse d'un client disparu : la liste
  const ligne = (l, v) => `<dt>${l}</dt><dd>${v ? echap(v) : "–"}</dd>`;
  const f = el(`<div class="fiche-client">
      <div><button class="btn lien" data-a="retour">${icone("retour")} Clients</button></div>
      <div style="display:flex;gap:12px;align-items:flex-start"><div style="flex:1"><h2 style="margin:0;font-size:24px">${echap(c.nom)}</h2>
        <div style="color:var(--muted)">${echap([c.type_libelle, c.forme, c.siren && "SIREN " + c.siren, c.ville].filter(Boolean).join(" · "))}</div></div>
        <div class="statut-client"><div class="segments" id="statut-client"><span class="pilule"></span>
            <button data-v="ACTIF">Actif</button><button data-v="ONBOARDING">Onboarding</button></div>
          <button class="btn fantome" data-a="archiver" title="Ancien client : rangé dans Paramètres › Archives, toutes ses informations sont gardées">Archiver</button></div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        ${c.pennylane ? `<a class="btn principal" href="${echap(c.pennylane)}" target="_blank" rel="noopener">Dossier Pennylane ↗</a>` : ""}
        <button class="btn" data-a="maj-infos" title="Contact, e-mail, téléphone, forme, SIREN : lus directement dans Pennylane (dossier cherché par son nom s'il n'est pas encore relié), vous validez">${icone("actualiser")} Mettre à jour les infos</button>
        ${c.dossier ? `<a class="btn principal" href="${echap(c.dossier_url)}" data-ouvrir="${echap(c.dossier)}" title="Dans l'Explorateur : Dossiers › Comptabilité › ${echap(c.dossier)} (Ctrl+clic : SharePoint)">${icone("dossier")} Dossier comptable</a>`
          : `<button class="btn" data-creer="compta" data-client="${echap(c.id)}">＋ Créer le dossier comptable</button>`}
        ${c.dossier_societe ? `<a class="btn principal" href="${echap(c.dossier_societe_url)}" data-ouvrir="${echap(c.dossier_societe)}" data-type="societe" title="Dans l'Explorateur : Dossiers › Permanent › ${echap(c.dossier_societe)} (Ctrl+clic : SharePoint)">${icone("dossier")} Dossier permanent</a>`
          : `<button class="btn" data-creer="societe" data-client="${echap(c.id)}">＋ Créer le dossier permanent</button>`}
        ${c.dossier ? `<a class="btn fantome" href="${echap(c.dossier_url)}" target="_blank" rel="noopener" title="Le dossier comptable, en ligne">SharePoint ↗</a>` : ""}
        ${c.pid ? '<button class="btn" data-a="fiche">Fiche prospect et historique</button>' : ""}</div>
      <div class="dossiers-annees">
        ${[["compta", "Dossier comptable", `Comptabilité › ${c.dossier || c.nom_nouveau_dossier} › année`, [...c.compta_anciennes, ...c.compta_annees]],
           ["juridique", "Juridique annuel", `Juridique annuel › année › ${c.nom_juridique || c.nom_nouveau_dossier}`, [...c.juridique_anciennes, ...c.juridique_annees]]]
          .map(([sorte, titre, chemin, annees]) => { const n = annees.filter((j) => j.dossier).length;
            return `<div class="ligne-annees"><div class="titre-annees" title="${echap(chemin)}"><b>${titre}</b>
              <span>${n ? `${n} année${n > 1 ? "s" : ""}` : "Aucune année pour l'instant"}</span></div>${friseAnnees(c, sorte, true)}</div>`; }).join("")}
        <div class="frise-legende"><span><i class="an ok"></i>dossier existant · cliquer pour l'ouvrir</span><span><i class="an vide">25</i>à créer</span>
          <span><i class="an plus">＋</i>année suivante</span></div></div>
      <div class="cartes">
        <div class="groupe"><div class="groupe-titre">CONTACT</div><dl class="lignes">${ligne("Dirigeant", [c.contact, c.qualite].filter(Boolean).join(" · "))}${c.email ? `<dt>E-mail</dt><dd class="avec-copie"><a href="mailto:${echap(c.email)}" title="Écrire dans Outlook">${echap(c.email)}</a>${boutonCopier(c.email, "E-mail")}</dd>` : ligne("E-mail", c.email)}
          ${c.telephone ? `<dt>Téléphone</dt><dd class="avec-copie"><a href="tel:${echap(c.telephone.replace(/[^\d+]/g, ""))}" title="Appeler (Teams ou téléphone du PC)">${echap(c.telephone)}</a>${boutonCopier(c.telephone, "Téléphone")}</dd>` : ligne("Téléphone", c.telephone)}</dl></div>
        <div class="groupe"><div class="groupe-titre">SOCIÉTÉ</div><dl class="lignes">${ligne("Forme", c.forme)}${ligne("SIREN", c.siren)}
          ${ligne("Adresse", [c.adresse, c.cp, c.ville].filter(Boolean).join(" "))}${ligne("Créée le", c.cree_le && dateFr(c.cree_le, true))}${ligne("Activité", c.activite)}</dl></div>
        <div class="groupe"><div class="groupe-titre">FISCAL</div><dl class="lignes">${ligne("Fiscalité", c.fiscalite)}${ligne("Régime", c.regime)}${ligne("TVA", c.tva)}</dl></div>
        <div class="groupe"><div class="groupe-titre">CABINET</div><dl class="lignes">${ligne("Collaborateur", c.collaborateur)}${ligne("Expert-comptable", c.responsable)}
          ${ligne("Mandat Pennylane", c.mandat)}${ligne("Missions", c.missions)}${ligne("Lettre signée le", c.signee_le && dateFr(c.signee_le, true))}${ligne("Source", c.source)}</dl></div>
      </div>
      ${c.pid ? '<div class="groupe" id="bloc-qualification"></div>' : ""}
      ${c.statut === "ONBOARDING" ? `<div class="onboarding"><div class="groupe-titre">ONBOARDING · PIÈCES À RECEVOIR</div>
        ${c.pieces.map((x) => `<div>○ ${echap(x)}</div>`).join("")}
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
          ${c.pid ? '<button class="btn petit" data-a="questionnaire" title="Envoi du questionnaire en ligne, relances, pièces reçues (page Onboarding)">Questionnaire en ligne</button>' : ""}
          <span class="en-dev" style="padding:6px 12px">Parcours d'onboarding (impots.gouv, guide) · en développement</span>
          ${c.pid ? '<button class="btn petit" data-a="pipeline" title="Le dossier redevient prospect, à l’étape choisie ; rien n’est effacé">Remettre dans le pipeline</button>' : ""}
          ${c.pid ? '<button class="btn principal petit" data-a="termine">Onboarding terminé</button>' : ""}</div></div>` : ""}
    </div>`);
  zone.append(f);
  $('[data-a="retour"]', f).onclick = () => changerEcranClients(null);
  if (c.pid) blocQualification($("#bloc-qualification", f), c.pid);  // catalogue.js
  $('[data-a="fiche"]', f)?.addEventListener("click", () => ouvrirFiche(c.pid));
  $('[data-a="maj-infos"]', f)?.addEventListener("click", () => completerAvecClaude(c.id));
  const changerStatut = async (statut, message) => {
    try { await api("POST", "/api/clients/statut", { id: c.id, statut }); toast(message); } catch (e) { return signalerErreur(e); }
    await chargerClients(); rendre(false);
  };
  segments($("#statut-client", f), c.statut, (v) => {
    if (v !== c.statut) changerStatut(v, `${c.nom} : ${v === "ACTIF" ? "client actif" : "remis en onboarding"}.`);
  });
  $('[data-a="archiver"]', f).onclick = () => {
    const v = fenetre({ titre: `Archiver « ${echap(c.nom)} » ?`, classe: "moyenne",
      sous: "Le client quitte la liste des clients. Toutes ses informations sont gardées dans Paramètres › Archives, d'où « Restaurer » le remet.",
      pied: `<button class="btn fantome" data-a="non">Annuler</button><button class="btn principal" data-a="oui">Archiver</button>` });
    $('[data-a="non"]', v).onclick = v.fermer;
    $('[data-a="oui"]', v).onclick = async () => {
      v.fermer();
      try { await api("POST", "/api/clients/statut", { id: c.id, statut: "ARCHIVE" }); } catch (e) { return signalerErreur(e); }
      toast("Archivé. Retrouvez-le dans Paramètres › Archives.", { duree: 8000, action: "Annuler", auClic: async () => {
        try { await api("POST", "/api/clients/statut", { id: c.id, statut: c.statut }); toast(`${c.nom} : de retour dans la liste.`); } catch (e) { return signalerErreur(e); }
        await chargerClients(); if (S.page === "clients") rendre(false);
        lireTableau();
      } });
      S.clientCourant = null; await chargerClients(); rendre(false); lireTableau();
    };
    setTimeout(() => $('[data-a="oui"]', v)?.focus(), 80);
  };
  $('[data-a="pipeline"]', f)?.addEventListener("click", () => fenetreRemettrePipeline(c));
  $('[data-a="termine"]', f)?.addEventListener("click", async () => {
    await executer(api("POST", `/api/prospects/${c.pid}/onboarding-termine`, {}), `${c.nom} : onboarding terminé, client actif.`);
    await chargerClients(); rendre(false);
  });
  $('[data-a="questionnaire"]', f)?.addEventListener("click", () => { S.onbOuvrir = c.pid; aller("onboarding"); });
}

/** Client en onboarding issu d'un prospect : redevient prospect, à l'étape choisie (par défaut la dernière). Rien n'est effacé ;
 *  Ctrl+Z (ou « Annuler ») le remet en onboarding. */
function fenetreRemettrePipeline(c) {
  const etapes = R().etapes;
  const defaut = etapes.some(([e]) => e === "LETTRE_ENVOYEE") ? "LETTRE_ENVOYEE" : etapes[etapes.length - 1][0];
  const f = fenetre({ titre: `Remettre « ${echap(c.nom)} » dans le pipeline ?`, classe: "moyenne",
    sous: "Le dossier redevient prospect et quitte Clients et Onboarding. Rien n’est effacé : lettres, honoraires, contacts, questionnaire et pièces restent. Le lien du questionnaire ne marche plus jusqu’à une nouvelle signature.",
    corps: champ("etape", "Étape de retour", `<select id="c-etape" name="etape" class="saisie">${etapes.map(([e, l]) => `<option value="${e}" ${e === defaut ? "selected" : ""}>${echap(l)}</option>`).join("")}</select>`),
    pied: `<button class="btn fantome" data-a="non">Annuler</button><button class="btn principal" data-a="oui">Remettre dans le pipeline</button>` });
  $('[data-a="non"]', f).onclick = f.fermer;
  $('[data-a="oui"]', f).onclick = async () => {
    const etape = $('[name="etape"]', f).value, libelle = etapes.find(([e]) => e === etape)[1];
    $('[data-a="oui"]', f).disabled = true;
    try { await executer(api("POST", `/api/prospects/${c.pid}/pipeline`, { etape }), `${c.nom} : remis dans le pipeline (${libelle}).`); }
    catch { $('[data-a="oui"]', f).disabled = false; return; }
    f.fermer();
    S.clientCourant = null; S.onb = null; await chargerClients().catch(signalerErreur); if (S.page === "clients") rendre(false); lireTableau();
  };
}

// Dossier client dans l'Explorateur : par le CRM lui-même s'il tourne sur ce PC (réglage « reseau ») ; sinon SharePoint.
// (La version du cabinet ouvre aussi l'Explorateur depuis le CRM en ligne, par un petit programme du poste : non publié ici.)
function ouvreurInstalle() { return false; }
async function ouvrirDossier(dossier, adresseSharePoint, type = "") {
  let r = { ouvert: false };
  try { r = await api("POST", "/api/clients/ouvrir", { dossier, type }); } catch { /* serveur distant : on passe à la suite */ }
  const lieu = `${{ societe: "Permanent", juridique: "Juridique annuel" }[type] || "Comptabilité"} › ${dossier.replace("/", " › ")}`;
  if (r.ouvert) return toast(`Dossier ouvert dans l'Explorateur : ${lieu}`);
  window.open(adresseSharePoint, "_blank", "noopener");
  toast(`Ouvert dans SharePoint : ${lieu}.`, { duree: 6000 });
}
/**
 * Frise des années d'un client, la même pour le dossier comptable (Comptabilité › NOM › année) et le juridique annuel
 * (Juridique annuel › année › NOM) : année marquée d'un point = le dossier existe (clic : l'ouvrir) ; année pâle = il manque
 * (clic : le créer) ; « ＋ » au bout : l'année suivante. L'année en cours est soulignée. La grande frise (fiche) montre aussi
 * les années plus anciennes du client.
 */
function friseAnnees(c, sorte, grande = false) {
  const courante = String(new Date().getFullYear());
  const compta = sorte === "compta";
  const titre = compta ? "Dossier comptable" : "Juridique annuel";
  const annees = compta ? [...(grande ? c.compta_anciennes : []), ...c.compta_annees] : [...(grande ? c.juridique_anciennes : []), ...c.juridique_annees];
  const prochaine = compta ? c.compta_prochaine : c.juridique_prochaine;
  const cases = annees.map((j) => {
    const libelle = grande ? j.annee : j.annee.slice(2);
    const cls = `an${j.annee === courante ? " courante" : ""}`;
    return j.dossier
      ? `<a class="${cls} ok" href="${echap(j.url)}" data-ouvrir="${echap(j.dossier)}" data-type="${compta ? "" : "juridique"}" title="${titre} ${j.annee} : ouvrir le dossier (Ctrl+clic : SharePoint)">${libelle}</a>`
      : `<button class="${cls} vide" data-creer="${sorte}" data-annee="${j.annee}" data-client="${echap(c.id)}" title="${titre} ${j.annee} : pas encore de dossier · cliquer pour le créer">${libelle}</button>`;
  });
  cases.push(`<button class="an plus" data-creer="${sorte}" data-annee="${prochaine}" data-client="${echap(c.id)}" title="${titre} : ajouter l'année ${prochaine}">${grande ? `＋ ${prochaine}` : "＋"}</button>`);
  return `<div class="frise${grande ? " grande" : ""}" role="group" aria-label="${titre}">${cases.join("")}</div>`;
}

/** Crée le dossier manquant d'un client dans SharePoint (synchronisé dans OneDrive) : nom proposé, modifiable. Jamais de suppression. */
// ---------- Synchro Pennylane : la liste des dossiers du cabinet, et les dossiers qui manquent dans SharePoint ----------
// La synchro continue en arrière-plan si on change de page ; à la fin, la fenêtre s'ouvre (page Clients) ou un message propose « Voir ».
function majBoutonSynchro() {
  const b = $('[data-a="synchro"]');
  if (!b) return;
  b.disabled = !!S.synchroPl;
  b.innerHTML = S.synchroPl ? `<span class="point-attente"></span> Lecture de Pennylane…` : `${icone("actualiser")} Synchro Pennylane`;
}
function quandPret(ouvrir, message) {  // fenêtre tout de suite sur la page Clients, sinon un message « Voir »
  if (S.page === "clients" && !$("#couche-modales").children.length) return ouvrir();
  toast(message, { action: "Voir", auClic: ouvrir, duree: 15000 });
}

async function synchroPennylane() {
  if (S.synchroPl) return;
  let etat;
  try { etat = await api("GET", "/api/pennylane"); } catch (e) { return signalerErreur(e); }
  if (!etat.configure) return fenetreJetonPennylane(() => synchroPennylane());
  S.synchroPl = true; majBoutonSynchro();
  let r;
  try { r = await api("POST", "/api/pennylane/synchro", { appliquer: false }); }  // aperçu : rien n'est écrit
  catch (e) { S.synchroPl = false; majBoutonSynchro(); return toast(e.message, { erreur: true, duree: 9000, action: "Jeton", auClic: () => fenetreJetonPennylane(() => synchroPennylane()) }); }
  S.synchroPl = false; majBoutonSynchro();
  if (r.apercu) return quandPret(() => confirmerSynchro(r), `Synchro Pennylane : ${r.ajoutes.length} dossier${r.ajoutes.length > 1 ? "s" : ""} à ajouter, à valider.`);
  terminerSynchro(r);
}

async function terminerSynchro(r) {
  S.clients = null;
  await chargerClients().catch(signalerErreur);
  if (S.page === "clients" && !S.clientCourant) rendre(false);
  quandPret(() => fenetreSynchroPennylane(r), "Synchro Pennylane terminée.");
}

/** Avant d'écrire quoi que ce soit : les dossiers à ajouter, cochés un par un (pas cochés = ignorés pour toujours, Paramètres pour
 *  revenir en arrière), et les fiches qui seraient complétées. */
function confirmerSynchro(r) {
  const noms = (xs) => `<div class="synchro-liste">${xs.map((x) => `<div class="synchro-ligne"><span>${echap(x.nom)}</span></div>`).join("")}</div>`;
  const f = fenetre({ titre: "Mettre à jour la liste des clients ?", sous: `${r.pennylane} dossier${r.pennylane > 1 ? "s" : ""} lus dans Pennylane. Rien n'a encore été modifié.`,
    classe: "moyenne",
    corps: `${r.ajoutes.length ? `<div class="groupe"><div class="groupe-titre">À AJOUTER À LA LISTE DES CLIENTS : COCHEZ CEUX QUI MANQUENT VRAIMENT</div>
        <label class="case tout-cocher"><input type="checkbox" checked data-tout>Tout cocher</label>
        <div class="synchro-liste">${r.ajoutes.map((x) => `<label class="case synchro-ligne"><input type="checkbox" checked data-ajout="${echap(x.id)}">${echap(x.nom)}</label>`).join("")}</div>
        <small class="aide">Les dossiers non cochés sont ignorés pour toujours : ils ne seront plus proposés (Paramètres › Pennylane pour revenir en arrière).</small></div>` : ""}
      ${r.completes.length ? `<div class="groupe"><div class="groupe-titre">FICHES COMPLÉTÉES : SIREN, LIEN, ADRESSE VIDES (${r.completes.length})</div>${noms(r.completes)}</div>` : ""}
      <small class="aide">Aucune fiche n'est effacée ni écrasée, rien n'est créé dans SharePoint ni écrit dans Pennylane. L'ancienne liste est sauvegardée.</small>`,
    pied: `<button class="btn fantome" data-a="non">Ne rien changer</button><button class="btn principal" data-a="oui">Mettre à jour la liste</button>` });
  const cases = $$("[data-ajout]", f);
  $("[data-tout]", f)?.addEventListener("change", (e) => cases.forEach((c) => { c.checked = e.target.checked; }));
  const compter = () => {
    const n = cases.filter((c) => c.checked).length;
    $('[data-a="oui"]', f).textContent = cases.length ? `Ajouter ${n} dossier${n > 1 ? "s" : ""}${r.completes.length ? " et compléter" : ""}` : "Mettre à jour la liste";
  };
  f.addEventListener("change", compter); compter();
  $('[data-a="non"]', f).onclick = f.fermer;
  $('[data-a="oui"]', f).onclick = async () => {
    const ajouter = cases.filter((c) => c.checked).map((c) => c.dataset.ajout), ignorer = cases.filter((c) => !c.checked).map((c) => c.dataset.ajout);
    if (ignorer.length && !confirm(`${ignorer.length} dossier${ignorer.length > 1 ? "s" : ""} non coché${ignorer.length > 1 ? "s" : ""} : ne plus jamais le${ignorer.length > 1 ? "s" : ""} proposer ?\n(Paramètres › Pennylane pour revenir en arrière.)`)) return;
    f.fermer();
    S.synchroPl = true; majBoutonSynchro();
    let res;
    try { res = await api("POST", "/api/pennylane/synchro", { appliquer: true, ajouter, ignorer }); } catch (e) { S.synchroPl = false; majBoutonSynchro(); return signalerErreur(e); }
    S.synchroPl = false; majBoutonSynchro();
    terminerSynchro(res);
  };
}

/** Relier Pennylane une fois : jeton du cabinet en lecture seule (un administrateur Pennylane du cabinet). */
function fenetreJetonPennylane(apres) {
  const f = fenetre({ titre: "Relier Pennylane", sous: "Une seule fois, par un administrateur du cabinet dans Pennylane. Le CRM ne fait que lire la liste des dossiers.", classe: "moyenne",
    corps: `<ol class="etapes-action">
        <li>Dans Pennylane : <b>Paramètres du cabinet › Jetons du cabinet › Générer un jeton API</b>.</li>
        <li>Nom : « CRM Cabinet ». Accès : seulement <b>companies:readonly</b> (lecture des dossiers). Choisissez une date d'expiration.</li>
        <li>« Générer le jeton », copiez-le (Pennylane ne le montre qu'une fois) et collez-le ci-dessous.</li></ol>
      ${champ("jeton", "Jeton Pennylane du cabinet", saisie("jeton", "", 'type="password" autocomplete="off" placeholder="Collez le jeton ici"'))}
      <small class="aide">Gardé chiffré dans le CRM, jamais affiché ni envoyé ailleurs qu'à Pennylane.</small>`,
    pied: `<button class="btn fantome" data-a="non">Annuler</button><button class="btn principal" data-a="ok">Relier Pennylane</button>` });
  $('[data-a="non"]', f).onclick = f.fermer;
  $('[data-a="ok"]', f).onclick = async (ev) => {
    const b = ev.currentTarget; b.disabled = true; b.textContent = "Vérification…";
    try { await api("POST", "/api/pennylane/jeton", { jeton: $('[name="jeton"]', f).value }); f.fermer(); toast("Pennylane relié."); apres?.(); }
    catch (e) { erreursChamps(f, e.champs); if (!e.champs) signalerErreur(e); b.disabled = false; b.textContent = "Relier Pennylane"; }
  };
}

/** Compte rendu : dossiers ajoutés depuis Pennylane, dossiers Pennylane sans dossier SharePoint (à créer), et l'inverse. */
function fenetreSynchroPennylane(r) {
  const an = String(S.etat.aujourdhui).slice(0, 4);
  const liste = (xs, creer) => xs.length ? `<div class="synchro-liste">${xs.map((x) => `<div class="synchro-ligne"><span>${echap(x.nom)}</span>
      ${creer ? `<button class="btn petit" data-creer-compta="${echap(x.id)}">${icone("dossier")} Créer le dossier</button>` : ""}</div>`).join("")}</div>`
    : '<div class="succes-ligne">Rien à signaler.</div>';
  const f = fenetre({ titre: "Synchro Pennylane", sous: `${r.pennylane} dossier${r.pennylane > 1 ? "s" : ""} dans Pennylane · ${instantFr(r.le)}`, classe: "moyenne",
    corps: `<div class="synchro-chiffres">
        <div><b>${r.ajoutes.length}</b><span>ajouté${r.ajoutes.length > 1 ? "s" : ""} à la liste des clients</span></div>
        <div><b>${r.completes.length}</b><span>fiche${r.completes.length > 1 ? "s" : ""} complétée${r.completes.length > 1 ? "s" : ""} (SIREN, lien, adresse)</span></div>
        <div class="${r.manquants.length ? "alerte-chiffre" : ""}"><b>${r.manquants.length}</b><span>sans dossier comptable dans SharePoint</span></div></div>
      <div class="groupe"><div class="groupe-titre">DANS PENNYLANE, SANS DOSSIER COMPTABLE</div>${liste(r.manquants, true)}</div>
      <div class="groupe"><div class="groupe-titre">DOSSIER COMPTABLE, MAIS PAS DANS PENNYLANE</div>${liste(r.absents, false)}
        ${r.absents.length ? '<small class="aide">Ancien client, nom différent dans Pennylane, ou dossier à ajouter dans Pennylane : à vérifier.</small>' : ""}</div>
      ${r.incomplets ? `<div class="groupe"><div class="groupe-titre">FICHES SANS CONTACT, E-MAIL, TÉLÉPHONE OU FORME (${r.incomplets})</div>
        <div>Claude Desktop peut les chercher dans Pennylane (connecteur Pennylane), comme pour la relance bancaire. Vous validez avant toute écriture.</div>
        <div><button class="btn petit" data-a="claude">Compléter avec Claude</button></div></div>` : ""}`,
    pied: '<button class="btn principal" data-a="ok">Fermer</button>' });
  $('[data-a="ok"]', f).onclick = f.fermer;
  $('[data-a="claude"]', f)?.addEventListener("click", () => { f.fermer(); completerAvecClaude(); });
  $$("[data-creer-compta]", f).forEach((b) => b.onclick = () => {
    const c = (S.clients || []).find((x) => x.id === b.dataset.creerCompta);
    if (c) fenetreCreerDossier(c, "compta", an);
  });
}

// ---------- Compléter les fiches avec Claude Desktop (connecteur Pennylane) : comme la relance bancaire ----------
/** Sur ce PC : Claude Desktop s'ouvre et reçoit le prompt, le CRM attend le fichier en arrière-plan. En ligne : prompt à coller dans
 *  Claude Desktop, puis sa réponse à recoller ici. Dans les deux cas, rien n'est écrit sans validation. */
/** « Mettre à jour les infos » : le CRM lit lui-même Pennylane (forme, SIREN, contact principal), puis vous validez. Pennylane pas
 *  encore connecté au CRM : fenêtre pour le connecter (une seule fois pour le cabinet), l'ancienne méthode (Claude) restant en secours. */
async function completerAvecClaude(id = "") {
  const b = $('[data-a="maj-infos"]'); if (b) b.disabled = true;
  const attente = setTimeout(() => toast(id ? "Lecture de la fiche dans Pennylane…" : "Lecture des fiches dans Pennylane…"), 600);
  let r;
  try { r = await api("POST", "/api/pennylane/infos", id ? { id } : {}); }
  catch (e) {
    clearTimeout(attente); if (b) b.disabled = false;
    if (e.connecter) return fenetreConnecterPennylane(e.message, id);
    return toast(e.message, { erreur: true, duree: 8000 });
  }
  clearTimeout(attente); if (b) b.disabled = false;
  if (!r.dossiers) return toast("Toutes les fiches Pennylane ont déjà contact, e-mail, téléphone et forme.");
  validerClaude(r.propositions, r.introuvables);
}

function fenetreConnecterPennylane(message = "", id = "") {
  const f = fenetre({ titre: "Connecter Pennylane au CRM", sous: "Le CRM lira lui-même les fiches dans Pennylane : plus besoin de Claude", classe: "moyenne",
    corps: `${message && !message.startsWith("Pennylane n'est pas connecté") ? `<div class="alerte">${echap(message)}</div>` : ""}
      <ol style="margin:0;padding-left:20px;line-height:1.6">
        <li><b>Une seule fois pour le cabinet</b> : « Connecter Pennylane », se connecter à Pennylane et accepter l'accès de CRM Cabinet.</li>
        <li>Ensuite, « Mettre à jour les infos » lit directement la forme, le SIREN et le contact dans Pennylane, pour toute l'équipe.</li></ol>
      <div><a class="btn principal" href="/api/pennylane/connecter">Connecter Pennylane</a></div>
      <details><summary style="cursor:pointer;color:var(--muted)">Autre méthode (secours) : Claude</summary>
        <div style="margin-top:8px"><button class="btn petit" data-a="claude">Mettre à jour avec Claude</button></div></details>` });
  $('[data-a="claude"]', f).onclick = () => { f.fermer(); completerParClaude(id); };
}

/** Secours : l'ancienne méthode, par Claude (Claude Desktop sur ce PC, ou texte à coller). */
async function completerParClaude(id = "") {
  let r;
  try { r = await api("POST", "/api/pennylane/claude", id ? { id } : {}); } catch (e) { return toast(e.champs ? Object.values(e.champs)[0] : e.message, { erreur: true, duree: 8000 }); }
  if (!r.dossiers) return toast("Toutes les fiches Pennylane ont déjà contact, e-mail, téléphone et forme.");
  if (!r.lance && r.lien && ouvreurInstalle()) {  // (version du cabinet : un programme du poste lance Claude Code ; jamais ici)
    location.href = r.lien;
    toast(`Claude relit ${r.dossiers > 1 ? `${r.dossiers} fiches` : "la fiche"} dans Pennylane, en arrière-plan sur ce PC. Continuez à travailler : le CRM vous prévient.`, { duree: 9000 });
    return attendreClaude();
  }
  if (r.lance) {
    toast(r.mode === "arriere-plan" ? `Claude relit ${r.dossiers > 1 ? `${r.dossiers} fiches` : "la fiche"} dans Pennylane, en arrière-plan (aucune fenêtre). Continuez à travailler : le CRM vous prévient.`
      : `Claude Desktop relit ${r.dossiers > 1 ? `${r.dossiers} fiches` : "la fiche"} dans Pennylane. Vous pouvez continuer à travailler : le CRM vous prévient.`, { duree: 9000 });
    return attendreClaude();
  }
  const f = fenetre({ titre: "Compléter avec Claude", sous: `${r.dossiers} fiche${r.dossiers > 1 ? "s" : ""} à compléter. Ouvrez Claude Desktop, collez ce texte, puis collez ici sa réponse.`,
    classe: "moyenne", corps: `<textarea class="saisie" readonly style="min-height:140px;font-size:12px">${echap(r.prompt)}</textarea>
      <div><button class="btn petit" data-a="copier">Copier le texte pour Claude</button></div>
      ${champ("texte", "Réponse de Claude (le tableau JSON)", zoneTexte("texte", "", 'style="min-height:110px" placeholder="[{&quot;pennylane_id&quot;: …}]"'))}`,
    pied: '<button class="btn fantome" data-a="non">Annuler</button><button class="btn principal" data-a="ok">Voir ce qui sera complété</button>' });
  $('[data-a="copier"]', f).onclick = async () => { try { await navigator.clipboard.writeText(r.prompt); toast("Texte copié : collez-le dans Claude Desktop."); } catch { /* sans presse-papiers */ } };
  $('[data-a="non"]', f).onclick = f.fermer;
  $('[data-a="ok"]', f).onclick = async () => {
    try { const res = await api("POST", "/api/pennylane/claude/resultat", { texte: $('[name="texte"]', f).value }); f.fermer(); validerClaude(res.propositions, res.introuvables); }
    catch (e) { erreursChamps(f, e.champs); }
  };
}

function attendreClaude() {
  clearInterval(S.attenteClaude);
  S.attenteClaude = setInterval(async () => {
    let e;
    try { e = await api("GET", "/api/pennylane/claude"); } catch { return; }
    if (e.etat === "attente") return;
    clearInterval(S.attenteClaude); S.attenteClaude = null;
    if (e.etat === "pret") quandPret(() => validerClaude(e.propositions, e.introuvables),
      e.introuvables?.length && !e.propositions.length ? `Pas dans Pennylane : ${e.introuvables.join(", ")}.` : `Claude a fini : ${e.propositions.length} fiche${e.propositions.length > 1 ? "s" : ""} à mettre à jour, à valider.`);
    else toast(e.etat === "erreur" ? e.message : e.etat === "expire" ? "Pas de réponse de Claude après 30 minutes." : "Réponse de Claude illisible : relancez « Mettre à jour les infos ».", { erreur: true, duree: 9000 });
  }, 8000);
}

/** Informations trouvées par Claude : une case vide de la fiche est cochée d'office ; une valeur différente de la fiche est montrée avec
 *  l'actuelle, non cochée (à cocher pour la remplacer). Seules les cases cochées sont écrites. */
function validerClaude(props, introuvables = []) {
  const absents = introuvables.length ? `<div class="alerte"><b>Pas trouvé dans Pennylane : ${echap(introuvables.join(", "))}.</b>
    Le dossier n'existe pas dans Pennylane, ou sous un autre nom : à vérifier dans Pennylane (ou à y créer).</div>` : "";
  if (!props.length) {
    if (!introuvables.length) return toast("Fiche à jour : rien de nouveau dans Pennylane.");
    const f = fenetre({ titre: "Pas dans Pennylane", classe: "moyenne", corps: absents, pied: '<button class="btn principal" data-a="ok">Compris</button>' });
    $('[data-a="ok"]', f).onclick = f.fermer;
    return;
  }
  const NOMS = { forme: "Forme", siren: "SIREN", contact: "Contact", email: "E-mail", telephone: "Téléphone", pennylane: "Relier au dossier Pennylane" };
  const f = fenetre({ titre: "Mettre à jour les infos ?", sous: "D'après Pennylane. Cochez ce qui doit aller dans la fiche.", classe: "moyenne",
    corps: `${absents}<div class="claude-liste">${props.map((p, i) => `<div class="claude-fiche"><b>${echap(p.nom)}</b>
      <table class="comparaison"><thead><tr><th></th><th>Information</th><th>Actuellement dans la fiche</th><th></th><th>D'après Pennylane</th></tr></thead><tbody>
      ${Object.entries(p.champs).map(([k, x]) => `<tr class="${x.ancien ? "change" : "nouveau"}">
        <td><label class="case"><input type="checkbox" ${x.ancien ? "" : "checked"} data-p="${i}" data-k="${k}" aria-label="${NOMS[k]}"></label></td>
        <td class="muted">${NOMS[k]}</td><td class="ancien">${x.ancien ? echap(x.ancien) : '<span class="vide">vide</span>'}</td><td class="fleche">→</td>
        <td class="nouveau-v">${echap(x.valeur)}</td></tr>`).join("")}</tbody></table></div>`).join("")}</div>`,
    pied: '<button class="btn fantome" data-a="non">Ne rien changer</button><button class="btn principal" data-a="ok">Mettre à jour</button>' });
  $('[data-a="non"]', f).onclick = f.fermer;
  $('[data-a="ok"]', f).onclick = async () => {
    const lignes = props.map((p, i) => ({ id: p.id, champs: Object.fromEntries($$(`[data-p="${i}"]`, f).filter((c) => c.checked).map((c) => [c.dataset.k, p.champs[c.dataset.k].valeur])) }))
      .filter((l) => Object.keys(l.champs).length);
    try { const r = await api("POST", "/api/pennylane/claude/appliquer", { lignes }); f.fermer(); toast(`${r.champs} information${r.champs > 1 ? "s" : ""} ajoutée${r.champs > 1 ? "s" : ""} aux fiches.`);
      S.clients = null; await chargerClients().catch(signalerErreur); if (S.page === "clients") rendre(false); }
    catch (e) { signalerErreur(e); }
  };
}

function fenetreCreerDossier(c, type, annee) {
  const anneeSeule = type === "compta" && c.dossier;  // nouvelle année dans le dossier comptable existant : rien à nommer
  const propose = type === "juridique" ? c.nom_juridique || c.nom_nouveau_dossier : c.nom_nouveau_dossier || c.nom;
  const lieu = { compta: anneeSeule ? `Dossiers › Comptabilité › ${c.dossier} › ${annee}` : `Dossiers › Comptabilité (avec l'année ${annee})`,
    societe: "Dossiers › Permanent", juridique: `Dossiers › Juridique annuel › ${annee}` }[type];
  const titre = { compta: anneeSeule ? `Dossier comptable : ajouter ${annee}` : "Créer le dossier comptable", societe: "Créer le dossier permanent",
    juridique: `Juridique annuel : ajouter ${annee}` }[type];
  const libelleOk = anneeSeule || type === "juridique" ? `Créer ${annee}` : "Créer le dossier";
  const f = fenetre({ titre, sous: `${echap(c.nom)} · SharePoint › ${echap(lieu)}`, classe: "moyenne",
    corps: `${anneeSeule ? "" : champ("nom", "Nom du dossier", saisie("nom", propose, 'maxlength="150"'))}
      <div style="color:var(--muted)">${type === "compta" ? `L'année ${annee} est créée avec les sous-dossiers du modèle de l'année (comptable, fiscal, social). ` : ""}
        Le dossier est créé dans SharePoint et apparaît dans OneDrive sur chaque PC. S'il existe déjà, il est repris tel quel : rien n'est remplacé.</div>`,
    pied: `<button class="btn fantome" data-a="non">Annuler</button><button class="btn principal" data-a="ok">${libelleOk}</button>` });
  $('[data-a="non"]', f).onclick = f.fermer;
  if (anneeSeule) setTimeout(() => $('[data-a="ok"]', f)?.focus(), 80);
  $('[data-a="ok"]', f).onclick = async (ev) => {
    const b = ev.currentTarget; b.disabled = true; b.textContent = "Création…";
    try {
      const r = await api("POST", "/api/clients/dossier", { id: c.id, type, annee, nom: anneeSeule ? c.dossier : $('[name="nom"]', f).value });
      toast(r.cree ? `Dossier créé : ${r.chemin}` : `Ce dossier existait déjà : ${r.chemin}`);
      f.fermer();
      await chargerClients(); if (S.page === "clients") rendre(false);
    } catch (e) {
      b.disabled = false; b.textContent = libelleOk;
      if (e.champs) erreursChamps(f, e.champs); else signalerErreur(e);
    }
  };
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-creer]");
  if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const c = (S.clients || []).find((x) => String(x.id) === b.dataset.client);
  if (c) fenetreCreerDossier(c, b.dataset.creer, b.dataset.annee || String(new Date().getFullYear()));
}, true);
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-ouvrir]");
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;  // Ctrl+clic : SharePoint dans un nouvel onglet, comme un lien normal
  e.preventDefault(); e.stopPropagation();
  ouvrirDossier(a.dataset.ouvrir, a.href, a.dataset.type || "");
}, true);

// ---------- Lettres de mission ----------
const TYPES_DOSSIER = { SOCIETE: "Société", EI: "Entreprise individuelle", PARTICULIER: "Particulier" };

async function pageLivrables(zone) {
  let d;
  try { d = await api("GET", "/api/lettres"); } catch (e) { return signalerErreur(e); }
  S.modelesLettres = d.modeles; S.annexe2 = d.annexe2;
  const z = el(`<div class="page-scroll"><div class="barre">
      <span class="espace"></span><button class="btn principal" data-a="nouvelle">${icone("plus")} Nouvelle lettre de mission</button></div>
    <div class="liste-lettres"></div></div>`);
  zone.append(z);
  $('[data-a="nouvelle"]', z).onclick = () => assistantLettre();
  const liste = $(".liste-lettres", z);
  if (!d.lettres.length) {  // page vide : un seul appel, au centre de la page
    liste.replaceWith(el(`<div class="vide-page"><div class="rond-ic">${icone("livrables")}</div><h2>Aucune lettre pour l'instant</h2>
      <p>Choisissez un dossier : le CRM reprend ce qu'il sait déjà (fiche, Pennylane, répertoire des entreprises) et ne vous demande que le reste.</p>
      <button class="btn principal">${icone("plus")} Nouvelle lettre de mission</button></div>`));
    $(".barre", z).remove();  // pas de bouton en double : celui du centre suffit
    $(".vide-page .btn", z).onclick = () => assistantLettre();
    return;
  }
  for (const e of d.lettres) {
    const ligne = el(`<div class="lettre-ligne">${icone("livrables")}
        <div class="qui"><b>${echap(e.dossier.nom || "Sans nom")}</b><small>${echap(e.libelle)}${e.partenaire ? " · avec partenaire" : ""} · ${instantFr(e.le)} · ${echap(e.par)}</small>
          ${e.restantes.length ? `<span class="pastille p-orange">${e.restantes.length} zone${e.restantes.length > 1 ? "s" : ""} à compléter</span>` : ""}</div>
        ${e.pdf ? `<a class="btn petit" href="/api/lettres/${e.id}/pdf?voir=1" target="_blank" rel="noopener">PDF</a>`
          : `<button class="btn petit" data-a="pdf" title="${echap(e.pdf_erreur || "Ranger dans SharePoint et convertir en PDF")}">${e.pdf_erreur ? "⚠ " : ""}Créer le PDF</button>`}
        <a class="btn petit" href="/api/lettres/${e.id}/fichier">Word</a>
        <span class="jse-zone"></span>
        <button class="btn petit principal" data-a="envoyer" title="Écrire le mail, la lettre en pièce jointe">${icone("mail")} Envoyer</button>
        <button class="btn petit" data-a="modifier">Modifier</button>
        <button class="btn petit fantome" data-a="archiver" title="Archiver (rien n'est supprimé)">${icone("fermer")}</button></div>`);
    if (e.modele !== "CONFRATERNELLE") rendreJse(e, $(".jse-zone", ligne));
    $('[data-a="modifier"]', ligne).onclick = async () => {
      if (e.modele === "CONFRATERNELLE") { aller("pipeline"); return ouvrirFiche(e.dossier.ref, "ancien"); }
      const r = await api("GET", `/api/lettres/${e.id}`); assistantLettre(r.lettre.valeurs, e.id);
    };
    $('[data-a="envoyer"]', ligne).onclick = (ev) => envoyerLettre(e, ev.currentTarget);
    $('[data-a="pdf"]', ligne)?.addEventListener("click", async (ev) => {
      const b = ev.currentTarget;
      b.disabled = true; b.textContent = "PDF en cours…";
      let r;
      try { r = await fairePdf(e.id); } catch (err) { signalerErreur(err); return rendre(false); }
      if (r.lettre.pdf) toast(`PDF créé et rangé dans SharePoint › ${r.lettre.classement.dossier}.`);
      else toast(r.lettre.pdf_erreur, r.action?.type === "reconnecter" ? { erreur: true, action: "Paramètres", auClic: () => { S.paramSection = "messagerie"; aller("parametres"); }, duree: 9000 } : { erreur: true, duree: 9000 });
      rendre(false);
    });
    $('[data-a="archiver"]', ligne).onclick = () => archivageLettre(e, "archiver");
    liste.append(ligne);
  }
}

/** Archiver, restaurer, ou relancer le déplacement SharePoint resté à faire : la page suit. */
async function archivageLettre(e, quoi) {
  let r;
  try { r = await api("POST", `/api/lettres/${e.id}/${quoi}`, {}); } catch (err) { signalerErreur(err); return null; }
  const sp = r.lettre.archives_sp;
  if (quoi === "archiver") toast("Archivé. Retrouvez-le dans Paramètres › Archives.", { duree: 8000, action: "Annuler", auClic: () => archivageLettre(e, "desarchiver") });
  if (sp?.a_faire) toast(`SharePoint : déplacement à faire. ${sp.erreur}`, { erreur: true, duree: 9000, action: "Paramètres", auClic: () => { S.paramSection = "messagerie"; aller("parametres"); } });
  else if (r.rappel) toast(r.rappel.texte, { duree: 12000, action: "Ouvrir l'envoi", auClic: () => window.open(r.rappel.lien, "_blank", "noopener") });
  else if (quoi === "desarchiver") toast("Lettre restaurée.");
  else if (quoi === "archives-sharepoint") toast("Fichiers déplacés dans SharePoint.");
  if (S.page === "livrables") rendre(false);
  lireTableau();
  return r;
}

/** Prestations proposées en plus de la mission (comme dans l'application de bureau) : un clic ajoute la ligne, il ne reste que le
 *  montant. Sans montant, une ligne n'est pas écrite dans la lettre. */
function propositionsPresta(m, v) {
  const P = {
    juridique: { libelle: "Juridique annuel (PV d’AGO et dépôt des comptes)", unite: "an", precision: "hors frais de greffe" },
    creationSoc: { libelle: "Création de société", unite: "forfait", precision: "hors débours (annonce légale, frais de greffe)" },
    creationEi: { libelle: "Création d’entreprise", unite: "forfait", precision: "immatriculation au guichet unique" },
    paie: { libelle: "Paie", unite: "bulletin", precision: "bulletins de salaire et DSN" },
    previsionnel: { libelle: "Business plan / prévisionnel financier", unite: "forfait", precision: "" },
    situation: { libelle: "Situation intermédiaire", unite: "forfait", precision: "" },
    tva: { libelle: "Demande de remboursement de TVA", unite: "declaration", precision: "" },
    attestation: { libelle: "Attestation", unite: "forfait", precision: "" },
  };
  if (["PRESENTATION", "ETABLISSEMENT"].includes(m)) return [P.juridique, P.creationSoc, P.paie, P.previsionnel, P.situation, P.tva, P.attestation];
  if (["BNC", "BIC"].includes(m)) return [P.creationEi, P.paie, P.previsionnel, P.situation, P.tva, P.attestation];
  if (m === "TVA") return [P.tva, v.type === "SOCIETE" ? P.juridique : P.creationEi, P.paie];
  return [];
}

/** « Bonjour Monsieur DUPONT » (ou Madame, ou Bonjour) pour le premier interlocuteur. */
function bonjour(c) {
  if (!c || !c.nom) return "Bonjour";
  return `Bonjour ${c.civilite === "MME" ? "Madame " : c.civilite === "M" ? "Monsieur " : ""}${c.civilite ? c.nom.toUpperCase() : [c.prenom, c.nom].filter(Boolean).join(" ")}`;
}

/** Envoie une lettre (Lettres de mission, ou onglet Ancien cabinet) : le PDF est créé s'il manque, puis le mail s'ouvre, déjà rédigé, la lettre
 *  en pièce jointe. Prospect : dans ses Échanges. Client du cabinet : dans une fenêtre. Reprise : pas de lettre de mission avant la
 *  lettre confraternelle. */
async function envoyerLettre(e, bouton = null) {
  const confr = e.modele === "CONFRATERNELLE";
  const p = e.dossier.source === "prospect" ? S.etat.prospects.find((x) => x.id === e.dossier.ref) : null;
  const blocage = !confr && blocageReprise(p);
  if (blocage) return toast(blocage, { erreur: true, duree: 9000, action: "Ancien cabinet", auClic: () => { aller("pipeline"); ouvrirFiche(p.id, "ancien"); } });
  let lettre = e;
  if (!e.pdf) {
    if (bouton) { bouton.disabled = true; bouton.textContent = "PDF en cours…"; }
    try { const r = await fairePdf(e.id); lettre = { ...e, ...r.lettre }; } catch (err) { signalerErreur(err); }
    if (bouton) { bouton.disabled = false; bouton.innerHTML = `${icone("mail")} Envoyer`; }
    if (!lettre.pdf) return toast(lettre.pdf_erreur || "Le PDF n'a pas pu être créé : réessayez.", { erreur: true, duree: 9000 });
  }
  let valeurs = {};
  try { valeurs = (await api("GET", `/api/lettres/${e.id}`)).lettre.valeurs || {}; } catch { /* sans pré-remplissage */ }
  const nom = e.dossier.nom || "";
  let o;
  if (confr) {
    const a = p?.ancien || {};
    const appel = a.civilite === "MME" ? "Chère Consœur" : a.civilite === "M" ? "Cher Confrère" : "Chère Consœur, Cher Confrère";
    o = { a: [a.email].filter(Boolean), objet: `Reprise du dossier ${nom} : lettre confraternelle`, lettres: [e.id],
      html: paragraphes(`${appel},`, `Notre cabinet a été sollicité par ${echap(nom)} pour reprendre son dossier, que vous suiviez jusqu'à présent.
        Vous trouverez ci-joint notre lettre confraternelle à ce sujet.`, "Je vous remercie par avance de votre retour et reste à votre disposition pour organiser la transmission du dossier.",
        "Bien confraternellement,") };
  } else {
    const c = p ? (p.contacts || []).find((x) => ["REPRESENTANT_LEGAL", "DECLARANT"].includes(x.role) && x.email) || (p.contacts || []).find((x) => x.email)
      : { civilite: valeurs.civilite, prenom: valeurs.prenom, nom: valeurs.nom, email: valeurs.email };
    o = { a: [c?.email].filter(Boolean), objet: `Lettre de mission : ${e.libelle}`, lettres: [e.id],
      html: paragraphes(`${echap(bonjour(c))},`, `Comme convenu, vous trouverez ci-joint notre lettre de mission (${echap(e.libelle.toLowerCase())}).`,
        "Je vous remercie de bien vouloir nous la retourner signée. Je reste à votre disposition pour toute question.", "Bien à vous,") };
  }
  if (p && confr) {  // ancien cabinet : fiche sur « Ancien cabinet », et la fenêtre de ses échanges par-dessus
    if ($(".fenetre[data-fiche]")?.dataset.fiche !== p.id) { if (S.page !== "pipeline") await aller("pipeline"); ouvrirFiche(p.id, "ancien"); }
    return echangesAncien(p, o);
  }
  if (p) {  // prospect : dans ses Échanges, comme un mail normal (historique, relance)
    S.aEcrire = { pid: p.id, o };
    if (S.page !== "pipeline") await aller("pipeline");
    return ouvrirFiche(p.id, "echanges");
  }
  const contact = { email: valeurs.email || "", prenom: valeurs.prenom || "", nom: valeurs.nom || "" };
  const f = fenetre({ titre: "Envoyer la lettre de mission", sous: echap(nom), classe: "large", corps: '<div class="mx mx-seul"><section class="mx-lecture"></section></div>' });
  composer($(".mx-seul", f).parentElement, { id: e.dossier.ref, denomination: nom, contacts: contact.email ? [contact] : [] }, null,
    { ...o, url: "/api/outlook/envoyer", apres: () => f.fermer(), annuler: () => f.fermer() });
  if (!contact.email) toast("Pas d'e-mail connu pour ce client : ajoutez-le dans la lettre (Modifier) ou dans Pennylane.", { erreur: true, duree: 7000 });
}

/** Assistant « lettre de mission » : Dossier › Lettre › Destinataire › Mission › Honoraires › Récapitulatif.
 *  Tout ce qui est connu est repris (fiche prospect, Pennylane, répertoire officiel) ; les calculs se font seuls
 *  (minimum annuel, premier exercice, périodicité TVA) ; chaque étape reste modifiable jusqu'à la fin. */
function assistantLettre(depart = null, lettreId = null) {
  const ETAPES = ["Dossier", "Lettre", "Destinataire", "Mission", "Honoraires", "Récapitulatif"];
  const M = S.modelesLettres;
  let v = depart ? { ...depart } : {}, etape = depart ? 5 : 0, vues = depart ? 5 : 0, dossiers = null, genere = null;
  const f = fenetre({ titre: lettreId ? "Modifier la lettre de mission" : "Nouvelle lettre de mission", classe: "large", corps: "",
    pied: `<button class="btn fantome gauche" data-a="prec">Précédent</button><button class="btn principal" data-a="suiv">Suivant</button>` });
  const corps = $(".f-corps", f), prec = $('[data-a="prec"]', f), suiv = $('[data-a="suiv"]', f);
  const perso = () => v.modele && M[v.modele].public === "PERSO";
  const societe = () => v.type === "SOCIETE";
  const aujourdhui = S.etat.aujourdhui, an = +aujourdhui.slice(0, 4);

  const lire = () => {
    for (const x of $$("[name]", corps)) v[x.name] = x.type === "checkbox" ? x.checked : x.value;
    const multi = $$("[data-multi]", corps);
    if (multi.length) v.revenus = multi.filter((x) => x.checked).map((x) => x.value);
    if ($(".prestations", corps)) v.prestations = $$(".presta-ligne", corps).map((l) => ({ libelle: $('[data-c="libelle"]', l).value,
      precision: $('[data-c="precision"]', l).value, montant: $('[data-c="montant"]', l).value, unite: $('[data-c="unite"]', l).value,
      remise: $('[data-c="remise"]', l).value.trim() })).filter((l) => l.libelle.trim() || l.montant.trim());
    if ($(".ifi", corps)) v.ifi = $$(".ifi-ligne", corps).map((l) => ({ annee: l.dataset.k, retenue: $("input[type=checkbox]", l).checked,
      an: $('[data-c="an"]', l)?.value || "", montant: $('[data-c="montant"]', l).value }));
  };

  async function afficher(sens = 0) {
    if (sens && MOUVEMENT) await corps.animate([{ opacity: 1 }, { opacity: 0, transform: `translateX(${-sens * 8}px)` }], { duration: 120, fill: "forwards" }).finished;
    corps.innerHTML = `<div class="etapes">${ETAPES.map((e, i) => `<button class="etape-btn ${i === etape ? "courante" : i <= vues ? "faite" : ""}" data-i="${i}" ${i <= vues ? "" : "disabled"}>${i + 1} ${e}</button>`).join("<span>›</span>")}</div>`;
    $$(".etape-btn", corps).forEach((b) => b.onclick = () => { lire(); const i = +b.dataset.i; const s2 = Math.sign(i - etape); etape = i; afficher(s2); });
    await [pDossier, pLettre, pDestinataire, pMission, pHonoraires, pRecap][etape]();
    prec.style.visibility = etape ? "visible" : "hidden";
    suiv.textContent = etape === 5 ? (lettreId ? "Enregistrer la lettre" : "Générer la lettre") : "Suivant";
    suiv.classList.toggle("cache", (etape === 0 && !v.ref && !v.libre) || (etape === 1 && !v.modele));
    if (sens && MOUVEMENT) corps.animate([{ opacity: 0, transform: `translateX(${sens * 10}px)` }, { opacity: 1, transform: "none" }], { duration: 240, easing: "cubic-bezier(.33,1,.68,1)", fill: "forwards" });
  }
  const titre = (t, s = "") => corps.append(el(`<div><h3 style="margin:4px 0 2px;font-size:18px">${t}</h3>${s ? `<div style="color:var(--muted)">${s}</div>` : ""}</div>`));
  const bloc = (html) => { const b = el(`<div style="display:flex;flex-direction:column;gap:12px">${html}</div>`); corps.append(b); return b; };
  const vu = (cle) => (v[cle] ?? "");

  async function pDossier() {
    titre("Pour quel dossier ?", "Le CRM reprend ce qu'il sait déjà : fiche du prospect, dossier Pennylane, répertoire des entreprises.");
    if (!dossiers) dossiers = (await api("GET", "/api/lettres/dossiers")).dossiers;
    const b = bloc(`<label class="recherche">${icone("recherche")}<input class="saisie" id="chercheDossier" placeholder="Rechercher un prospect ou un client…" style="width:100%"></label>
      <div class="choix-dossiers"></div>
      <div style="color:var(--muted)">Pas dans la liste ? <button class="btn lien" data-a="libre">Saisir un nouveau dossier</button></div>`);
    const remplirListe = () => {
      const q = $("#chercheDossier", b).value.trim().toLowerCase();
      const ls = dossiers.filter((x) => !q || x.nom.toLowerCase().includes(q)).slice(0, 40);
      $(".choix-dossiers", b).innerHTML = ls.map((x) => `<button class="dossier-ligne ${x.ref === v.ref ? "choisi" : ""}" data-i="${dossiers.indexOf(x)}">
          ${avatar(x.nom)}<span><b>${echap(x.nom)}</b><small>${echap(TYPES_DOSSIER[x.type] || "")} · ${echap(x.sous)}</small></span></button>`).join("")
        || '<div style="color:var(--muted);padding:12px">Aucun dossier.</div>';
      $$(".dossier-ligne", b).forEach((x) => x.onclick = async () => {
        const dos = dossiers[x.dataset.i];
        if (v.ref === dos.ref) { etape = 1; vues = Math.max(vues, 1); return afficher(1); }  // même dossier : on garde la saisie
        x.classList.add("choisi");
        const r = await api("GET", `/api/lettres/prefill?source=${dos.source}&ref=${encodeURIComponent(dos.ref)}`);
        v = { ...r.valeurs, modele: (r.valeurs.modeles_suggeres || [])[0] || "" };
        etape = 1; vues = 1; afficher(1);
      });
    };
    $("#chercheDossier", b).oninput = remplirListe; remplirListe();
    setTimeout(() => $("#chercheDossier", b)?.focus(), 60);
    $('[data-a="libre"]', b).onclick = async () => {
      const r = await api("GET", "/api/lettres/prefill?source=libre&type=SOCIETE");
      v = { ...r.valeurs, libre: true, modele: "" }; etape = 1; vues = 1; afficher(1);
    };
  }

  function pLettre() {
    titre("Quelle lettre de mission ?", v.modeles_suggeres?.length ? "Proposée d'après les missions envisagées sur la fiche. Vous pouvez en choisir une autre." : "Les lettres possibles pour ce type de dossier.");
    const b = bloc(`<div class="segments" id="typeDos" style="align-self:flex-start"><span class="pilule"></span>
        ${Object.entries(TYPES_DOSSIER).map(([k, l]) => `<button data-v="${k}">${l}</button>`).join("")}</div>
      <div class="cartes-choix lettres-choix"></div>
      <label class="case partenaire ${perso() ? "" : "cache"}"><input type="checkbox" name="partenaire" ${v.partenaire ? "checked" : ""}>Version avec partenaire (crédit d'impôt services à la personne)</label>`);
    const dessiner = () => {
      const ms = Object.entries(M).filter(([, m]) => m.types.includes(v.type));
      $(".lettres-choix", b).innerHTML = ms.map(([c, m]) => `<button class="choix ${v.modele === c ? "choisi" : ""}" data-m="${c}"><b>${echap(m.libelle)}</b>
          <span>${m.public === "PERSO" ? "Particulier" : "Professionnel"}${(v.modeles_suggeres || []).includes(c) ? " · proposée d'après la fiche" : ""}</span></button>`).join("");
      $$("[data-m]", b).forEach((x) => x.onclick = () => {
        v.modele = x.dataset.m; $$("[data-m]", b).forEach((y) => y.classList.toggle("choisi", y === x));
        $(".partenaire", b).classList.toggle("cache", !perso()); suiv.classList.remove("cache");
      });
    };
    segments($("#typeDos", b), v.type, (t) => {
      v.type = t;
      if (v.modele && !M[v.modele].types.includes(t)) { v.modele = ""; suiv.classList.add("cache"); }
      dessiner(); $(".partenaire", b).classList.toggle("cache", !perso());
    });
    dessiner();
  }

  function pDestinataire() {
    titre("À qui est adressée la lettre ?", v.repertoire ? "Adresse du siège reprise du répertoire officiel des entreprises." : "Repris de la fiche ; complétez ce qui manque.");
    // Plusieurs interlocuteurs sur la fiche : on choisit lequel reçoit et signe la lettre (le représentant légal est proposé)
    const contacts = (v.contacts || []).filter((c) => c.id);
    const nomContact = (c) => [{ M: "M.", MME: "Mme" }[c.civilite] || "", c.prenom, c.nom].filter(Boolean).join(" ") + (c.libelle_role ? ` · ${c.libelle_role}` : "");
    const b = bloc(`${contacts.length > 1 ? champ("contact_id", "Interlocuteur (destinataire et signataire de la lettre)",
        liste("contact_id", Object.fromEntries(contacts.map((c) => [c.id, nomContact(c)])), vu("contact_id") || contacts[0].id)) : ""}
      ${societe() ? `<div class="grille2">${champ("forme", "Forme juridique", saisie("forme", vu("forme"), 'placeholder="SAS, SARL…"'))}${champ("denomination", "Dénomination", saisie("denomination", vu("denomination")))}</div>` : ""}
      <div class="grille3">${champ("civilite", "Civilité", liste("civilite", { "": "–", M: "Monsieur", MME: "Madame" }, vu("civilite")))}
        ${champ("prenom", "Prénom", saisie("prenom", vu("prenom")))}${champ("nom", societe() ? "Nom du dirigeant" : "Nom", saisie("nom", vu("nom")))}</div>
      ${societe() ? champ("qualite", "Qualité du signataire", saisie("qualite", vu("qualite"), 'placeholder="Président, Gérant… (déduite de la forme juridique si vide)"')) : ""}
      ${champ("adresse", "Adresse", saisie("adresse", vu("adresse")))}
      <div class="grille2">${champ("cp", "Code postal", saisie("cp", vu("cp"), 'maxlength="5" inputmode="numeric"'))}${champ("ville", "Ville", saisie("ville", vu("ville")))}</div>`);
    $('[name="contact_id"]', b)?.addEventListener("change", (e) => {
      const c = contacts.find((x) => x.id === e.target.value);
      if (!c) return;
      lire();
      Object.assign(v, { contact_id: c.id, civilite: c.civilite || "", prenom: c.prenom || "", nom: c.nom || "", email: c.email || "" });
      if (societe() && c.fonction) v.qualite = c.fonction;
      afficher(0);
    });
  }

  function pMission() {
    const m = v.modele;
    titre("La mission", `${echap(M[m].libelle)} : seulement ce que la lettre demande.`);
    const parts = [];
    if (["PRESENTATION", "ETABLISSEMENT", "TVA", "BIC"].includes(m)) parts.push(champ("activite", "Activité exercée", saisie("activite", vu("activite"), 'placeholder="ex. conseil en gestion"')));
    if (m === "PRESENTATION") parts.push(champ("salaries", "Nombre de salariés", saisie("salaries", vu("salaries") || "0", 'inputmode="numeric"')));
    if (m === "ETABLISSEMENT") parts.push(champ("exercice", "Exercice concerné", liste("exercice", { CREATION: "Ouvert depuis la création de la société", OUVERT: "Ouvert le…" }, vu("exercice") || "CREATION"))
      + `<div class="si-ouvert ${v.exercice === "OUVERT" ? "" : "cache"}">${champ("exercice_ouvert", "Ouvert le", saisie("exercice_ouvert", vu("exercice_ouvert"), 'type="date"'))}</div>`);
    if (m === "TVA") parts.push(`<div class="grille2">${champ("regime_tva", "Régime de TVA", liste("regime_tva", { "": "Choisir…", CA3: "Réel normal (CA3)", CA12: "Réel simplifié (CA12, annuelle)" }, vu("regime_tva")))}
        <div class="si-ca3 ${v.regime_tva === "CA3" ? "" : "cache"}">${champ("periodicite", "Déclarations", liste("periodicite", { mensuelle: "Mensuelles", trimestrielle: "Trimestrielles" }, vu("periodicite") || "mensuelle"))}</div></div>`
      + champ("date_debut", "Déclarations déposées à compter du", saisie("date_debut", vu("date_debut"), 'type="date"')));
    if (m === "BNC") parts.push(champ("profession", "Profession libérale", saisie("profession", vu("profession"), 'placeholder="ex. kinésithérapeute"')));
    if (m === "BIC") parts.push(champ("regime_bic", "Régime", liste("regime_bic", { SIMPLIFIE: "Réel simplifié", NORMAL: "Réel normal" }, vu("regime_bic") || "SIMPLIFIE")));
    if (m === "IR") parts.push(champ("composition", "Le foyer fiscal se compose de", saisie("composition", vu("composition") || (v.nb_personnes ? `${v.nb_personnes} personne${v.nb_personnes > 1 ? "s" : ""}` : ""), 'placeholder="ex. un couple marié avec deux enfants"'))
      + `<div class="champ"><label>Revenus du foyer</label><div class="cases-ligne">${["salaires", "pensions", "revenus fonciers", "revenus de capitaux mobiliers", "plus-values", "revenus d'activité indépendante"]
        .map((r) => `<label class="case"><input type="checkbox" data-multi="1" value="${r}" ${(v.revenus || []).includes(r) ? "checked" : ""}>${r}</label>`).join("")}</div></div>`);
    if (["IR", "FONCIER", "LMNP"].includes(m)) parts.push(champ("annee", m === "LMNP" ? "Première liasse fiscale (année)" : "Année fiscale", saisie("annee", vu("annee") || String(an - 1), 'inputmode="numeric" maxlength="4"')));
    if (v.partenaire && M[m].partenaire) parts.push(`<div class="groupe"><div class="groupe-titre">PARTENAIRE SERVICES À LA PERSONNE · ATTESTATION DE PASSAGE À DOMICILE</div><div class="grille2">
        ${champ("adresse_passage", "Adresse du domicile", saisie("adresse_passage", vu("adresse_passage") || [v.adresse, [v.cp, v.ville].filter(Boolean).join(" ")].filter(Boolean).join(", ")))}
        ${champ("date_passage", "Date du passage", saisie("date_passage", vu("date_passage"), 'type="date"'), true)}</div></div>`);
    if (!parts.length) parts.push('<div style="color:var(--muted)">Rien de plus à préciser pour cette lettre : passez aux honoraires.</div>');
    const b = bloc(parts.join(""));
    $('[name="exercice"]', b)?.addEventListener("change", (e) => $(".si-ouvert", b).classList.toggle("cache", e.target.value !== "OUVERT"));
    $('[name="regime_tva"]', b)?.addEventListener("change", (e) => $(".si-ca3", b).classList.toggle("cache", e.target.value !== "CA3"));
  }

  function pHonoraires() {
    const m = v.modele, taxe = ["LMNP", "IR", "FONCIER", "IFI"].includes(m) ? "TTC" : "HT";
    titre("Honoraires", `Montants en euros ${taxe}. Les totaux se calculent seuls ; vous pouvez les corriger.`);
    const mt = (cle, lib, aide = "") => champ(cle, `${lib} (€ ${taxe})`, saisie(cle, vu(cle), 'inputmode="decimal"') + (aide ? `<small class="aide">${aide}</small>` : ""));
    // Forfait tenue et fiscal : par mois, par trimestre ou par an (la lettre suit : « Forfait mensuel / trimestriel / annuel »)
    const forfaitTenue = () => champ("forfait_mensuel", `Forfait tenue et fiscal (€ ${taxe})`, `<div class="montant-unite">${saisie("forfait_mensuel", vu("forfait_mensuel"), 'inputmode="decimal"')}
      ${liste("unite_tenue", { mois: "par mois", trimestre: "par trimestre", an: "par an" }, vu("unite_tenue") || "mois")}</div>`);
    const parts = [];
    if (["PRESENTATION", "BNC", "BIC"].includes(m)) {
      const minActif = minimumActif(v);
      parts.push(`<div class="grille2">${forfaitTenue()}${mt("forfait_comptes", "Établissement des comptes annuels")}</div>`,
        `<label class="case"><input type="checkbox" name="minimum_actif" ${minActif ? "checked" : ""}>Minimum annuel en cas d'exercice court ou de reprise</label>
         <div class="si-minimum ${minActif ? "" : "cache"}">${mt("minimum", "Minimum annuel", "Calculé : la moitié d'une année complète (forfait sur un an + comptes annuels). Case décochée : le paragraphe n'est pas dans la lettre.")}</div>`,
        `<label class="case"><input type="checkbox" name="premier_exercice" ${v.premier_exercice ? "checked" : ""}>Premier exercice de reprise, court ou long : honoraires particuliers</label>
         <div class="grille2 si-premier ${v.premier_exercice ? "" : "cache"}">${champ("premier_mois", "Durée (mois)", saisie("premier_mois", vu("premier_mois"), 'inputmode="numeric"'))}
           ${mt("premier_montant", "Honoraires de ce premier exercice", "Suggestion : mensuel × mois + comptes annuels.")}</div>`);
    }
    if (m === "ETABLISSEMENT") parts.push(`<div class="grille3b">${forfaitTenue()}${mt("forfait_etablissement", "Établissement des comptes")}${mt("forfait_depot", "Dépôt des comptes")}</div>`);
    if (m === "TVA") parts.push(mt("forfait_tva", `Par déclaration ${v.regime_tva === "CA12" ? "annuelle" : v.periodicite || "mensuelle"}`));
    if (m === "LMNP") parts.push(`<label class="case"><input type="checkbox" name="creation_lmnp" ${v.creation_lmnp ? "checked" : ""}>Création du statut LMNP (guichet unique)</label>
        <div class="si-creation ${v.creation_lmnp ? "" : "cache"}">${mt("forfait_creation_lmnp", "Création du statut")}</div>
        <div class="grille2">${mt("forfait_liasse", `Liasse fiscale ${v.annee || an - 1}`)}${mt("forfait_suivants", `Liasse ${(+v.annee || an - 1) + 1} et suivantes`)}</div>`);
    if (m === "IR") parts.push(mt("forfait_ir", "Forfait déclaration de revenus"));
    if (m === "FONCIER") parts.push(mt("forfait_bien", "Forfait par bien immobilier déclaré", v.nb_biens ? `${v.nb_biens} bien(s) d'après la fiche.` : ""));
    if (m === "IFI") {
      const ls = v.ifi || [];
      const l = (k, lib, avecAn, anDef) => { const x = ls.find((y) => y.annee === k) || {}; return `<div class="ifi-ligne" data-k="${k}">
          <label class="case"><input type="checkbox" ${x.retenue ? "checked" : ""}>${lib}</label>
          ${avecAn ? `<input class="saisie" data-c="an" value="${echap(x.an || anDef)}" inputmode="numeric" maxlength="4" placeholder="année">` : "<span></span>"}
          <input class="saisie" data-c="montant" value="${echap(x.montant || "")}" placeholder="€ TTC" inputmode="decimal"></div>`; };
      parts.push(`<div class="ifi"><div style="color:var(--muted)">Cochez les déclarations à inclure : les lignes non cochées disparaissent de la lettre.</div>
        ${l("R2023", "IFI 2023 · déclaration rectificative")}${l("R2024", "IFI 2024 · déclaration rectificative")}${l("R2025", "IFI 2025 · déclaration rectificative")}
        ${l("COURANTE", "Déclaration IFI de l'année", true, String(an))}${l("OPTION", "Option : autre déclaration rectificative", true, "")}</div>`);
    }
    // Lettre sans forfait tenue et fiscal : la ligne principale du gain potentiel reste une prestation (rien du gain n'est perdu)
    if (v.ligne_forfait && !["PRESENTATION", "BNC", "BIC", "ETABLISSEMENT"].includes(m)
        && !(v.prestations || []).some((l) => (l.libelle || "").trim().toLowerCase() === v.ligne_forfait.libelle.trim().toLowerCase())) {
      v.prestations = [v.ligne_forfait, ...(v.prestations || [])];
    }
    parts.push(`<div class="groupe prestations"><div class="groupe-titre">PRESTATIONS COMPLÉMENTAIRES <span class="facultatif">(facultatif)</span></div>
        <div class="presta-tete"><span>Prestation</span><span>Précision</span><span>Montant (€ ${taxe})</span><span>Unité</span><span>Remise %</span><span></span></div>
        <div class="presta-lignes"></div>
        ${propositionsPresta(m, v).length ? `<div class="presta-proposees"><span>Proposer aussi :</span>${propositionsPresta(m, v).map((x, i) =>
          `<button class="btn petit" data-prop="${i}" title="${echap(x.precision || "")}">＋ ${echap(x.libelle)} <small>${echap(UNITES_PRESTA[x.unite] || "")}</small></button>`).join("")}</div>` : ""}
        <div><button class="btn petit" data-a="ajout-presta">${icone("plus")} Ajouter une autre prestation</button></div></div>
      <div class="total-honoraires"></div>`);
    const b = bloc(parts.join(""));
    const n = (k) => parseFloat(String($(`[name="${k}"]`, b)?.value || "").replace(",", ".").replace(/\s/g, "")) || 0;
    const nb = (x) => parseFloat(String(x || "").replace(",", ".").replace(/\s/g, "")) || 0;
    const FACTEUR = { mois: 12, trimestre: 4, an: 1 };
    const total = () => {
      let rec = n("forfait_mensuel") * (FACTEUR[$('[name="unite_tenue"]', b)?.value || "mois"] || 0), pon = 0;
      for (const l of $$(".presta-ligne", b)) {
        const u = $('[data-c="unite"]', l).value, x = montantRemise({ montant: $('[data-c="montant"]', l).value, remise: $('[data-c="remise"]', l).value });
        if (FACTEUR[u]) rec += x * FACTEUR[u]; else if (u === "forfait" || u === "declaration") pon += x;
      }
      $(".total-honoraires", b).innerHTML = rec || pon ? `<b>${rec ? `${euros(rec)} ${taxe} par an` : ""}${rec && pon ? " · " : ""}${pon ? `${euros(pon)} ${taxe} ponctuel` : ""}</b>
        <span>Forfait et prestations ramenés sur un an, remises déduites ; unités « par bien / par bulletin » non comptées.</span>` : "";
    };
    const lignePresta = (l = {}) => {
      const x = el(`<div class="presta-ligne">
        <input class="saisie" data-c="libelle" value="${echap(l.libelle || "")}" placeholder="ex. Bulletins de paie">
        <input class="saisie" data-c="precision" value="${echap(l.precision || "")}" placeholder="ex. à partir de 2027">
        <input class="saisie" data-c="montant" value="${echap(l.montant || "")}" inputmode="decimal" placeholder="0">
        <select class="saisie" data-c="unite">${Object.entries(UNITES_PRESTA).map(([k, t]) => `<option value="${k}" ${k === (l.unite || "mois") ? "selected" : ""}>${t}</option>`).join("")}</select>
        <input class="saisie" data-c="remise" value="${echap(remiseDe(l))}" inputmode="numeric" maxlength="3" placeholder="0" title="Remise sur cette prestation, en % (100 = offert) : le montant et la remise sont écrits dans la lettre">
        <button class="btn fantome petit" title="Retirer cette prestation">${icone("fermer")}</button></div>`);
      $("button", x).onclick = () => {
        x.animate([{ opacity: 1 }, { opacity: 0, transform: "translateX(8px)" }], { duration: 160 }).onfinish = () => { x.remove(); recalculer(); majPropositions(); };
      };
      $('[data-c="libelle"]', x).addEventListener("input", majPropositions);
      $(".presta-lignes", b).append(x);
      return x;
    };
    /** Propositions déjà dans le tableau : leur bouton disparaît (il revient si la ligne est retirée). */
    const majPropositions = () => {
      const pris = new Set($$('.presta-ligne [data-c="libelle"]', b).map((i) => i.value.trim().toLowerCase()));
      $$("[data-prop]", b).forEach((bt) => bt.classList.toggle("cache", pris.has(propositionsPresta(m, v)[+bt.dataset.prop].libelle.toLowerCase())));
      const zone = $(".presta-proposees", b);
      if (zone) zone.classList.toggle("cache", $$("[data-prop]:not(.cache)", b).length === 0);
    };
    $$("[data-prop]", b).forEach((bt) => bt.onclick = () => {
      const x = lignePresta(propositionsPresta(m, v)[+bt.dataset.prop]);
      x.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: "cubic-bezier(.33,1,.68,1)" });
      $('[data-c="montant"]', x).focus();
      majPropositions();
    });
    (v.prestations || []).forEach((l) => lignePresta(l));
    majPropositions();
    $('[data-a="ajout-presta"]', b).onclick = () => {
      const x = lignePresta();
      x.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: "cubic-bezier(.33,1,.68,1)" });
      $("input", x).focus();
    };
    const auto = (cle, valeur) => { const x = $(`[name="${cle}"]`, b); if (x && (!x.value || x.dataset.auto)) { x.value = valeur ? String(Math.round(valeur)) : ""; x.dataset.auto = "1"; } };
    function recalculer() {
      const parAn = n("forfait_mensuel") * (FACTEUR[$('[name="unite_tenue"]', b)?.value || "mois"] || 12);
      if ($('[name="minimum"]', b) && $('[name="minimum_actif"]', b)?.checked) auto("minimum", (parAn + n("forfait_comptes")) / 2);
      if ($('[name="premier_montant"]', b) && n("premier_mois")) auto("premier_montant", parAn / 12 * n("premier_mois") + n("forfait_comptes"));
      total();
    }
    b.addEventListener("change", recalculer);
    b.addEventListener("input", (e) => {
      if (e.target.name === "minimum" || e.target.name === "premier_montant") delete e.target.dataset.auto;
      if (e.target.dataset.c === "remise") bornerRemise(e.target);
      recalculer();
    });
    $('[name="premier_exercice"]', b)?.addEventListener("change", (e) => $(".si-premier", b).classList.toggle("cache", !e.target.checked));
    $('[name="minimum_actif"]', b)?.addEventListener("change", (e) => { $(".si-minimum", b).classList.toggle("cache", !e.target.checked); recalculer(); });
    $('[name="creation_lmnp"]', b)?.addEventListener("change", (e) => $(".si-creation", b).classList.toggle("cache", !e.target.checked));
    if (!v.minimum) recalculer(); else total();
  }

  function pRecap() {
    titre("Récapitulatif", "Vérifiez avant de générer : « Modifier » revient à l'étape concernée, rien n'est perdu.");
    const b = bloc(`<div class="grille2">${champ("date_lettre", "Date de la lettre", saisie("date_lettre", vu("date_lettre") || aujourdhui, 'type="date"'))}
        <div class="grille2">${champ("interlocuteur", "Interlocuteur principal", saisie("interlocuteur", vu("interlocuteur")))}${champ("fonction", "Sa fonction", saisie("fonction", vu("fonction"), 'placeholder="ex. collaborateur comptable"'))}</div></div>
      <div class="recap"></div>
      ${M[v.modele].annexe ? `<div class="groupe annexe2-resume"><div style="display:flex;align-items:center;gap:10px">
          <div style="flex:1"><div class="groupe-titre">ANNEXE 2 · TABLEAU DE RÉPARTITION DES TRAVAUX</div>
            <div class="a2-etat">${Array.isArray(v.repartition) ? `<b>Modifiée</b> · ${v.repartition.length} lignes, dont ${v.repartition.filter((l) => l[2] === "Cabinet").length} prises en charge par le cabinet`
              : "Tableau du modèle, ajusté au dossier (paie, création de société)."}</div></div>
          <button class="btn petit" data-a="annexe2">Modifier l'annexe 2</button></div></div>` : ""}`);
    const manque = (x) => (x === undefined || x === null || String(x).trim() === "" ? '<span class="manque">à compléter</span>' : echap(x));
    const civ = { M: "Monsieur", MME: "Madame" }[v.civilite];
    const sections = [
      [1, "Lettre", [[M[v.modele].libelle + (v.partenaire && M[v.modele].partenaire ? " · avec partenaire" : ""), ""]]],
      [2, "Destinataire", [...(societe() ? [["Société", [v.forme, v.denomination].filter(Boolean).join(" ")]] : []),
        ["À l'attention de", civ && (v.prenom || v.nom) ? [civ, v.prenom, (v.nom || "").toUpperCase()].filter(Boolean).join(" ") + (societe() && v.qualite ? `, ${v.qualite}` : "") : ""],
        ["Adresse", v.adresse && v.cp && v.ville ? `${v.adresse}, ${v.cp} ${v.ville}` : ""]]],
      [3, "Mission", Object.entries({ activite: "Activité", salaries: "Salariés", profession: "Profession", regime_tva: "Régime TVA", periodicite: "Périodicité",
        date_debut: "À compter du", regime_bic: "Régime BIC", composition: "Foyer", annee: "Année" })
        .filter(([k]) => missionUtilise(v.modele, k, v)).map(([k, l]) => [l, k === "date_debut" ? dateFr(v[k], true) : v[k]])],
      [4, "Honoraires", resumeHonoraires(v)],
    ];
    $(".recap", b).innerHTML = sections.map(([i, t, ls]) => `<div class="groupe"><div style="display:flex;align-items:center"><div class="groupe-titre" style="flex:1">${t.toUpperCase()}</div>
        <button class="btn lien" data-aller="${i}">Modifier</button></div><dl class="lignes">${(ls.length ? ls : [["Rien à préciser", ""]]).map(([l, x]) => x === "" && i === 1 ? `<dt></dt><dd><b>${echap(l)}</b></dd>` : `<dt>${echap(l)}</dt><dd>${manque(x)}</dd>`).join("")}</dl></div>`).join("");
    $$("[data-aller]", b).forEach((x) => x.onclick = () => { lire(); etape = +x.dataset.aller; afficher(-1); });
    $('[data-a="annexe2"]', b)?.addEventListener("click", () => { lire(); editeurAnnexe2(v, () => afficher(0)); });
  }

  function pResultat() {
    corps.innerHTML = "";
    titre("Lettre prête", echap(genere.fichier.replace(/\.docx$/, "")));
    bloc(`<div style="display:flex;gap:8px;flex-wrap:wrap">
        ${genere.pdf ? `<a class="btn principal" href="/api/lettres/${genere.id}/pdf?voir=1" target="_blank" rel="noopener">${icone("livrables")} Voir le PDF</a>
          <a class="btn" href="/api/lettres/${genere.id}/pdf">Télécharger le PDF</a>` : ""}
        <a class="btn ${genere.pdf ? "fantome" : "principal"}" href="/api/lettres/${genere.id}/fichier">Word</a>
        <button class="btn" data-a="modif">Modifier encore</button><button class="btn fantome" data-a="autre">Autre lettre pour ce dossier</button></div>
      ${genere.classement ? `<div class="pdf-pret">${icone("dossier")}<div><b>Rangée dans SharePoint (synchronisé dans OneDrive)</b><br>
          <span>Dossiers › Lettres de mission › ${echap(genere.classement.dossier)} : ${echap(genere.classement.fichiers.join(", "))}</span></div></div>` : ""}
      ${genere.pdf ? `<div class="pdf-pret">${icone("livrables")}<div><b>PDF enregistré dans le CRM</b><br><span>C'est la version à faire signer : elle reste dans Lettres de mission, avec la lettre Word.</span></div>
          <span class="en-dev" style="padding:6px 12px;margin-left:auto">Envoi à TrustSigne · en développement</span></div>`
        : genere.pdf_erreur ? `<div class="alerte"><b>${echap(genere.pdf_erreur)}</b> La lettre Word est disponible.
            <div style="margin-top:8px;display:flex;gap:8px"><button class="btn petit" data-a="repdf">Réessayer</button>
              ${genere.action?.type === "reconnecter" ? '<button class="btn petit principal" data-a="boite">Connecter ma boîte</button>' : ""}</div></div>`
        : `<div class="pdf-attente"><span class="point-attente"></span><div><b>PDF en cours</b><br>
            <span>La lettre est rangée dans SharePoint › Lettres de mission, puis Microsoft la convertit en PDF.</span></div></div>`}
      ${genere.restantes.length ? `<div class="alerte"><b>${genere.restantes.length} zone(s) laissée(s) en jaune dans le document, à compléter :</b>
        ${genere.restantes.map((r) => `<div>· ${echap(r)}…</div>`).join("")}</div>` : '<div class="en-dev" style="border-style:solid;color:var(--green)">Tout est rempli : aucune zone jaune dans la lettre.</div>'}`);
    $('[data-a="modif"]', corps).onclick = () => { genere = null; etape = 5; afficher(-1); };
    const ici = genere;
    const demanderPdf = async () => {
      let r;
      try { r = await fairePdf(ici.id); } catch (e) { r = { lettre: { ...ici, pdf_erreur: e.message } }; }
      if (genere !== ici || !f.isConnected) return;
      genere = { ...ici, pdf: r.lettre.pdf, pdf_erreur: r.lettre.pdf_erreur, classement: r.lettre.classement, action: r.action, essaye: true };
      if (genere.pdf) toast(`PDF créé et rangé dans SharePoint › ${genere.classement.dossier}.`);
      if (S.page === "livrables") rendre(false);
      pResultat();
    };
    $('[data-a="repdf"]', corps)?.addEventListener("click", () => { genere = { ...ici, pdf_erreur: "", essaye: false }; pResultat(); });
    $('[data-a="boite"]', corps)?.addEventListener("click", () => { f.fermer(); S.paramSection = "messagerie"; aller("parametres"); });
    if (!genere.pdf && !genere.pdf_erreur && !genere.essaye) demanderPdf();
    $('[data-a="autre"]', corps).onclick = () => { genere = null; lettreId = null; v = { ...v, modele: "" }; etape = 1; vues = 1; afficher(-1); };
    prec.style.visibility = "hidden"; suiv.textContent = "Fermer"; suiv.classList.remove("cache");
  }

  prec.onclick = () => { lire(); if (etape > 0) { etape -= 1; afficher(-1); } };
  suiv.onclick = async () => {
    if (genere) { f.fermer(); if (S.page === "livrables") rendre(false); return; }
    lire();
    if (etape === 1 && !v.modele) return toast("Choisissez une lettre de mission.", { erreur: true });
    if (etape < 5) { etape += 1; vues = Math.max(vues, etape); return afficher(1); }
    try {
      suiv.disabled = true; suiv.textContent = "Création de la lettre…";
      const r = await api("POST", "/api/lettres", { valeurs: v, id: lettreId });
      genere = r.lettre; lettreId = genere.id;
      toast("Lettre de mission générée.");
      if (S.page === "livrables") rendre(false);
      pResultat();
    } catch (e) { signalerErreur(e); } finally { suiv.disabled = false; }
  };
  afficher(0);
}

/** Annexe 2 « Tableau de répartition des travaux » : qui s'en charge (cabinet / client) et comment c'est facturé, ligne
 *  par ligne. Proposé d'après le dossier (paie, création), modifiable, et « Rétablir le tableau du modèle ». */
async function editeurAnnexe2(v, apres) {
  const ref = S.annexe2 || { qui: ["Cabinet", "Client", "Non défini"], tarifs: ["Forfait comptable", "à l'acte", "au temps passé", "N/A", "Non définie"], couleurs: {} };
  const modele = (await api("POST", "/api/lettres/annexe2", v)).lignes;
  let lignes = (Array.isArray(v.repartition) ? v.repartition : modele).map((l) => [...l, true]);
  const f = fenetre({ titre: "Annexe 2 · Tableau de répartition des travaux", classe: "large",
    sous: "Pour chaque mission : qui s'en charge et comment c'est facturé. Décochez une ligne pour la retirer du tableau.",
    corps: '<div class="a2"></div>',
    pied: `<button class="btn fantome gauche" data-a="modele">Rétablir le tableau du modèle</button>
      <button class="btn fantome" data-a="non">Annuler</button><button class="btn principal" data-a="ok">Enregistrer l'annexe 2</button>` });
  const zone = $(".a2", f);
  const couleur = (val) => { const c = ref.couleurs[val]; return c ? `background:#${c[0]};color:#${c[1]}` : ""; };
  const choix = (classe, liste, val) => `<select class="a2-choix ${classe}" style="${couleur(val)}">${liste.map((x) => `<option ${x === val ? "selected" : ""}>${echap(x)}</option>`).join("")}</select>`;
  const dessiner = () => {
    const types = [...new Set(lignes.map((l) => l[0]))];
    zone.innerHTML = `<div class="a2-legende"><span>Missions</span><span>Qui s'en charge ?</span><span>Tarification</span></div>` + types.map((t) => `
      <section class="a2-groupe"><h4>${echap(t)}</h4>
        ${lignes.map((l, i) => l[0] !== t ? "" : `<div class="a2-ligne ${l[4] ? "" : "retiree"}" data-i="${i}">
          <label class="case"><input type="checkbox" data-c="garder" ${l[4] ? "checked" : ""}><input class="a2-mission" data-c="mission" value="${echap(l[1])}"></label>
          ${choix("qui", ref.qui, l[2])}${choix("tarif", ref.tarifs, l[3])}</div>`).join("")}
        <button class="btn lien a2-ajout" data-type="${echap(t)}">${icone("plus")} Ajouter une ligne</button></section>`).join("");
    $$(".a2-ligne", zone).forEach((x) => {
      const i = +x.dataset.i;
      $('[data-c="garder"]', x).onchange = (e) => { lignes[i][4] = e.target.checked; x.classList.toggle("retiree", !e.target.checked); };
      $('[data-c="mission"]', x).oninput = (e) => { lignes[i][1] = e.target.value; };
      $$(".a2-choix", x).forEach((s) => s.onchange = () => { lignes[i][s.classList.contains("qui") ? 2 : 3] = s.value; s.style.cssText = couleur(s.value); });
    });
    $$(".a2-ajout", zone).forEach((b) => b.onclick = () => {
      const t = b.dataset.type, apresDernier = lignes.map((l) => l[0]).lastIndexOf(t) + 1;
      lignes.splice(apresDernier, 0, [t, "", "Cabinet", "Forfait comptable", true]);
      dessiner(); const nouv = $$(".a2-mission", zone)[apresDernier]; nouv?.focus();
    });
  };
  dessiner();
  $('[data-a="modele"]', f).onclick = () => { lignes = modele.map((l) => [...l, true]); dessiner(); toast("Tableau du modèle rétabli."); };
  $('[data-a="non"]', f).onclick = f.fermer;
  $('[data-a="ok"]', f).onclick = () => {
    const gardees = lignes.filter((l) => l[4] && l[1].trim()).map((l) => [l[0], l[1].trim(), l[2], l[3]]);
    const pareil = JSON.stringify(gardees) === JSON.stringify(modele);
    v.repartition = pareil ? null : gardees;  // identique au modèle : on garde « le tableau du modèle » (suit le dossier)
    f.fermer(); apres?.(); toast(pareil ? "Annexe 2 : tableau du modèle." : "Annexe 2 modifiée.");
  };
}

const UNITES_PRESTA = { mois: "par mois", trimestre: "par trimestre", an: "par an", forfait: "forfait", declaration: "par déclaration", bien: "par bien", bulletin: "par bulletin" };

function missionUtilise(m, k, v) {
  const ut = { PRESENTATION: ["activite", "salaries"], ETABLISSEMENT: ["activite"], TVA: ["activite", "regime_tva", "date_debut", ...(v.regime_tva === "CA3" ? ["periodicite"] : [])],
    BNC: ["profession"], BIC: ["activite", "regime_bic"], LMNP: ["annee"], IR: ["composition", "annee"], FONCIER: ["annee"], IFI: [] };
  return (ut[m] || []).includes(k);
}

/** Minimum annuel (exercice court ou reprise) : la case de l'étape Honoraires ; lettres d'avant la 1.8 : actif si un montant est saisi. */
function minimumActif(v) {
  return v.minimum_actif !== undefined && v.minimum_actif !== null ? !!v.minimum_actif : String(v.minimum ?? "").trim() !== "";
}

function resumeHonoraires(v) {
  const e = (x) => (String(x ?? "").trim() ? euros(parseFloat(String(x).replace(",", ".").replace(/\s/g, "")) || 0) : undefined);
  const m = v.modele, L = [];
  const unite = { mois: "par mois", trimestre: "par trimestre", an: "par an" }[v.unite_tenue || "mois"];
  if (["PRESENTATION", "BNC", "BIC"].includes(m)) {
    L.push(["Forfait tenue et fiscal", e(v.forfait_mensuel) && `${e(v.forfait_mensuel)} ${unite}`], ["Comptes annuels", e(v.forfait_comptes)]);
    if (minimumActif(v)) L.push(["Minimum annuel", e(v.minimum)]);
    if (v.premier_exercice) L.push(["Premier exercice", v.premier_mois ? `${v.premier_mois} mois · ${e(v.premier_montant) || "montant à compléter"}` : undefined]);
  }
  if (m === "ETABLISSEMENT") L.push(["Forfait tenue et fiscal", e(v.forfait_mensuel) && `${e(v.forfait_mensuel)} ${unite}`], ["Établissement", e(v.forfait_etablissement)], ["Dépôt", e(v.forfait_depot)]);
  if (m === "TVA") L.push(["Par déclaration", e(v.forfait_tva)]);
  if (m === "LMNP") { if (v.creation_lmnp) L.push(["Création du statut", e(v.forfait_creation_lmnp)]); L.push([`Liasse ${v.annee || ""}`, e(v.forfait_liasse)], ["Années suivantes", e(v.forfait_suivants)]); }
  if (m === "IR") L.push(["Déclaration de revenus", e(v.forfait_ir)]);
  if (m === "FONCIER") L.push(["Par bien déclaré", e(v.forfait_bien)]);
  if (m === "IFI") {
    const noms = { R2023: "IFI 2023 rectificative", R2024: "IFI 2024 rectificative", R2025: "IFI 2025 rectificative" };
    for (const l of (v.ifi || []).filter((x) => x.retenue)) L.push([noms[l.annee] || `IFI ${l.an}${l.annee === "OPTION" ? " rectificative" : ""}`, e(l.montant)]);
    if (!L.length) L.push(["Aucune déclaration cochée", undefined]);
  }
  for (const l of v.prestations || []) {
    const remise = Math.min(100, nombre(remiseDe(l)));
    L.push([l.libelle || "Prestation", e(l.montant) && [e(l.montant), UNITES_PRESTA[l.unite], l.precision && `(${l.precision})`,
      remise >= 100 ? "· offert" : remise > 0 && `· remise ${remise} % : ${euros(montantRemise(l))}`].filter(Boolean).join(" ")]);
  }
  return L;
}

// ---------- Paramètres ----------
/** Sections de la page, regroupées comme dans la navigation de gauche : [groupe, [[clé, titre, description courte]]]. */
const SECTIONS_PARAM = [
  ["Cabinet", [
    ["equipe", "Équipe et alertes", "Responsables des dossiers et délais des alertes du pipeline."],
    ["relances", "Mails de relance", "Un modèle par étape du pipeline, proposé au moment de relancer un prospect."],
    ["onboarding", "Onboarding", "Questionnaire en ligne des nouveaux clients, catalogue des pièces et mails automatiques."],
    ["archives", "Archives", "Tout ce qui a été archivé, rien n'est supprimé : « Restaurer » le remet à sa place."]]],
  ["Intégrations", [
    ["pennylane", "Pennylane", "Liste des dossiers du cabinet et lecture des fiches clients."],
    ["jse", "Signature électronique", "Suivi des lettres de mission envoyées en signature électronique."]]],
  ["Mon compte", [
    ["messagerie", "Messagerie", "Votre boîte Outlook et la signature de vos mails."],
    ["securite", "Sécurité", "Connexion Microsoft, sessions ouvertes et mot de passe."]]],
];
const CLE_PARAM_SECTION = "crm-parametres-section";

/** Paramètres › Archives : le seul endroit où l'on voit les lettres de mission, onboardings et clients archivés. Tout ce qui
 *  s'y faisait reste ici : fichiers (PDF, Word, réponses et pièces), état SharePoint et « Déplacer dans SharePoint » quand le
 *  déplacement est resté à faire ; « Restaurer » les remet exactement là où ils étaient, puis « Ouvrir » mène à leur page. */
async function sectionArchives(bloc) {
  if (!bloc.childElementCount) bloc.innerHTML = '<div class="p-carte"><p class="p-texte">Chargement…</p></div>';
  let a;
  try { a = await api("GET", "/api/archives"); } catch (e) { bloc.innerHTML = `<div class="p-carte"><p class="texte-erreur">${echap(e.message)}</p></div>`; return; }
  const quand = (le, par) => `${le ? dateFr(String(le).slice(0, 10), true) : ""}${par ? ` · ${echap(par)}` : ""}`;
  const carte = (titre, lignes, vide) => `<div class="p-carte"><div class="p-carte-tete"><div><h3>${titre}</h3></div><span class="p-etat ${lignes.length ? "ok" : "non"}">${lignes.length}</span></div>
    ${lignes.length ? `<div class="archives-liste">${lignes.join("")}</div>` : `<p class="p-texte">${vide}</p>`}</div>`;
  const infosSp = (sp) => [sp?.archives ? `SharePoint › ${echap(sp.dossier)}` : "",
    sp?.introuvables?.length ? `<span title="${echap(sp.introuvables.join(", "))}">${sp.introuvables.length} fichier${sp.introuvables.length > 1 ? "s" : ""} introuvable${sp.introuvables.length > 1 ? "s" : ""} dans SharePoint</span>` : "",
    sp?.a_faire ? `<span class="texte-erreur">SharePoint : déplacement à faire. ${echap(sp.erreur)}</span>` : ""].filter(Boolean);
  const boutonSp = (type, id, sp) => sp?.a_faire ? `<button class="btn petit" data-sp="${type}" data-id="${echap(id)}" title="${echap(sp.erreur)}">⚠ Déplacer dans SharePoint</button>` : "";
  const ligne = (type, id, nom, detail, quandTxt, infos = [], boutons = "") => `<div class="archive-ligne"><div><b>${echap(nom || "Sans nom")}</b><small>${echap(detail || "")}${quandTxt ? ` · archivé le ${quandTxt}` : ""}</small>
      ${infos.map((x) => `<small>${x}</small>`).join("")}</div>
    <div class="archive-actions">${boutons}<button class="btn petit principal" data-restaurer="${type}" data-id="${echap(id)}">Restaurer</button></div></div>`;
  bloc.innerHTML = carte("Lettres de mission", a.lettres.map((e) => ligne("lettre", e.id, e.dossier?.nom, e.libelle, quand(e.archivee?.le, e.archivee?.par), infosSp(e.archives_sp),
      `${e.pdf ? `<a class="btn petit" href="/api/lettres/${e.id}/pdf?voir=1" target="_blank" rel="noopener">PDF</a>` : ""}
       ${e.jse?.signe ? `<a class="btn petit" href="/api/lettres/${e.id}/signe.pdf?voir=1" target="_blank" rel="noopener">PDF signé</a>` : ""}
       <a class="btn petit" href="/api/lettres/${e.id}/fichier">Word</a>${boutonSp("lettre", e.id, e.archives_sp)}`)), "Aucune lettre archivée.")
    + carte("Onboarding", a.onboarding.map((c) => ligne("onboarding", c.pid, c.nom, [c.contact, LIBELLES_ONB[c.archive?.statut_avant] || ""].filter(Boolean).join(" · "),
      quand(c.archive?.le, c.archive?.par), infosSp(c.archives_sp),
      `${c.recu_le || c.brouillon_le || c.fichiers_n ? `<button class="btn petit" data-voir="${echap(c.pid)}">Réponses et pièces</button>` : ""}${boutonSp("onboarding", c.pid, c.archives_sp)}`)), "Aucun onboarding archivé.")
    + carte("Clients", a.clients.map((c) => ligne("client", c.id, c.nom, [c.contact, c.statut === "ACTIF" ? "Actif" : "Onboarding"].filter(Boolean).join(" · "), quand(c.archive_le, c.archive_par), [],
      `${c.pennylane ? `<a class="btn petit" href="${echap(c.pennylane)}" target="_blank" rel="noopener">Pennylane ↗</a>` : ""}
       ${c.dossier_url ? `<a class="btn petit" href="${echap(c.dossier_url)}" target="_blank" rel="noopener" title="Comptabilité › ${echap(c.dossier)}">Dossier ↗</a>` : ""}`)), "Aucun client archivé.");
  $$("[data-restaurer]", bloc).forEach((b) => b.onclick = async () => {
    const { restaurer: type, id } = b.dataset;
    b.disabled = true; b.textContent = "Restauration…";
    try {
      let page, r;
      if (type === "lettre") { r = await api("POST", `/api/lettres/${id}/desarchiver`, {}); page = "livrables"; }
      else if (type === "onboarding") { r = await api("POST", `/api/onboarding/${id}/desarchiver`, {}); S.onb = null; page = "onboarding"; }
      else { const c = a.clients.find((x) => String(x.id) === id); await api("POST", "/api/clients/statut", { id: c.id, statut: c.statut }); S.clients = null; page = "clients"; }
      const noms = { livrables: "Lettres de mission", onboarding: "Onboarding", clients: "Clients" };
      const sp = r?.lettre?.archives_sp || r?.client?.archives_sp;
      toast(`Restauré : de retour dans ${noms[page]}.`, { action: "Ouvrir", auClic: () => aller(page) });
      if (sp?.a_faire) toast(`SharePoint : déplacement à faire. ${sp.erreur}`, { erreur: true, duree: 9000 });
      lireTableau();
    } catch (e) { signalerErreur(e); }
    sectionArchives(bloc);
  });
  $$("[data-sp]", bloc).forEach((b) => b.onclick = async () => {
    b.disabled = true;
    if (b.dataset.sp === "lettre") await archivageLettre({ id: b.dataset.id }, "archives-sharepoint");
    else await actionOnboarding(b.dataset.id, "archives-sharepoint", {}, "Fichiers déplacés dans SharePoint.");
    sectionArchives(bloc);
  });
  $$("[data-voir]", bloc).forEach((b) => b.onclick = () => voirOnboardingArchive(b.dataset.voir));
}

/** Réponses et pièces d'un onboarding archivé, en lecture (Paramètres › Archives). */
async function voirOnboardingArchive(pid) {
  let d;
  try { d = await api("GET", `/api/onboarding/${pid}`); } catch (e) { return signalerErreur(e); }
  const c = d.client;
  fenetre({ titre: echap(c.nom), classe: "large",
    sous: echap([c.type_libelle, c.contact, c.email, c.signee_le && `lettre signée le ${dateFr(c.signee_le, true)}`].filter(Boolean).join(" · ")),
    corps: `<div class="fiche-client">${c.rangement ? `<div class="muted">SharePoint › ${echap(c.rangement.dossier)} : ${c.rangement.fichiers.map(echap).join(", ")}</div>` : ""}
      ${reponsesOnboarding(d, pid)}</div>` });
}
/** Pastille d'état : ok (vert), non (gris), alerte (orange). */
const pEtat = (etat, texte) => `<span class="p-etat ${etat}">${texte}</span>`;
/** Le détail qui n'a pas sa place à l'écran : replié derrière « En savoir plus ». */
const pPlus = (html, libelle = "En savoir plus") => `<details class="p-plus"><summary>${libelle}</summary><div>${html}</div></details>`;
/** Ligne de formulaire : libellé (et aide courte) à gauche, contrôle à droite. */
const pRang = (nom, libelle, controle, aide = "") =>
  `<div class="p-rang"><div class="p-lib"><label for="c-${nom}">${libelle}</label>${aide ? `<small>${aide}</small>` : ""}</div><div class="champ">${controle}</div></div>`;
/** Pied de carte : le bouton d'enregistrement à droite, grisé tant que rien n'a changé. */
const pPied = (attrs, libelle = "Enregistrer", principal = true) =>
  `<footer class="p-pied"><span class="p-modif">Modifications non enregistrées</span><button class="btn ${principal ? "principal" : ""}" ${attrs}>${libelle}</button></footer>`;
const valeursForm = (racine) => JSON.stringify($$("input:not([type=file]), textarea, select", racine).map((x) => (x.type === "checkbox" || x.type === "radio" ? x.checked : x.value)));
/** Suivi des modifications d'un formulaire : le bouton s'active dès qu'une valeur diffère de la dernière enregistrée. */
function suiviModifs(racine, bouton, valeurs = () => valeursForm(racine)) {
  let ref = valeurs(), force = false;
  const pied = bouton.closest(".p-pied");
  const maj = () => { const sale = force || valeurs() !== ref; bouton.disabled = !sale; pied?.classList.toggle("sale", sale); };
  racine.addEventListener("input", maj); racine.addEventListener("change", maj);
  maj();
  return { maj, marquer: () => { force = true; maj(); }, enregistre: () => { ref = valeurs(); force = false; maj(); } };
}

async function pageParametres(zone) {
  const p = S.etat.parametres, rel = S.etat.relances;
  const toutes = SECTIONS_PARAM.flatMap(([, l]) => l), cles = toutes.map(([k]) => k);
  let active = S.paramSection;
  S.paramSection = null;
  if (!cles.includes(active)) { try { active = localStorage.getItem(CLE_PARAM_SECTION); } catch { active = null; } }
  if (!cles.includes(active)) active = cles[0];
  const tete = (k) => { const [, t, d] = toutes.find(([c]) => c === k); return `<header class="p-section-tete"><h2>${t}</h2><p>${d}</p></header>`; };
  const z = el(`<div class="page-scroll"><div class="p-coque">
    <nav class="p-nav" aria-label="Sections des paramètres">${SECTIONS_PARAM.map(([g, l]) => `<div class="p-nav-groupe">${g}</div>
      ${l.map(([k, t]) => `<button type="button" data-sec="${k}">${t}</button>`).join("")}`).join("")}</nav>
    <div class="p-contenu">
    <section class="p-section" data-section="equipe">${tete("equipe")}
      <div class="p-carte" data-form="equipe">
        ${pRang("Responsables", "Responsables", zoneTexte("Responsables", p.Responsables, 'style="min-height:84px"'), "Un nom par ligne.")}
        ${pRang("DelaiSansActiviteJours", "Alerte « Sans relance prévue »", `<div class="p-unite">${saisie("DelaiSansActiviteJours", p.DelaiSansActiviteJours, 'inputmode="numeric"')}<span>jours sans activité</span></div>`)}
        ${pRang("RelanceSuivanteJours", "Relance suivante", `<div class="p-unite">${saisie("RelanceSuivanteJours", p.RelanceSuivanteJours, 'inputmode="numeric"')}<span>jours après une relance faite</span></div>`, "0 = aucune relance programmée.")}
        ${pPied('data-a="enreg" disabled')}</div></section>
    <section class="p-section" data-section="relances">${tete("relances")}
      <div class="p-carte" data-form="relances">
        <p class="p-texte">« Bonjour Monsieur NOM » et « Bien à vous » sont ajoutés automatiquement.</p>
        ${R().etapes.map(([e, l]) => `<div class="p-rang"><div class="p-lib"><label>${echap(l)}</label><button type="button" class="btn lien" data-std="${e}">Revenir au texte standard</button></div>
          <div class="champ"><input class="saisie" data-rel="${e}" data-k="0" value="${echap(rel[e][0])}" aria-label="Objet : ${echap(l)}" placeholder="Objet">
          <textarea class="saisie" data-rel="${e}" data-k="1" style="min-height:110px" aria-label="Message : ${echap(l)}">${echap(rel[e][1])}</textarea></div></div>`).join("")}
        ${pPied('data-a="enreg" disabled')}</div></section>
    <section class="p-section" data-section="onboarding">${tete("onboarding")}<div id="bloc-onboarding" class="p-pile"></div></section>
    <section class="p-section" data-section="archives">${tete("archives")}<div id="bloc-archives" class="p-pile"></div></section>
    <section class="p-section" data-section="pennylane">${tete("pennylane")}<div id="bloc-pennylane" class="p-pile"></div></section>
    <section class="p-section" data-section="jse">${tete("jse")}<div id="bloc-jse" class="p-pile"></div></section>
    <section class="p-section" data-section="messagerie">${tete("messagerie")}<div id="bloc-outlook" class="p-pile"></div></section>
    <section class="p-section" data-section="securite">${tete("securite")}<div id="bloc-securite" class="p-pile"></div>
      <div class="p-carte" data-form="mdp">
        <div class="p-carte-tete"><div><h3>Mot de passe · ${echap(S.moi.nom)}</h3>
          <p>12 caractères au moins avec majuscule, minuscule, chiffre et caractère spécial, ou 14 sans caractère spécial.</p></div></div>
        ${pRang("ancien", "Mot de passe actuel", saisie("ancien", "", 'type="password" autocomplete="current-password"'))}
        ${pRang("nouveau", "Nouveau mot de passe", saisie("nouveau", "", 'type="password" autocomplete="new-password"'), "Vos sessions sur les autres navigateurs seront fermées.")}
        ${pPied('data-a="mdp" disabled', "Changer mon mot de passe")}</div></section>
    </div></div></div>`);
  zone.append(z);
  const montrer = (k, defiler = true) => {
    $$("[data-sec]", z).forEach((b) => { b.classList.toggle("actif", b.dataset.sec === k); if (b.dataset.sec === k) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    $$(".p-section", z).forEach((s) => s.classList.toggle("visible", s.dataset.section === k));
    try { localStorage.setItem(CLE_PARAM_SECTION, k); } catch { /* navigation privée : section non retenue */ }
    if (defiler) z.scrollTop = 0;
    const avant = S.paramActive;
    S.paramActive = k;  // /parametres/<section>
    if (defiler && avant !== k && S.page === "parametres") majAdresse();
  };
  $$("[data-sec]", z).forEach((b) => b.onclick = () => montrer(b.dataset.sec));
  montrer(active, false);
  sectionOutlook($("#bloc-outlook", z));
  sectionSecurite($("#bloc-securite", z));
  sectionPennylane($("#bloc-pennylane", z));
  sectionArchives($("#bloc-archives", z));
  sectionJse($("#bloc-jse", z));
  sectionOnboarding($("#bloc-onboarding", z));
  // Équipe et relances : un seul enregistrement (les mêmes paramètres), un bouton au pied de chacune des deux sections
  const suivis = ["equipe", "relances"].map((k) => { const f = $(`[data-form="${k}"]`, z); return suiviModifs(f, $('[data-a="enreg"]', f)); });
  $$("[data-std]", z).forEach((b) => b.onclick = async () => {
    const std = await api("GET", "/api/relances-standard");
    $$(`[data-rel="${b.dataset.std}"]`, z).forEach((x) => { x.value = std[b.dataset.std][x.dataset.k]; });
    suivis[1].maj();
  });
  $$('[data-a="enreg"]', z).forEach((bouton) => bouton.onclick = async () => {
    const d = { Responsables: $('[name="Responsables"]', z).value, DelaiSansActiviteJours: $('[name="DelaiSansActiviteJours"]', z).value,
      RelanceSuivanteJours: $('[name="RelanceSuivanteJours"]', z).value, relances: {} };
    for (const [e] of R().etapes) d.relances[e] = [$(`[data-rel="${e}"][data-k="0"]`, z).value, $(`[data-rel="${e}"][data-k="1"]`, z).value];
    try { const r = await api("POST", "/api/parametres", d); S.etat.parametres = r.parametres; S.etat.relances = r.relances; erreursChamps(z, {}); suivis.forEach((s) => s.enregistre()); toast("Paramètres enregistrés."); }
    catch (e) { erreursChamps(z, e.champs); }
  });
  const fMdp = $('[data-form="mdp"]', z), bMdp = $('[data-a="mdp"]', fMdp);
  const suiviMdp = suiviModifs(fMdp, bMdp);
  bMdp.onclick = async () => {
    try {
      await api("POST", "/api/mot-de-passe", { ancien: $('[name="ancien"]', z).value, nouveau: $('[name="nouveau"]', z).value });
      $('[name="ancien"]', z).value = $('[name="nouveau"]', z).value = ""; suiviMdp.enregistre(); erreursChamps(z, {}); toast("Mot de passe changé.");
    } catch (e) { erreursChamps(z, e.champs); if (!e.champs) signalerErreur(e); }
  };
}

// ---------- Onboarding : questionnaire en ligne des nouveaux clients (page publique à part du CRM) ----------
const LIBELLES_ONB = { NON_ENVOYE: "Non envoyé", ENVOYE: "Envoyé", RELANCE: "Relancé", EXPIRE: "Lien expiré", REVOQUE: "Lien révoqué", INTERROMPU: "Interrompu",
  RECU: "Reçu", RANGE: "Rangé dans SharePoint" };
/** « Envoyé le 26/11 · relancé le 03/12 · reçu le 05/12 (pièces 3/4) · rangé le 05/12 ». */
function etatOnboarding(c) {
  const bouts = [];
  if (c.envoye_le) bouts.push(`envoyé le ${dateFr(c.envoye_le)}`);
  if (c.relances.length) bouts.push(`relancé le ${c.relances.map((r) => dateFr(r)).join(" et le ")}`);
  if (c.statut === "EXPIRE") bouts.push(`lien expiré le ${dateFr(c.expire_le)}`);
  if (c.statut === "REVOQUE") bouts.push("lien révoqué");
  if (c.statut === "INTERROMPU") bouts.push(`interrompu le ${dateFr(c.interrompu.le)}`);
  if (c.recu_le) bouts.push(`reçu le ${dateFr(c.recu_le)} (pièces ${c.pieces_recues}/${c.pieces_attendues})`);
  else if (c.brouillon_le) bouts.push(`brouillon en cours (pièces ${c.pieces_recues}/${c.pieces_attendues})`);
  if (c.range_le) bouts.push(`rangé le ${dateFr(c.range_le)}${c.pieces_crm ? ` (${c.pieces_crm} pièce${c.pieces_crm > 1 ? "s" : ""} gardée${c.pieces_crm > 1 ? "s" : ""} dans le CRM)` : ""}`);
  const t = bouts.join(" · ");
  return t ? t[0].toUpperCase() + t.slice(1) : "Questionnaire non envoyé";
}

function octets(o) { return o < 1048576 ? `${Math.max(1, Math.round(o / 1024))} Ko` : `${(o / 1048576).toFixed(1).replace(".", ",")} Mo`; }

/** Le lien du questionnaire dans le presse-papiers (tant qu'il est valable : le CRM le garde chiffré). */
async function copierLienOnboarding(lien) {
  try { await navigator.clipboard.writeText(lien); toast("Lien copié."); }
  catch { prompt("Copiez le lien du questionnaire :", lien); }
}

async function chargerOnboarding() { S.onb = await api("GET", "/api/onboarding"); }

/** Groupes de la liste (onglets et chiffres clés) : à envoyer, envoyés en attente, reçus (à ranger ou rangés). */
const ONB_GROUPES = { a_envoyer: ["NON_ENVOYE"], en_attente: ["ENVOYE", "RELANCE", "EXPIRE", "REVOQUE", "INTERROMPU"], recus: ["RECU", "RANGE"] };
/** Pastille d'une ligne : [libellé, classe, détail sous la pastille (seulement quand il sert)]. */
function statutLigneOnboarding(c) {
  const brouillon = c.brouillon_le && !c.recu_le ? "brouillon en cours" : "";
  switch (c.statut) {
    case "NON_ENVOYE": return ["À envoyer", "onb-NON_ENVOYE", ""];
    case "ENVOYE": return ["Envoyé", "onb-ENVOYE", [`le ${dateFr(c.envoye_le)}`, brouillon].filter(Boolean).join(" · ")];
    case "RELANCE": return [c.relances.length > 1 ? `Relancé ${c.relances.length} fois` : "Relancé", "onb-RELANCE", [`le ${dateFr(c.relances[c.relances.length - 1])}`, brouillon].filter(Boolean).join(" · ")];
    case "EXPIRE": return ["Lien expiré", "onb-EXPIRE", c.expire_le ? `le ${dateFr(c.expire_le)}` : ""];
    case "REVOQUE": return ["Lien révoqué", "onb-REVOQUE", ""];
    case "INTERROMPU": return ["Interrompu", "onb-INTERROMPU", c.interrompu?.le ? `le ${dateFr(c.interrompu.le)}` : ""];
    case "RECU": return ["Reçu, à ranger", "onb-RECU", `le ${dateFr(c.recu_le)}`];
    case "RANGE": return c.a_ranger ? ["Rangé en partie", "onb-RECU", `${c.pieces_crm} pièce${c.pieces_crm > 1 ? "s" : ""} encore dans le CRM`] : ["Rangé", "onb-RANGE", `le ${dateFr(c.range_le)}`];
    default: return [LIBELLES_ONB[c.statut] || c.statut, "", ""];
  }
}

/** Mini barre « 20/21 » des pièces reçues. */
function barrePiecesOnboarding(recues, attendues) {
  const pct = attendues ? Math.min(100, Math.round((recues / attendues) * 100)) : 0;
  return `<div class="onb-pieces" title="${recues} pièce${recues > 1 ? "s" : ""} reçue${recues > 1 ? "s" : ""} sur ${attendues} demandée${attendues > 1 ? "s" : ""}">
    <span class="onb-piste"><i class="${recues >= attendues && attendues ? "complet" : ""}" data-pct="${pct}"></i></span><span class="onb-n">${recues}/${attendues}</span></div>`;
}

function pageOnboarding(zone) {
  if (!S.onb) {
    zone.innerHTML = '<div class="chantier">Chargement…</div>';
    chargerOnboarding().then(() => { if (S.page === "onboarding") { rendre(false); automatiqueOnboarding(); } }).catch(signalerErreur);
    return;
  }
  if (S.onbCourant) return ficheOnboarding(zone, S.onbCourant);
  const d = S.onb, clients = d.clients;
  const de = (g) => clients.filter((c) => ONB_GROUPES[g].includes(c.statut));
  const n = { tous: clients.length, a_envoyer: de("a_envoyer").length, en_attente: de("en_attente").length, recus: de("recus").length };
  const aRanger = clients.filter((c) => c.a_ranger).length, ranges = clients.filter((c) => c.statut === "RANGE" && !c.a_ranger).length;
  const filtre = S.onbFiltre in n ? S.onbFiltre : "tous";
  const chiffre = (f, libelle, valeur, detail, alerte = false) => `<button class="tdb-chiffre" data-filtre="${f}"><span class="tdb-lib">${libelle}</span>
    <b class="${alerte ? "tdb-rouge" : ""}">${valeur}</b><small>${detail || "&nbsp;"}</small></button>`;
  const onglet = (v, libelle) => `<button data-v="${v}">${libelle} <span class="compte">${n[v]}</span></button>`;
  const z = el(`<div class="page-scroll onb-page">
    <div class="tdb-chiffres onb-chiffres">
      ${chiffre("a_envoyer", "À envoyer", n.a_envoyer, n.a_envoyer ? "questionnaire à préparer" : "")}
      ${chiffre("en_attente", "Envoyés, en attente", n.en_attente, d.a_relancer ? `${d.a_relancer} à relancer` : "")}
      ${chiffre("recus", "Reçus à ranger", aRanger, aRanger ? "dans SharePoint" : "", false)}
      ${chiffre("recus", "Rangés", ranges, "")}
    </div>
    <div class="barre onb-barre">
      <div class="segments" id="f-onb"><span class="pilule"></span>${onglet("tous", "Tous")}${onglet("a_envoyer", "À envoyer")}${onglet("en_attente", "En attente")}${onglet("recus", "Reçus")}</div>
      <span class="espace"></span>
      ${d.a_relancer ? `<button class="btn petit" data-a="relances">Relances à faire <span class="compte-btn">${d.a_relancer}</span></button>` : ""}
      <button class="btn petit fantome" data-a="parametres" title="Paramètres › Onboarding : questionnaire, catalogue des pièces, mails">${icone("parametres")}<span class="onb-cache-etroit">Paramètres</span></button>
    </div>
    <div class="onb-liste"></div></div>`);
  zone.append(z);
  $('[data-a="relances"]', z)?.addEventListener("click", fenetreRelancesOnboarding);
  $('[data-a="parametres"]', z).onclick = () => { S.paramSection = "onboarding"; aller("parametres"); };
  segments($("#f-onb", z), filtre, (v) => { S.onbFiltre = v; rendre(false); });
  $$("[data-filtre]", z).forEach((b) => b.onclick = () => { S.onbFiltre = b.dataset.filtre; rendre(false); });
  const liste = $(".onb-liste", z);
  const lignes = filtre === "tous" ? clients : de(filtre);
  if (!lignes.length) {
    liste.append(el(`<div class="onb-vide">${clients.length ? "Aucun client dans cet onglet." : "Aucun client en onboarding : un prospect dont la lettre de mission est signée arrive ici."}</div>`));
    return;
  }
  liste.append(el(`<div class="onb-tete" aria-hidden="true"><span>Client</span><span>Type</span><span>Statut</span><span>Pièces</span><span></span></div>`));
  for (const c of lignes) liste.append(ligneOnboarding(c, d));
  $$(".onb-piste i[data-pct]", liste).forEach((i) => { i.style.width = `${i.dataset.pct}%`; });
}

/** Une ligne de la liste : client, type, statut, pièces, une action principale, le reste dans « ⋯ ». */
function ligneOnboarding(c, d) {
  const [statut, classe, detail] = statutLigneOnboarding(c);
  const enAttente = ["ENVOYE", "RELANCE", "EXPIRE"].includes(c.statut);
  const action = c.a_ranger ? `<button class="btn petit principal" data-a="ranger">Ranger</button>`
    : c.statut === "NON_ENVOYE" ? `<button class="btn petit" data-a="envoyer">Envoyer</button>`
    : c.a_relancer ? `<button class="btn petit" data-a="relancer">Relancer</button>` : "";
  const l = el(`<div class="onb-ligne" data-id="${echap(c.pid)}" tabindex="0" role="button" aria-label="Ouvrir ${echap(c.nom)}">
      <div class="onb-qui"><b title="${echap(c.nom)}">${echap(c.nom)}</b><small title="${echap(c.email || "")}">${echap(c.contact || "Contact à renseigner")}${c.email ? ` · ${echap(c.email)}` : ""}</small></div>
      <div class="onb-type"><span class="etiquette">${echap(c.type_libelle)}</span></div>
      <div class="onb-statut"><span class="pastille ${classe}">${echap(statut)}</span>${detail ? `<small>${echap(detail)}</small>` : ""}
        ${c.rangement_erreur ? `<small class="texte-erreur" title="${echap(c.rangement_erreur)}">${echap(c.rangement_erreur)}</small>` : ""}</div>
      <div class="onb-col-pieces">${c.envoye_le ? barrePiecesOnboarding(c.pieces_recues, c.pieces_attendues) : '<span class="muted">–</span>'}</div>
      <div class="onb-action">${action}</div>
      <button class="btn petit fantome onb-plus" data-a="plus" title="Autres actions" aria-label="Autres actions">${icone("points")}</button></div>`);
  const ouvrir = () => ouvrirOnboarding(c.pid);
  l.onclick = (e) => { if (!e.target.closest("button, a")) ouvrir(); };
  l.onkeydown = (e) => { if ((e.key === "Enter" || e.key === " ") && e.target === l) { e.preventDefault(); ouvrir(); } };
  $('[data-a="ranger"]', l)?.addEventListener("click", () => fenetreRangementOnboarding(c.pid));
  $('[data-a="envoyer"]', l)?.addEventListener("click", () => fenetreEnvoiOnboarding(c));
  $('[data-a="relancer"]', l)?.addEventListener("click", () => actionOnboarding(c.pid, "relancer", {}, "Relance envoyée."));
  $('[data-a="plus"]', l).onclick = (e) => {
    e.stopPropagation();
    const items = [["Ouvrir le dossier", ouvrir]];
    if (c.lien) items.push(["Copier le lien", () => copierLienOnboarding(c.lien)]);
    if (enAttente && !c.a_relancer && c.relances.length < 2) items.push(["Relancer", () => actionOnboarding(c.pid, "relancer", {}, "Relance envoyée.")]);
    if (c.statut !== "NON_ENVOYE" && c.statut !== "INTERROMPU" && !c.recu_le) items.push(["Envoyer un nouveau lien", () => fenetreEnvoiOnboarding(c)]);
    if (enAttente || c.statut === "REVOQUE") items.push(["Interrompre", () => actionOnboarding(c.pid, "interrompre", {}, "Questionnaire interrompu : le lien ne marche plus.")]);
    items.push("-", ["Archiver", async () => {
      const r = await actionOnboarding(c.pid, "archiver", {}, "");
      if (r) { toastOnboardingArchive(c.pid); lireTableau(); }
    }]);
    menu(e.currentTarget, items);
  };
  return l;
}

/** Après « Archiver » : où le retrouver, et « Annuler » qui le restaure. */
function toastOnboardingArchive(pid) {
  toast("Archivé. Retrouvez-le dans Paramètres › Archives.", { duree: 8000, action: "Annuler",
    auClic: async () => { if (await actionOnboarding(pid, "desarchiver", {}, "Onboarding restauré.")) lireTableau(); } });
}

async function ouvrirOnboarding(pid) {
  const zone = $("#page");
  if (MOUVEMENT) { zone.classList.remove("entree"); zone.classList.add("sortie"); await attendre(140); }
  S.onbCourant = pid; rendre(false);
  if (MOUVEMENT) { zone.classList.remove("sortie"); void zone.offsetWidth; zone.classList.add("entree"); }
}

/** À l'ouverture de la page : les mails restés en attente partent, si une boîte du cabinet est connectée. Le rangement dans
 *  SharePoint, lui, passe toujours par la fenêtre « Ranger dans SharePoint » (un humain choisit les pièces). */
async function automatiqueOnboarding() {
  if (!S.onb?.automatique || S.onbAutoEnCours) return;
  S.onbAutoEnCours = true;
  try {
    const r = await api("POST", "/api/onboarding/automatique", {});
    if (r.mails) { toast(`${r.mails} accusé${r.mails > 1 ? "s" : ""} de réception envoyé${r.mails > 1 ? "s" : ""}.`); await chargerOnboarding(); if (S.page === "onboarding") rendre(false); }
  } catch (e) { signalerErreur(e); }
  S.onbAutoEnCours = false;
}

/** Avant SharePoint : quelles pièces y vont. Les autres restent dans le CRM (jamais supprimées), rangeables plus tard. */
async function fenetreRangementOnboarding(pid) {
  let d;
  try { d = await api("GET", `/api/onboarding/${pid}`); } catch (e) { signalerErreur(e); return; }
  const c = d.client;
  const pieces = d.sections.flatMap((s) => s.lignes.filter((l) => l.type === "fichier").flatMap((l) => l.fichiers.filter((x) => !x.range_le).map((x) => ({ ...x, libelle: l.libelle }))));
  const f = fenetre({ titre: "Ranger dans SharePoint", classe: "moyenne",
    sous: `${echap(c.nom)} · SharePoint › pièces d’onboarding. Les pièces non cochées restent dans le CRM, rangeables plus tard : rien n’est supprimé.${c.range_le ? "" : " Le PDF des réponses est déposé avec."}`,
    corps: pieces.length ? `<label class="case tout-cocher"><input type="checkbox" checked data-tout>Tout cocher</label>
        <div class="synchro-liste onb-choix">${pieces.map((x) => `<div class="synchro-ligne"><label class="case"><input type="checkbox" checked data-piece="${echap(x.id)}">
          <span><b>${echap(x.libelle)}</b> · ${echap(x.nom)} <small class="muted">${octets(x.taille)}</small></span></label>
          <a class="btn lien" href="/api/onboarding/${pid}/fichier/${x.id}?voir=1" target="_blank" rel="noopener">voir</a></div>`).join("")}</div>`
      : `<div class="muted">${c.range_le ? "Toutes les pièces reçues sont déjà dans SharePoint." : "Aucune pièce reçue : seul le PDF des réponses sera déposé."}</div>`,
    pied: `<button class="btn fantome" data-a="non">Annuler</button><button class="btn principal" data-a="oui">Ranger les pièces cochées</button>` });
  const cases = $$("[data-piece]", f), oui = $('[data-a="oui"]', f);
  const compter = () => {
    const n = cases.filter((x) => x.checked).length;
    oui.textContent = `Ranger les pièces cochées${pieces.length ? ` (${n})` : ""}`;
    oui.disabled = !n && !!c.range_le;
  };
  $("[data-tout]", f)?.addEventListener("change", (e) => { cases.forEach((x) => { x.checked = e.target.checked; }); compter(); });
  cases.forEach((x) => x.addEventListener("change", compter));
  compter();
  $('[data-a="non"]', f).onclick = f.fermer;
  oui.onclick = async () => {
    oui.disabled = true;
    const ids = cases.filter((x) => x.checked).map((x) => x.dataset.piece);
    const r = await actionOnboarding(pid, "ranger", { fichiers: ids }, `Rangé dans SharePoint : ${ids.length} pièce${ids.length > 1 ? "s" : ""}${c.range_le ? "" : " et le PDF des réponses"}.`);
    if (r) f.fermer(); else compter();
  };
}

/** Envoi, relance, interruption, archivage, rangement : la liste suit. */
async function actionOnboarding(pid, quoi, corps, message) {
  try {
    const r = await api("POST", `/api/onboarding/${pid}/${quoi}`, corps);
    const sp = r.client?.archives_sp;
    if (sp?.a_faire) toast(`SharePoint : déplacement à faire. ${sp.erreur}`, { erreur: true, duree: 9000 });
    else if (message) toast(message);
    if (r.client?.fiche?.length) toast(`Fiche client complétée : ${r.client.fiche.join(", ")}.`);
    await chargerOnboarding(); if (S.page === "onboarding") rendre(false);
    return r;
  } catch (e) {
    if (e.champs) { erreursChamps($("#couche-modales"), e.champs); return null; }
    signalerErreur(e);
    if (e.statut === 409 && quoi === "ranger") { await chargerOnboarding().catch(() => {}); if (S.page === "onboarding") rendre(false); }
    return null;
  }
}

function fenetreEnvoiOnboarding(c) {
  if (!c.template_pret) return fenetreTemplateOnboarding(c, () => fenetreEnvoiOnboarding({ ...c, template_pret: true }));  // catalogue.js : le questionnaire se prépare avant l'envoi
  const nouveau = c.statut !== "NON_ENVOYE";
  const f = fenetre({ titre: nouveau ? "Envoyer un nouveau lien" : "Envoyer le questionnaire", classe: "moyenne",
    sous: `${echap(c.nom)} · ${echap(c.contact || "contact à renseigner")}. Le mail part de votre boîte Outlook, avec un lien unique valable 30 jours.${nouveau ? " L’ancien lien ne fonctionnera plus ; les réponses et pièces déjà reçues restent." : ""}`,
    corps: champ("a", "Adresse e-mail du client", saisie("a", c.email, 'type="email" autocomplete="off"')),
    pied: `<button class="btn fantome" data-a="non">Annuler</button><button class="btn principal" data-a="oui">${nouveau ? "Envoyer le nouveau lien" : "Envoyer"}</button>` });
  $('[data-a="non"]', f).onclick = f.fermer;
  $('[data-a="oui"]', f).onclick = async () => {
    $('[data-a="oui"]', f).disabled = true;
    const r = await actionOnboarding(c.pid, "envoyer", { a: $('[name="a"]', f).value.trim() }, `Questionnaire envoyé à ${$('[name="a"]', f).value.trim()}.`);
    if (r) f.fermer(); else $('[data-a="oui"]', f).disabled = false;
  };
}

function fenetreRelancesOnboarding() {
  const liste = S.onb.clients.filter((c) => c.a_relancer);
  const f = fenetre({ titre: "Relances à faire", classe: "moyenne",
    sous: "Questionnaire envoyé depuis 7 jours au moins, rien reçu (deux relances au plus). Chaque relance part de votre boîte, avec un nouveau lien.",
    corps: `<div class="synchro-liste">${liste.map((c) => `<div class="synchro-ligne"><span><b>${echap(c.nom)}</b> · ${echap(c.email)}<br><span class="muted">${echap(etatOnboarding(c))}</span></span>
      <button class="btn petit" data-rel="${echap(c.pid)}">Relancer</button></div>`).join("")}</div>`,
    pied: `<button class="btn fantome" data-a="non">Fermer</button><button class="btn principal" data-a="tous">Tout relancer (${liste.length})</button>` });
  $('[data-a="non"]', f).onclick = f.fermer;
  $$("[data-rel]", f).forEach((b) => b.onclick = async () => { b.disabled = true; if (await actionOnboarding(b.dataset.rel, "relancer", {}, "Relance envoyée.")) b.closest(".synchro-ligne").remove(); else b.disabled = false; });
  $('[data-a="tous"]', f).onclick = async () => {
    $('[data-a="tous"]', f).disabled = true;
    for (const c of liste) await actionOnboarding(c.pid, "relancer", {}, null);
    toast(`${liste.length} relance${liste.length > 1 ? "s" : ""} envoyée${liste.length > 1 ? "s" : ""}.`); f.fermer();
  };
}

/** Réponses et pièces reçues d'un questionnaire, section par section (fiche Onboarding, Paramètres › Archives). */
/** N° de sécurité sociale masqué à l'écran (« 1 85 •• •• ••• ••• 47 ») ; « Afficher » le montre, pour cette fois seulement. */
function nirMasque(v) {
  const n = String(v).replace(/\s+/g, "");
  const masque = n.length === 15 ? `${n[0]} ${n.slice(1, 3)} •• •• ••• ••• ${n.slice(13)}` : "•••••••••••••••";
  return `<span class="nir-masque" data-nir="${echap(n.length === 15 ? `${n[0]} ${n.slice(1, 3)} ${n.slice(3, 5)} ${n.slice(5, 7)} ${n.slice(7, 10)} ${n.slice(10, 13)} ${n.slice(13)}` : n)}">${masque}</span>
    <button type="button" class="btn lien" data-nir-voir>Afficher</button>`;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-nir-voir]");
  if (!b) return;
  const s = b.previousElementSibling;
  if (s?.dataset.nir) { s.textContent = s.dataset.nir; b.remove(); }
});

function reponsesOnboarding(d, pid) {
  const c = d.client, envoye = c.statut !== "NON_ENVOYE";
  return c.recu_le || c.brouillon_le ? d.sections.map((s) => `<div class="groupe"><div class="groupe-titre">${echap(s.titre.toUpperCase())}</div><dl class="lignes">
        ${s.lignes.map((l) => `<dt>${echap(l.libelle)}</dt><dd>${l.type === "fichier"
          ? (l.fichiers.length ? `<div class="onb-fichiers">${l.fichiers.map((x) => `<span class="onb-fichier"><a href="/api/onboarding/${pid}/fichier/${x.id}?voir=1" target="_blank" rel="noopener" title="Voir">${echap(x.nom)}</a>
              <small>${octets(x.taille)}</small><a class="btn lien" href="/api/onboarding/${pid}/fichier/${x.id}" title="Télécharger">${icone("telecharger")}</a>
              ${x.range_le ? `<small title="${echap(x.sharepoint)}">· dans SharePoint</small>` : c.range_le ? '<small class="onb-crm">· gardée dans le CRM, pas dans SharePoint</small>' : ""}</span>`).join("")}</div>`
            : `<span class="${l.obligatoire ? "texte-erreur" : "muted"}">${l.obligatoire ? "Manquant" : "Non fourni"}</span>`)
          : (l.valeur ? (l.type === "date" ? dateFr(l.valeur, true) : l.type === "nir" ? nirMasque(l.valeur) : echap(l.valeur)) : '<span class="muted">–</span>')}</dd>`).join("")}</dl></div>`).join("")
        : `<div class="groupe"><div class="muted">${envoye ? "Rien reçu pour l’instant : le client n’a pas encore commencé." : "Envoyez le questionnaire : les réponses et les pièces du client apparaîtront ici."}</div></div>`;
}

async function ficheOnboarding(zone, pid) {
  zone.innerHTML = '<div class="chantier">Chargement…</div>';
  let d;
  try { d = await api("GET", `/api/onboarding/${pid}`); } catch (e) { S.onbCourant = null; NAV.remplacer = true; signalerErreur(e); return rendre(false); }
  if (S.page !== "onboarding" || S.onbCourant !== pid) return;
  const c = d.client;
  if (c.archive) {  // archivé (ouvert depuis la fiche client) : il se consulte dans Paramètres › Archives
    S.onbCourant = null; S.paramSection = "archives"; NAV.remplacer = true;
    return aller("parametres");
  }
  const envoye = c.statut !== "NON_ENVOYE", enAttente = ["ENVOYE", "RELANCE", "EXPIRE"].includes(c.statut);
  const f = el(`<div class="fiche-client">
      <div><button class="btn lien" data-a="retour">${icone("retour")} Onboarding</button></div>
      <div style="display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap"><div style="flex:1;min-width:240px"><h2 style="margin:0;font-size:24px">${echap(c.nom)}</h2>
        <div style="color:var(--muted)">${echap([c.type_libelle, c.contact, c.email, c.signee_le && `lettre signée le ${dateFr(c.signee_le, true)}`].filter(Boolean).join(" · "))}</div></div>
        <span class="pastille onb-${c.statut}" style="height:28px;font-size:12.5px">${LIBELLES_ONB[c.statut]}</span></div>
      <div class="groupe"><div class="groupe-titre">QUESTIONNAIRE EN LIGNE</div>
        <div>${echap(etatOnboarding(c))}${c.envoye_par ? ` <span class="muted">· envoyé par ${echap(c.envoye_par)}</span>` : ""}${c.expire_le && enAttente ? ` <span class="muted">· lien valable jusqu’au ${dateFr(c.expire_le, true)}</span>` : ""}</div>
        ${c.rangement_erreur ? `<div class="alerte">${echap(c.rangement_erreur)}</div>` : ""}
        ${c.rangement ? `<div class="muted">SharePoint › ${echap(c.rangement.dossier)} : ${c.rangement.fichiers.map(echap).join(", ")}</div>` : ""}
        ${c.archives_sp?.a_faire ? `<div class="alerte">SharePoint : déplacement à faire. ${echap(c.archives_sp.erreur)}</div>` : ""}
        ${c.mails_en_attente ? '<div class="alerte">Accusé de réception et notification pas encore partis (boîte de l’expéditeur injoignable) : ils partiront à la prochaine ouverture de cette page avec une boîte connectée.</div>' : ""}
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${c.statut === "INTERROMPU" ? '<button class="btn principal" data-a="reprendre" title="Nouveau lien, le client repart de son brouillon">Reprendre</button>'
            : `<button class="btn ${envoye ? "" : "principal"}" data-a="envoyer">${envoye ? "Envoyer un nouveau lien" : "Envoyer le questionnaire"}</button>`}
          ${c.lien ? '<button class="btn" data-a="copier" title="Copier le lien du questionnaire">Copier le lien</button>' : ""}
          ${enAttente ? '<button class="btn" data-a="relancer">Relancer</button>' : ""}
          ${enAttente || c.statut === "REVOQUE" ? '<button class="btn fantome" data-a="interrompre" title="Le lien ne marche plus ; réponses et pièces restent">Interrompre</button>' : ""}
          ${c.a_ranger ? `<button class="btn ${c.statut === "RECU" ? "principal" : ""}" data-a="ranger">Ranger dans SharePoint</button>` : ""}
          ${c.archives_sp?.a_faire ? '<button class="btn" data-a="sp">Déplacer dans SharePoint</button>' : ""}
          <span class="espace" style="flex:1"></span>
          <button class="btn fantome" data-a="archiver" title="Quitte la liste ; rien n'est supprimé">Archiver</button>
          <button class="btn" data-a="termine" title="Pièces reçues : le client devient actif et quitte cette page">Terminer l’onboarding</button></div></div>
      ${reponsesOnboarding(d, pid)}
    </div>`);
  zone.innerHTML = "";
  zone.append(f);
  $('[data-a="retour"]', f).onclick = async () => { S.onbCourant = null; await chargerOnboarding().catch(() => {}); rendre(false); };
  $('[data-a="envoyer"]', f)?.addEventListener("click", () => fenetreEnvoiOnboarding(c));
  $('[data-a="interrompre"]', f)?.addEventListener("click", () => actionOnboarding(pid, "interrompre", {}, "Questionnaire interrompu : le lien ne marche plus."));
  $('[data-a="reprendre"]', f)?.addEventListener("click", async () => {
    const r = await actionOnboarding(pid, "reprendre", {}, null);
    if (r?.client?.lien) toast("Nouveau lien prêt.", { duree: 9000, action: "Copier le lien", auClic: () => copierLienOnboarding(r.client.lien) });
  });
  $('[data-a="archiver"]', f)?.addEventListener("click", async () => {
    const r = await actionOnboarding(pid, "archiver", {}, "");
    if (r) { toastOnboardingArchive(pid); lireTableau(); S.onbCourant = null; rendre(false); }
  });
  $('[data-a="sp"]', f)?.addEventListener("click", () => actionOnboarding(pid, "archives-sharepoint", {}, null));
  $('[data-a="copier"]', f)?.addEventListener("click", () => copierLienOnboarding(c.lien));
  $('[data-a="relancer"]', f)?.addEventListener("click", () => actionOnboarding(pid, "relancer", {}, "Relance envoyée (nouveau lien)."));
  $('[data-a="ranger"]', f)?.addEventListener("click", () => fenetreRangementOnboarding(pid));
  $('[data-a="termine"]', f)?.addEventListener("click", async () => {
    if (c.a_ranger && !confirm(c.statut === "RECU" ? "Le questionnaire reçu n’est pas encore rangé dans SharePoint. Terminer quand même ?"
      : "Des pièces sont gardées dans le CRM sans être rangées dans SharePoint. Terminer quand même ?")) return;
    await executer(api("POST", `/api/prospects/${pid}/onboarding-termine`, {}), `${c.nom} : onboarding terminé, client actif.`);
    S.onbCourant = null; S.clients = null; await chargerOnboarding().catch(() => {}); rendre(false);
  });
}

/** Paramètres › Onboarding : les mails automatiques et le questionnaire (sections, champs, obligatoire, par type de dossier). */
async function sectionOnboarding(bloc) {
  bloc.innerHTML = '<div class="p-carte"><div class="p-ligne muted">Chargement…</div></div>';
  let p;
  try { p = await api("GET", "/api/onboarding/parametres"); } catch (e) { bloc.innerHTML = `<div class="alerte">${echap(e.message)}</div>`; return; }
  const Q = p.questionnaire, M = p.mails;
  const LIBELLES_MAIL = { invitation: "Invitation (lien du questionnaire)", relance: "Relance (J+7, J+14)", accuse: "Accusé de réception au client", notification: "Notification au collaborateur" };
  bloc.innerHTML = `
    <div class="p-carte">
      <div class="p-carte-tete"><div><h3>Mails automatiques</h3><p>Votre signature enregistrée est ajoutée à l’invitation, à la relance et à l’accusé de réception.</p>
        ${pPlus("Le client reçoit un lien unique, valable 30 jours, vers une page à part du CRM, sans accès à rien d’autre. Les pièces reçues sont rangées dans SharePoint (dossier des pièces d’onboarding › client), avec un PDF des réponses.", "Comment fonctionne l’onboarding")}</div></div>
      <div class="p-ligne p-variables"><span>Variables</span>${p.variables.map((v) => `<code>${echap(v)}</code>`).join("")}</div>
      ${Object.entries(LIBELLES_MAIL).map(([k, l]) => `<div class="p-rang"><div class="p-lib"><label>${l}</label><button type="button" class="btn lien" data-mail-std="${k}">Revenir au texte standard</button></div>
        <div class="champ"><input class="saisie" data-mail="${k}" data-k="0" value="${echap(M[k][0])}" aria-label="Objet : ${l}" placeholder="Objet">
        <textarea class="saisie" data-mail="${k}" data-k="1" style="min-height:96px" aria-label="Message : ${l}">${echap(M[k][1])}</textarea></div></div>`).join("")}</div>
    <div id="onb-catalogue" class="p-carte p-repli"></div>
    <div class="p-carte p-repli"><details class="onb-details"><summary><span>Questionnaire de secours</span><small>Liens envoyés sans template, ou avant la version 1.7</small></summary>
      <div class="p-repli-corps">
        <p class="p-texte">Le questionnaire envoyé est généré depuis le catalogue ; celui-ci ne sert qu'aux envois faits sans préparer le template.</p>
        ${pPlus("Une section = une page pour le client. Sans case de type cochée, la section ou le champ s’adresse à tous les dossiers. Les réponses « E-mail », « Numéro de portable », « Adresse », « Code postal » et « Ville » complètent la fiche client si elle est vide.")}
        <div id="onb-editeur"></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="btn petit" data-a="plus-section">＋ Section</button><button class="btn lien" data-a="q-std">Revenir au questionnaire standard</button></div></div></details></div>
    <div class="p-barre">${pPied('data-a="enreg-onb" disabled', "Enregistrer l’onboarding")}</div>`;
  sectionCatalogue($("#onb-catalogue", bloc));  // catalogue.js : items, conditions, seuils datés, conservation
  const editeur = $("#onb-editeur", bloc);
  const casesTypes = (s, c, types) => Object.entries(p.types).map(([k, l]) => `<label class="case petite"><input type="checkbox" data-s="${s}" ${c === null ? "" : `data-c="${c}"`} data-k="types" value="${k}" ${types.includes(k) ? "checked" : ""}>${l}</label>`).join("");
  const rendreEditeur = () => {
    editeur.innerHTML = Q.sections.map((s, i) => `<div class="onb-section" data-s="${i}">
      <div class="onb-section-tete"><input class="saisie" data-s="${i}" data-k="titre" value="${echap(s.titre)}" placeholder="Titre de la section">
        <div class="onb-ordre"><button class="btn petit fantome" data-monter="${i}" title="Monter" ${i === 0 ? "disabled" : ""}>↑</button><button class="btn petit fantome" data-descendre="${i}" title="Descendre" ${i === Q.sections.length - 1 ? "disabled" : ""}>↓</button>
          <button class="btn petit fantome danger" data-suppr-section="${i}" title="Supprimer la section">${icone("fermer")}</button></div></div>
      <input class="saisie" data-s="${i}" data-k="intro" value="${echap(s.intro)}" placeholder="Phrase d’introduction (facultative)">
      <div class="cases-ligne"><span class="muted petit-libelle">Pour :</span>${casesTypes(i, null, s.types)}</div>
      <div class="onb-champs">${s.champs.map((c, j) => `<div class="onb-champ" data-c="${j}">
        <input class="saisie" data-s="${i}" data-c="${j}" data-k="libelle" value="${echap(c.libelle)}" placeholder="Libellé">
        <select class="saisie" data-s="${i}" data-c="${j}" data-k="type">${Object.entries(p.types_champ).map(([k, l]) => `<option value="${k}" ${k === c.type ? "selected" : ""}>${l}</option>`).join("")}</select>
        <label class="case petite"><input type="checkbox" data-s="${i}" data-c="${j}" data-k="obligatoire" ${c.obligatoire ? "checked" : ""}>Obligatoire</label>
        <div class="cases-ligne">${casesTypes(i, j, c.types)}</div>
        <div class="onb-ordre"><button class="btn petit fantome" data-monter-c="${i}.${j}" ${j === 0 ? "disabled" : ""}>↑</button><button class="btn petit fantome" data-descendre-c="${i}.${j}" ${j === s.champs.length - 1 ? "disabled" : ""}>↓</button>
          <button class="btn petit fantome danger" data-suppr-c="${i}.${j}" title="Supprimer le champ">${icone("fermer")}</button></div>
        <input class="saisie onb-large ${c.type === "choix" ? "" : "cache"}" data-s="${i}" data-c="${j}" data-k="options" value="${echap(c.options.join(" ; "))}" placeholder="Options, séparées par des points-virgules">
        <input class="saisie onb-large" data-s="${i}" data-c="${j}" data-k="aide" value="${echap(c.aide)}" placeholder="Aide affichée sous le champ (facultative)">
      </div>`).join("")}</div>
      <div><button class="btn petit" data-plus-champ="${i}">＋ Champ</button></div></div>`).join("");
    $$("[data-k]", editeur).forEach((x) => x.oninput = x.onchange = () => {
      const s = Q.sections[+x.dataset.s], cible = x.dataset.c === undefined ? s : s.champs[+x.dataset.c], k = x.dataset.k;
      if (k === "types") { const set = new Set(cible.types); x.checked ? set.add(x.value) : set.delete(x.value); cible.types = Object.keys(p.types).filter((t) => set.has(t)); }
      else if (k === "obligatoire") cible.obligatoire = x.checked;
      else if (k === "options") cible.options = x.value.split(";").map((o) => o.trim()).filter(Boolean);
      else if (k === "type") { cible.type = x.value; $('[data-k="options"]', x.closest(".onb-champ")).classList.toggle("cache", x.value !== "choix"); }
      else cible[k] = x.value;
    });
    const bouge = (liste, i, delta) => { const [x] = liste.splice(i, 1); liste.splice(i + delta, 0, x); rendreEditeur(); };
    $$("[data-monter]", editeur).forEach((b) => b.onclick = () => bouge(Q.sections, +b.dataset.monter, -1));
    $$("[data-descendre]", editeur).forEach((b) => b.onclick = () => bouge(Q.sections, +b.dataset.descendre, 1));
    $$("[data-suppr-section]", editeur).forEach((b) => b.onclick = () => { if (confirm(`Supprimer la section « ${Q.sections[+b.dataset.supprSection].titre} » et ses champs ?`)) { Q.sections.splice(+b.dataset.supprSection, 1); rendreEditeur(); } });
    const ij = (v) => v.split(".").map(Number);
    $$("[data-monter-c]", editeur).forEach((b) => b.onclick = () => { const [i, j] = ij(b.dataset.monterC); bouge(Q.sections[i].champs, j, -1); });
    $$("[data-descendre-c]", editeur).forEach((b) => b.onclick = () => { const [i, j] = ij(b.dataset.descendreC); bouge(Q.sections[i].champs, j, 1); });
    $$("[data-suppr-c]", editeur).forEach((b) => b.onclick = () => { const [i, j] = ij(b.dataset.supprC); Q.sections[i].champs.splice(j, 1); rendreEditeur(); });
    $$("[data-plus-champ]", editeur).forEach((b) => b.onclick = () => {
      Q.sections[+b.dataset.plusChamp].champs.push({ id: "", libelle: "", type: "texte", obligatoire: false, types: [], options: [], aide: "" }); rendreEditeur();
      $$(".onb-champ", editeur).at(-1)?.querySelector("input")?.focus();
    });
  };
  rendreEditeur();
  const valeursOnb = () => JSON.stringify([$$("[data-mail]", bloc).map((x) => x.value), Q]);
  const suivi = suiviModifs(bloc, $('[data-a="enreg-onb"]', bloc), valeursOnb);
  bloc.addEventListener("click", () => setTimeout(suivi.maj));  // ajout, déplacement, suppression : le questionnaire a changé sans saisie
  $('[data-a="plus-section"]', bloc).onclick = () => { Q.sections.push({ id: "", titre: "", intro: "", types: [], champs: [{ id: "", libelle: "", type: "texte", obligatoire: false, types: [], options: [], aide: "" }] }); rendreEditeur(); };
  $('[data-a="q-std"]', bloc).onclick = async () => {
    if (!confirm("Remplacer le questionnaire affiché par le questionnaire standard ? (rien n’est enregistré avant « Enregistrer l’onboarding »)")) return;
    const std = await api("GET", "/api/onboarding/standard"); Q.sections = std.questionnaire.sections; rendreEditeur(); suivi.maj();
  };
  $$("[data-mail-std]", bloc).forEach((b) => b.onclick = async () => {
    const std = await api("GET", "/api/onboarding/standard");
    $$(`[data-mail="${b.dataset.mailStd}"]`, bloc).forEach((x) => { x.value = std.mails[b.dataset.mailStd][x.dataset.k]; });
    suivi.maj();
  });
  $('[data-a="enreg-onb"]', bloc).onclick = async () => {
    const mails = {};
    for (const k of Object.keys(LIBELLES_MAIL)) mails[k] = [$(`[data-mail="${k}"][data-k="0"]`, bloc).value, $(`[data-mail="${k}"][data-k="1"]`, bloc).value];
    try { const r = await api("POST", "/api/onboarding/parametres", { questionnaire: Q, mails }); Q.sections = r.questionnaire.sections; rendreEditeur(); suivi.enregistre(); toast("Onboarding enregistré."); }
    catch (e) { if (e.champs) Object.values(e.champs).forEach((m) => toast(m, { erreur: true, duree: 6000 })); else signalerErreur(e); }
  };
}

// ---------- Messagerie Outlook (chacun connecte SA boîte, par code Microsoft) ----------
async function etatOutlook() {
  S.outlook = await api("GET", "/api/outlook");
  return S.outlook;
}

/** Ce qu'il faut faire pour régler un souci de mise en place (lien direct + étapes), affiché tel quel à l'écran. */
function htmlAction(action) {
  if (!action || !action.etapes) return "";
  return `<ol class="etapes-action">${action.etapes.map((e) => `<li>${echap(e)}</li>`).join("")}</ol>
    ${action.lien ? `<a class="btn principal petit" href="${echap(action.lien)}" target="_blank" rel="noopener">${action.type === "entra" ? "Ouvrir le réglage Microsoft" : "Ouvrir la page d'autorisation"} ↗</a>` : ""}`;
}

/** Connexion par code : le CRM affiche un code, la personne le tape sur la page Microsoft (son navigateur, son poste). */
async function connecterOutlook(apres) {
  let r;
  try { r = await api("POST", "/api/outlook/connexion"); }
  catch (e) {
    const f = fenetre({ titre: "Connexion Outlook impossible pour l'instant", classe: "moyenne",
      corps: `<div class="alerte">${echap(e.message)}</div>${htmlAction(e.action || (await api("POST", "/api/outlook/verifier")).action)}` });
    return f;
  }
  const f = r.mode === "navigateur" ? fenetre({ titre: "Connecter ma boîte Outlook", sous: "Une seule fois : le CRM restera connecté à votre boîte. Tout compte Microsoft convient (cabinet ou personnel).", classe: "moyenne",
    corps: `<div class="code-outlook">
        <ol class="etapes-action"><li>Cliquez sur « Se connecter chez Microsoft » : la page s'ouvre dans un nouvel onglet.</li>
          <li>Choisissez votre compte, puis acceptez : le CRM pourra lire et envoyer vos mails avec les prospects. Rien d'autre.</li>
          ${r.automatique ? "<li>Vous revenez automatiquement dans le CRM : c'est terminé.</li>" : `<li>La page de retour affiche « Ce site est inaccessible » : c'est normal.
            Copiez son adresse (barre d'adresse, elle commence par http://localhost) et collez-la ci-dessous.</li>`}</ol>
        <div style="display:flex;justify-content:center"><a class="btn principal" href="${echap(r.url)}" target="_blank" rel="noopener">Se connecter chez Microsoft ↗</a></div>
        <div class="montant-unite coller ${r.automatique ? "cache" : ""}"><input class="saisie" name="retour" placeholder="Collez ici l'adresse http://localhost/?code=…"><button class="btn" data-a="valider">Valider</button></div>
        <div class="attente"><span class="point-attente"></span> En attente de votre connexion sur la page Microsoft…</div></div>` })
  : fenetre({ titre: "Connecter ma boîte Outlook", sous: "Une seule fois : le CRM restera connecté à votre boîte.", classe: "moyenne",
    corps: `<div class="code-outlook">
        <ol class="etapes-action"><li>Ouvrez la page Microsoft (bouton ci-dessous).</li><li>Tapez ce code, puis connectez-vous avec <b>votre</b> adresse du cabinet.</li>
          <li>Acceptez : le CRM pourra lire et envoyer vos mails avec les prospects. Rien d'autre.</li></ol>
        <div class="code" title="Cliquer pour copier">${echap(r.code)}</div>
        <div style="display:flex;gap:8px;justify-content:center"><a class="btn principal" href="${echap(r.url)}" target="_blank" rel="noopener">Ouvrir la page Microsoft ↗</a>
          <button class="btn" data-a="copier">Copier le code</button></div>
        <div class="attente"><span class="point-attente"></span> En attente de votre connexion sur la page Microsoft…</div></div>` });
  const copier = async () => { try { await navigator.clipboard.writeText(r.code); toast("Code copié."); } catch { /* sans presse-papiers */ } };
  if (r.mode === "navigateur") {
    const valider = async () => {
      const adresse = $('[name="retour"]', f).value.trim();
      if (!adresse) return;
      try { await api("POST", "/api/outlook/connexion/retour", { adresse }); }
      catch (e) { toast(e.message, { erreur: true }); }
    };
    $('[data-a="valider"]', f).onclick = valider;
    $('[name="retour"]', f).addEventListener("paste", () => setTimeout(valider, 50));  // collé : validé aussitôt
  } else { $('[data-a="copier"]', f).onclick = copier; $(".code", f).onclick = copier; }
  const suivre = setInterval(async () => {
    if (!f.isConnected) return clearInterval(suivre);
    let e;
    try { e = await etatOutlook(); } catch { return; }
    const cx = e.connexion || {};
    if (cx.etat === "connecte" || e.adresse) {
      clearInterval(suivre);
      $(".f-corps", f).innerHTML = `<div class="succes-outlook">${icone("mail")}<b>Boîte connectée</b><span>${echap(e.adresse)}</span></div>`;
      setTimeout(() => { f.fermer(); apres?.(); }, 1400);
    } else if (cx.etat === "erreur") {
      clearInterval(suivre);
      $(".attente", f).outerHTML = `<div class="alerte">${echap(cx.message)}</div>${htmlAction(cx.action)}
        <div><button class="btn" data-a="encore">Recommencer</button></div>`;
      $('[data-a="encore"]', f).onclick = () => { f.fermer(); connecterOutlook(apres); };
    }
  }, 2500);
  return f;
}

/** Paramètres › Pennylane : jeton du cabinet, et dossiers ignorés par la synchro (à remettre). */
async function sectionPennylane(bloc) {
  let e;
  try { e = await api("GET", "/api/pennylane"); } catch (err) { bloc.innerHTML = `<div class="alerte">${echap(err.message)}</div>`; return; }
  bloc.innerHTML = `<div class="p-carte">
    <div class="p-statut"><div><div class="p-statut-titre"><b>Synchro des dossiers</b>${e.configure ? pEtat("ok", "Relié") : pEtat("non", "Non relié")}</div>
      <p>${e.configure ? `Jeton du cabinet en lecture seule, enregistré par ${echap(e.par)} le ${instantFr(e.le)}.${e.synchro ? ` Dernière synchro : ${instantFr(e.synchro.le)}.` : ""}`
        : "Le jeton du cabinet (lecture des dossiers) active le bouton « Synchro Pennylane » de la page Clients."}</p></div>
      <div class="p-actions"><button class="btn petit" data-a="jeton">${e.configure ? "Changer le jeton" : "Relier Pennylane"}</button></div></div>
    <div class="p-statut"><div><div class="p-statut-titre"><b>Lecture directe des fiches</b>${e.direct?.connecte ? pEtat("ok", "Connecté") : e.direct?.perdu ? pEtat("alerte", "Accès expiré") : pEtat("non", "Non connecté")}</div>
      <p>${e.direct?.connecte ? `« Mettre à jour les infos » lit Pennylane sans Claude${e.direct.compte ? `, avec le compte ${echap(e.direct.compte)}` : ""}${e.direct.par ? ` (connecté par ${echap(e.direct.par)})` : ""}.`
        : e.direct?.perdu ? "L'accès a expiré ou a été retiré : reconnectez Pennylane." : "Une seule fois pour le cabinet : « Mettre à jour les infos » lira les fiches dans Pennylane, sans Claude."}</p></div>
      <div class="p-actions">${e.direct?.connecte ? '<button class="btn petit fantome danger" data-a="pl-deconnecter">Déconnecter</button>' : ""}
        <a class="btn petit ${e.direct?.connecte ? "" : "principal"}" href="/api/pennylane/connecter">${e.direct?.connecte ? "Reconnecter" : "Connecter Pennylane"}</a></div></div></div>
    <div class="p-carte">
      <div class="p-carte-tete"><div><h3>Dossiers ignorés par la synchro <span class="p-compte">${e.ignores.length}</span></h3>
        <p>Un dossier remis est de nouveau proposé à la prochaine « Synchro Pennylane ».</p></div></div>
      ${e.ignores.length ? e.ignores.map((x) => `<div class="p-ligne p-ligne-liste"><span>${echap(x.nom || x.id)}</span>
        <button class="btn petit fantome" data-remettre="${echap(x.id)}">Ne plus ignorer</button></div>`).join("")
        : '<div class="p-ligne p-vide">Aucun : tous les dossiers de Pennylane sont proposés.</div>'}</div>`;
  $('[data-a="jeton"]', bloc).onclick = () => fenetreJetonPennylane(() => sectionPennylane(bloc));
  $('[data-a="pl-deconnecter"]', bloc)?.addEventListener("click", async () => {
    try { await api("POST", "/api/pennylane/deconnecter", {}); toast("Lecture directe de Pennylane déconnectée."); sectionPennylane(bloc); } catch (err) { signalerErreur(err); }
  });
  $$("[data-remettre]", bloc).forEach((b) => b.onclick = async () => {
    try { await api("POST", "/api/pennylane/ignores", { id: b.dataset.remettre, ignorer: false }); toast("Dossier de nouveau proposé à la synchro."); sectionPennylane(bloc); }
    catch (err) { signalerErreur(err); }
  });
}

// ---------- Sécurité : compte Microsoft (Entra ID, Authenticator), mode de connexion, dernières connexions ----------
const LIBELLES_SECURITE = {
  connexion: "Connexion", connexion_refusee: "Connexion refusée", connexion_bloquee: "Trop d'essais : bloqué", deconnexion: "Déconnexion",
  mot_de_passe_change: "Mot de passe changé", microsoft_lie: "Compte Microsoft lié", microsoft_delie: "Compte Microsoft délié",
  liaison_refusee: "Liaison refusée", mode_connexion: "Mode de connexion changé", sessions_fermees: "Autres sessions fermées",
};
const dateHeure = (iso) => new Date(iso).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

async function sectionSecurite(bloc) {
  if (!bloc.children.length) bloc.innerHTML = '<div class="p-carte"><div class="p-ligne muted">Chargement…</div></div>';
  let s;
  try { s = await api("GET", "/api/securite"); } catch (e) { bloc.innerHTML = `<div class="alerte">${echap(e.message)}</div>`; return; }
  const ses = s.session;
  const sansLien = s.comptes.filter((c) => !c.lie).map((c) => c.nom);
  const moyen = (l) => l.methode === "microsoft" ? `Microsoft${l.mfa === true ? " + Authenticator" : l.mfa === false ? " (sans double auth.)" : ""}`
    : l.methode === "mot_de_passe" ? "Mot de passe" : "";
  bloc.innerHTML = `<div class="p-carte">
    <div class="p-statut"><div class="p-statut-ic">${LOGO_MICROSOFT}</div><div><div class="p-statut-titre"><b>Compte Microsoft</b>${s.microsoft ? pEtat("ok", "Lié") : pEtat("non", "Non lié")}</div>
      <p>${s.microsoft ? `${echap(s.microsoft.adresse)} : connexion au CRM avec Microsoft, boîte Outlook connectée du même coup.`
        : "Liez une fois votre compte du cabinet pour vous connecter avec Microsoft et Microsoft Authenticator."}</p></div>
      <div class="p-actions">${s.microsoft ? `<button class="btn petit fantome danger" data-a="delier">Délier</button>`
        : s.disponible ? `<a class="btn petit" href="/api/microsoft/lier">Lier mon compte Microsoft</a>` : ""}</div></div>
    ${!s.disponible ? `<div class="p-ligne"><div class="alerte">Connexion Microsoft pas encore possible sur cette adresse.
      ${pPlus("Un administrateur ajoute l'adresse du CRM dans Microsoft Entra, puis on coche « Retour automatique » dans Messagerie › Réglages avancés (voir le README).", "Que faire ?")}</div></div>` : ""}</div>
    <div class="p-carte">
      <div class="p-carte-tete"><div><h3>Mode de connexion du cabinet</h3><p>S'applique à toute l'équipe.</p></div></div>
      <div class="p-ligne"><div class="choix-mode">${Object.entries(s.modes).map(([k, l]) => `<label class="case"><input type="radio" name="mode" value="${k}" ${s.mode === k ? "checked" : ""}>
        <span><b>${echap(l)}</b>${k === "" ? " · le mot de passe reste possible"
          : k === "microsoft" ? " · plus de mot de passe du CRM"
          : " · recommandé : Microsoft Authenticator obligatoire à chaque connexion"}</span></label>`).join("")}</div>
        <div class="msg-erreur" data-err="mode"></div>
        <small class="aide">${sansLien.length ? `${echap(sansLien.join(" et "))} : lié tout seul à sa première connexion avec son adresse du cabinet.` : "Tous les comptes sont liés."}</small>
        ${pPlus("En cas de souci avec Microsoft : sur le serveur, data/parametres.json › supprimer la ligne « ModeConnexion ».", "En cas de blocage")}</div></div>
    <div class="p-carte">
      <div class="p-statut"><div class="p-statut-ic">${icone(ses.mfa ? "bouclierOk" : "bouclier")}</div><div><div class="p-statut-titre"><b>Cette session</b>${pEtat(ses.mfa ? "ok" : "non", echap(moyen(ses) || "Mot de passe"))}</div>
        <p>Fermée après ${Math.round(s.duree.inactivite / 3600)} h sans activité, et au plus après ${Math.round(s.duree.max / 3600)} h.</p></div>
        <div class="p-actions"><button class="btn petit" data-a="fermer">Fermer mes autres sessions</button></div></div>
      <div class="p-carte-tete p-sous-tete"><div><h3>Dernières connexions</h3><p>Une connexion inconnue ? Changez votre mot de passe et fermez les autres sessions. Journal gardé 12 mois.</p></div></div>
      ${s.journal.length ? `<div class="p-tableau"><table class="journal-securite"><thead><tr><th>Date</th><th>Événement</th><th>Moyen</th><th>Navigateur</th><th>Adresse IP</th></tr></thead><tbody>
        ${s.journal.map((l) => `<tr class="${l.evt.includes("refus") || l.evt.includes("bloq") ? "refus" : ""}"><td>${dateHeure(l.t)}</td>
          <td>${echap(LIBELLES_SECURITE[l.evt] || l.evt)}${l.motif ? ` <span class="muted">(${echap(l.motif)})</span>` : ""}</td>
          <td>${echap(moyen(l))}</td><td>${echap(l.nav || "")}</td><td>${echap(l.ip || "")}</td></tr>`).join("")}</tbody></table></div>`
        : `<div class="p-ligne p-vide">Rien pour l'instant.</div>`}</div>`;
  $('[data-a="delier"]', bloc)?.addEventListener("click", async () => {
    if (!confirm("Délier votre compte Microsoft ?\nVous vous connecterez de nouveau avec votre mot de passe du CRM.")) return;
    try { await api("POST", "/api/securite/delier"); toast("Compte Microsoft délié."); sectionSecurite(bloc); }
    catch (e) { toast(e.champs?.microsoft || e.message, { erreur: true, duree: 7000 }); }
  });
  $$('[name="mode"]', bloc).forEach((r) => r.addEventListener("change", async () => {
    try { await api("POST", "/api/securite/mode", { mode: r.value }); toast("Mode de connexion enregistré."); sectionSecurite(bloc); }
    catch (e) { $('[data-err="mode"]', bloc).textContent = e.champs?.mode || e.message; $$('[name="mode"]', bloc).forEach((x) => { x.checked = x.value === s.mode; }); }
  }));
  $('[data-a="fermer"]', bloc).onclick = async () => {
    try { await api("POST", "/api/securite/fermer-sessions"); toast("Vos autres sessions sont fermées."); sectionSecurite(bloc); } catch (e) { signalerErreur(e); }
  };
}

/** Paramètres › Messagerie Outlook : état de la boîte, vérification de la configuration Microsoft, connexion. */
async function sectionOutlook(bloc) {
  if (!bloc.children.length) bloc.innerHTML = '<div class="p-carte"><div class="p-ligne muted">Vérification…</div></div>';
  let e;
  try { e = await etatOutlook(); } catch (err) { bloc.innerHTML = `<div class="alerte">${echap(err.message)}</div>`; return; }
  bloc.innerHTML = `<div class="p-carte">
    <div class="p-statut"><div class="p-statut-ic">${icone("mail")}</div><div><div class="p-statut-titre"><b>Boîte Outlook</b>${e.adresse ? pEtat("ok", "Connecté") : pEtat("non", "Non connecté")}</div>
      <p>${e.adresse ? `${echap(e.adresse)} · vos mails avec les prospects apparaissent dans leur fiche, onglet « Échanges ».`
        : "Connectez votre boîte du cabinet pour voir et envoyer les mails des prospects depuis le CRM."}</p></div>
      <div class="p-actions">${e.adresse ? '<button class="btn petit fantome danger" data-a="deconnecter">Déconnecter</button>'
        : '<button class="btn principal petit" data-a="connecter">Connecter ma boîte</button>'}</div></div>
    ${e.adresse && "Notification" in window ? `<div class="p-ligne"><label class="case"><input type="checkbox" name="notifications" ${Notification.permission === "granted" ? "checked" : ""}>
      Notification Windows quand un prospect m'écrit, même si le CRM est en arrière-plan</label></div>` : ""}
    <div class="verif p-ligne"></div></div>
    <div class="p-carte">
      <div class="p-carte-tete"><div><h3>Signature des mails · ${echap(S.moi.nom)}</h3><p>Ajoutée en bas de vos mails envoyés depuis le CRM, avec sa mise en forme et son logo.</p></div></div>
      <div class="p-ligne"><div class="sig-editeur"></div>
        <div class="p-boutons"><button class="btn petit" data-a="sig-outlook">${icone("actualiser")} Reprendre ma signature Outlook</button>
          <button class="btn petit" data-a="sig-dossier">${icone("dossier")} Choisir dans mes signatures Outlook</button>
          <label class="btn petit">Importer un fichier (.htm)<input type="file" accept=".htm,.html" multiple data-a="sig-fichier" hidden></label></div>
        ${pPlus("Chacun la sienne. Sur un autre PC ou en ligne : « Choisir dans mes signatures Outlook » montre le dossier à coller (<b>%APPDATA%\\Microsoft\\Signatures</b>), puis toutes vos signatures s'affichent et vous choisissez.")}</div>
      <footer class="p-pied"><button class="btn ${e.adresse ? "principal" : ""}" data-a="signature">Enregistrer ma signature</button></footer></div>
    <div class="p-carte p-repli"><details class="avance"><summary><span>Réglages avancés</span><small>Application Microsoft « CRM Cabinet » (Entra)</small></summary>
      <div class="p-repli-corps">
      <div class="champ"><label>Identifiant de l'application Microsoft « CRM Cabinet »</label>
        <div class="montant-unite"><input class="saisie" name="MessagerieClientId" value="${echap(e.client_id)}"><button class="btn" data-a="verifier">Vérifier</button></div>
        <small class="aide">Déjà rempli. À changer seulement si l'application est recréée dans Microsoft Entra.</small></div>
      <div class="champ"><label>Secret de l'application</label>
        <div class="montant-unite"><input class="saisie" type="password" autocomplete="off" name="MessagerieSecret" placeholder="${e.secret ? "Enregistré" : "Valeur du secret client"}"><button class="btn" data-a="secret">Enregistrer</button></div>
        <small class="aide">Entra › CRM Cabinet › Certificats et secrets › Nouveau secret client : collez sa « Valeur ». Vide + Enregistrer : retiré.</small></div>
      <div class="p-groupe-case"><label class="case"><input type="checkbox" name="MessagerieRetourCRM" ${e.retour_crm ? "checked" : ""}>Retour automatique dans le CRM après la connexion Microsoft</label>
        <small class="aide">Nécessaire pour « Se connecter avec Microsoft ». En local (localhost), le retour est toujours automatique.</small>
        ${pPlus(`À cocher une fois l'adresse <b>${echap(e.adresse_crm)}</b> ajoutée par un administrateur dans Microsoft Entra : application « CRM Cabinet » › Authentification › Applications mobiles et de bureau › URI de redirection. Sans elle, on colle l'adresse de retour. Le secret correspond à l'adresse du CRM déclarée sous « Web ».`)}</div>
      </div></details></div>`;
  S.signature = null;
  let actuelle = { html: "" };
  try { actuelle = await api("GET", "/api/signature"); } catch { /* sans signature */ }
  S.signature = actuelle.personnalisee ? actuelle.html : null;
  const sig = editeurTexte(actuelle.html, "Votre signature…");
  $(".sig-editeur", bloc).append(sig.el);
  $('[data-a="signature"]', bloc).onclick = async () => {
    try { S.signature = (await api("POST", "/api/signature", { html: sig.html() })).html; toast("Signature enregistrée."); } catch (err) { signalerErreur(err); }
  };
  const reprise = async (html) => { sig.zone.innerHTML = html; if (await proposerSignature(html)) sig.zone.innerHTML = S.signature; };
  $('[data-a="sig-outlook"]', bloc).onclick = async (ev) => {
    const bt = ev.currentTarget; bt.disabled = true;
    try {
      const locale = await signatureOutlook(false);  // Outlook de ce PC (choix s'il y en a plusieurs)
      if (locale) await reprise(locale);
      else await reprise((await api("POST", "/api/signature/outlook")).html);  // sinon : dans le dernier mail envoyé
    } catch (err) { toast(err.message, { erreur: true, duree: 8000 }); }
    bt.disabled = false;
  };
  const depuisFichiers = async (liste) => {
    if (!liste.length) return toast("Aucune signature trouvée dans ces fichiers.", { erreur: true });
    const choisie = liste.length === 1 ? liste[0] : await choisirSignature(liste);
    if (choisie) await reprise(choisie.html);
  };
  $('[data-a="sig-dossier"]', bloc).onclick = async () => { const h = await fenetreSignatureOutlook(); if (h) { sig.zone.innerHTML = h; S.signaturePerso = true; } };
  $('[data-a="sig-fichier"]', bloc).onchange = async (ev) => { await depuisFichiers(await signaturesDesFichiers(ev.target.files)); ev.target.value = ""; };
  const verif = $(".verif", bloc);
  const verifier = async () => {
    verif.innerHTML = '<div style="color:var(--muted)">Vérification de la configuration Microsoft…</div>';
    const v = await api("POST", "/api/outlook/verifier");
    verif.innerHTML = v.ok ? (e.adresse ? "" : '<div class="succes-ligne">Prêt : chacun peut connecter sa boîte, avec n\u2019importe quel compte Microsoft.</div>')
      : `<div class="alerte"><b>${echap(v.erreur)}</b></div>${htmlAction(v.action)}`;
  };
  $('[data-a="connecter"]', bloc)?.addEventListener("click", () => connecterOutlook(() => sectionOutlook(bloc)));
  $('[data-a="deconnecter"]', bloc)?.addEventListener("click", () => deconnecterOutlook(() => sectionOutlook(bloc)));
  $('[name="notifications"]', bloc)?.addEventListener("change", async (ev) => {
    if (!ev.target.checked) { toast("Pour couper les notifications : réglages du site dans le navigateur (cadenas à gauche de l'adresse)."); ev.target.checked = Notification.permission === "granted"; return; }
    const r = await Notification.requestPermission();
    ev.target.checked = r === "granted";
    toast(r === "granted" ? "Notifications activées." : "Le navigateur a refusé les notifications (réglages du site, cadenas à gauche de l'adresse).", { erreur: r !== "granted" });
  });
  $('[name="MessagerieRetourCRM"]', bloc).onchange = (ev) => api("POST", "/api/parametres", { MessagerieRetourCRM: ev.target.checked ? "1" : "" })
    .then(() => toast(ev.target.checked ? "Retour automatique activé." : "Retour automatique désactivé.")).catch(signalerErreur);
  $('[data-a="secret"]', bloc).onclick = async () => {
    const champ = $('[name="MessagerieSecret"]', bloc);
    try {
      await api("POST", "/api/parametres", { MessagerieSecret: champ.value });
      toast(champ.value.trim() ? "Secret enregistré (chiffré)." : "Secret retiré.");
      sectionOutlook(bloc);
    } catch (err) { signalerErreur(err); }
  };
  $('[data-a="verifier"]', bloc).onclick = async () => {
    await api("POST", "/api/parametres", { MessagerieClientId: $('[name="MessagerieClientId"]', bloc).value }).catch(signalerErreur);
    verifier();
  };
  if (!e.adresse) verifier();
}

/** Heure courte façon messagerie : « 14:20 » aujourd'hui, « hier », « 28 oct. », « 28/10/2025 » les autres années. */
function quandCourt(iso) {
  if (!iso) return "";
  const d = new Date(iso), now = new Date(), jour = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate());
  const ecart = Math.round((jour(now) - jour(d)) / 864e5);
  if (ecart === 0) return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  if (ecart === 1) return "hier";
  if (d.getFullYear() === now.getFullYear()) return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  return d.toLocaleDateString("fr-FR");
}
function quandLong(iso) {
  return iso ? new Date(iso).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : "";
}
const nomDe = (m) => (m.entrant ? m.de.nom || m.de.adresse : "Vous");
const correspondant = (f) => { const m = [...f.mails].reverse().find((x) => x.entrant) || f.mails[0]; return m.entrant ? m.de.nom || m.de.adresse : (m.a[0] || {}).nom || (m.a[0] || {}).adresse || ""; };

/** Fiche prospect › Échanges : la messagerie du prospect (boîte de la personne connectée), façon messagerie moderne. */
async function ongletEchanges(zone, p, frais = false, garderFil = null) {
  if (!zone.querySelector(".mx")) {
    zone.innerHTML = `<div class="mx"><aside class="mx-liste">${'<div class="mx-squelette"><i></i><i></i><i></i></div>'.repeat(4)}</aside>
      <section class="mx-lecture"><div class="mx-vide"></div></section></div>`;
  }
  let d;
  const q = [frais ? "frais=1" : "", p._avec ? `avec=${p._avec}` : ""].filter(Boolean).join("&");
  try { d = await api("GET", `/api/prospects/${p.id}/mails${q ? `?${q}` : ""}`); }
  catch (e) {
    zone.innerHTML = `<div class="mx-etat">${icone("mail")}<b>${echap(e.message)}</b>${htmlAction(e.action)}
      ${e.action?.type === "reconnecter" ? '<button class="btn principal" data-a="cx">Reconnecter ma boîte</button>' : ""}</div>`;
    $('[data-a="cx"]', zone)?.addEventListener("click", () => connecterOutlook(() => ongletEchanges(zone, p, true)));
    return;
  }
  if (!d.connecte) {
    zone.innerHTML = `<div class="mx-etat">${icone("mail")}<b>Connectez votre boîte Outlook</b>
      <span>Vos mails avec ${echap(p.denomination)} s'afficheront ici, et vous répondrez sans quitter le CRM.</span>
      <button class="btn principal" data-a="cx">Connecter ma boîte</button></div>`;
    $('[data-a="cx"]', zone).onclick = () => connecterOutlook(() => ongletEchanges(zone, p, true));
    return;
  }
  const contacts = (p.contacts || []).filter((c) => c.email);
  zone.innerHTML = `<div class="mx">
      <aside class="mx-liste">
        <div class="mx-outils"><label class="mx-cherche">${icone("recherche")}<input placeholder="Rechercher"></label>
          <button class="mx-rond" data-a="actualiser" title="Relire la boîte">${icone("actualiser")}</button>
          <button class="mx-rond noir" data-a="nouveau" title="Nouveau mail" ${contacts.length ? "" : "disabled"}>${icone("plus")}</button></div>
        <div class="mx-fils"></div>
        ${nbArchivesDe(d) || zone.voirArchives ? `<button class="mx-voir-archives">${icone("archive")}${zone.voirArchives ? "Revenir aux conversations" : `Fils archivés (${nbArchivesDe(d)})`}</button>` : ""}
        <button class="mx-compte" title="Changer de compte ou déconnecter">${icone("mail")}<span>${echap(d.adresse)}</span>${icone("points")}</button>
      </aside>
      <section class="mx-lecture"></section></div>`;
  const fils = $(".mx-fils", zone), lecture = $(".mx-lecture", zone);
  zone.dataset.moi = d.adresse;
  const vide = () => {
    lecture.innerHTML = d.fils.length
      ? `<div class="mx-vide">${icone("mail")}<b>Choisissez une conversation</b><span>ou écrivez un nouveau mail.</span></div>`
      : `<div class="mx-vide">${icone("mail")}<b>Aucun échange depuis un an</b><span>${contacts.length ? `avec ${echap(contacts.map((c) => c.email).join(", "))}`
          : p._avec ? "Indiquez l'e-mail de l'ancien cabinet ci-dessus." : "Ajoutez l'e-mail d'un contact (onglet Contacts)."}</span>
          ${contacts.length ? '<button class="btn principal" data-a="ecrire">Écrire un mail</button>' : ""}</div>`;
    $('[data-a="ecrire"]', lecture)?.addEventListener("click", () => composer(zone, p, null));
  };
  const nbArchives = d.fils.filter((x) => x.archive).length;
  const dessiner = (q = "") => {
    const ls = d.fils.filter((f) => !!f.archive === !!zone.voirArchives)
      .filter((f) => !q || `${f.objet} ${correspondant(f)} ${f.mails.map((m) => m.apercu).join(" ")}`.toLowerCase().includes(q));
    fils.innerHTML = ls.map((f) => { const der = f.mails[f.mails.length - 1]; return `<button class="mx-fil ${f.non_lus ? "non-lu" : ""}" data-fil="${echap(f.id)}">
        ${avatar(correspondant(f), "mx-av")}
        <span class="mx-fil-txt"><span class="mx-l1"><b>${echap(correspondant(f))}</b>${f.mails.length > 1 ? `<em>${f.mails.length}</em>` : ""}${f.mails.some((m) => m.pj) ? icone("trombone", "mx-tr") : ""}<time>${quandCourt(f.dernier)}</time></span>
          <span class="mx-l2">${echap(f.objet)}</span>
          <span class="mx-l3">${der.entrant ? "" : "Vous : "}${echap(der.apercu)}</span></span>
        ${f.non_lus ? '<i class="mx-point"></i>' : ""}
        <span class="mx-archiver" role="button" data-archiver="${echap(f.id)}" title="${f.archive ? "Désarchiver" : "Archiver ce fil (il disparaît du CRM, rien ne change dans Outlook)"}">${icone("archive")}</span></button>`; }).join("")
      || `<div class="mx-rien">${q ? "Aucun résultat." : zone.voirArchives ? "Aucun fil archivé." : "Aucune conversation."}</div>`;
    $$("[data-archiver]", fils).forEach((x) => x.onclick = (ev) => { ev.stopPropagation(); archiverFil(zone, p, d.fils.find((f) => f.id === x.dataset.archiver)); });
    $$("[data-fil]", fils).forEach((b) => b.onclick = () => {
      $$("[data-fil]", fils).forEach((x) => x.classList.toggle("choisi", x === b));
      lireFil(zone, p, d.fils.find((f) => f.id === b.dataset.fil), b);
    });
  };
  dessiner();
  void nbArchives;
  $(".mx-voir-archives", zone)?.addEventListener("click", () => { zone.voirArchives = !zone.voirArchives; ongletEchanges(zone, p); });
  $(".mx-cherche input", zone).oninput = (e) => dessiner(e.target.value.trim().toLowerCase());
  $(".mx-compte", zone).onclick = (ev) => menu(ev.currentTarget, [
    [`Connectée : ${d.adresse}`, null],
    ["Changer de compte", async () => { if (await deconnecterOutlook()) connecterOutlook(() => ongletEchanges(zone, p, true)); }],
    ["Déconnecter ma boîte", () => deconnecterOutlook(() => ongletEchanges(zone, p))],
  ]);
  $('[data-a="actualiser"]', zone).onclick = (e) => { e.currentTarget.classList.add("tourne"); ongletEchanges(zone, p, true); };
  $('[data-a="nouveau"]', zone).onclick = () => { $$("[data-fil]", fils).forEach((x) => x.classList.remove("choisi")); composer(zone, p, null); };
  const choix = garderFil && $(`[data-fil="${CSS.escape(garderFil)}"]`, fils);
  if (S.aEcrire?.pid === p.id + (p._avec ? `:${p._avec}` : "")) { const o = S.aEcrire.o; S.aEcrire = null; return composer(zone, p, null, o); }
  if (choix) choix.click(); else vide();
}

const nbArchivesDe = (d) => d.fils.filter((x) => x.archive).length;

/** Archive (ou désarchive) un fil indésirable : il quitte la liste du CRM et ne compte plus dans les nouveaux messages. */
async function archiverFil(zone, p, fil) {
  try {
    await api("POST", "/api/outlook/archiver", { fil: fil.id, archive: !fil.archive });
    toast(fil.archive ? "Fil remis dans les conversations." : "Fil archivé : il n'apparaît plus ici (rien ne change dans Outlook).",
      fil.archive ? {} : { action: "Annuler", auClic: async () => { await api("POST", "/api/outlook/archiver", { fil: fil.id, archive: false }); ongletEchanges(zone, p, true); verifierMessages(true); } });
    ongletEchanges(zone, p, true);
    verifierMessages(true);
  } catch (e) { signalerErreur(e); }
}

async function lireFil(zone, p, fil, bouton) {
  const lecture = $(".mx-lecture", zone);
  const moi = zone.dataset.moi || "";  // les participants, sans soi-même
  const gens = [...new Set(fil.mails.flatMap((m) => [m.de, ...m.a, ...m.cc]).filter((x) => x.adresse && x.adresse !== moi).map((x) => x.nom || x.adresse))];
  const avecPj = fil.mails.filter((m) => m.pj).length;
  const lien = [...fil.mails].reverse().find((m) => m.lien)?.lien;
  lecture.innerHTML = `<header class="mx-tete">
      <div class="mx-tete-l1"><h3>${echap(fil.objet)}</h3>
        <div class="mx-actions">${fil.mails.length > 1 ? '<button class="btn fantome petit" data-a="tout">Tout déplier</button>' : ""}
          <button class="btn fantome petit" data-a="archiver">${icone("archive")} ${fil.archive ? "Désarchiver" : "Archiver"}</button>
          ${lien ? `<a class="btn fantome petit" href="${echap(lien)}" target="_blank" rel="noopener">Ouvrir dans Outlook ↗</a>` : ""}</div></div>
      <div class="mx-gens">${gens.slice(0, 5).map((g) => `<span>${echap(g)}</span>`).join("")}${gens.length > 5 ? `<span>+${gens.length - 5}</span>` : ""}
        <span class="mx-compteur">${fil.mails.length} message${fil.mails.length > 1 ? "s" : ""}${avecPj ? ` · ${icone("trombone")} ${avecPj} avec pièce jointe` : ""}</span></div></header>
    <div class="mx-mails"></div>
    <div class="mx-reponse"><button class="mx-repondre">${avatar(S.moi.nom, "mx-av-p")}<span>Répondre à ${echap(correspondant(fil))}…</span></button></div>`;
  const liste = $(".mx-mails", lecture);
  const ouvertures = [];
  fil.mails.forEach((m, i) => {
    const dernier = i === fil.mails.length - 1;
    const bloc = el(`<article class="mx-mail ${m.entrant ? "" : "moi"}" tabindex="0">
        <div class="mx-mail-tete">${avatar(m.entrant ? m.de.nom || m.de.adresse : S.moi.nom, "mx-av")}
          <div class="mx-qui"><div class="mx-nom"><b>${echap(nomDe(m))}</b>${m.entrant ? `<small>${echap(m.de.adresse)}</small>` : ""}</div>
            <div class="mx-apercu-ligne">${echap(m.apercu)}</div>
            <div class="mx-dest">à ${echap(m.a.map((x) => x.nom || x.adresse).join(", "))}${m.cc.length ? ` · cc ${echap(m.cc.map((x) => x.nom || x.adresse).join(", "))}` : ""}</div></div>
          ${m.pj ? `<span class="mx-trombone" title="Pièce(s) jointe(s)">${icone("trombone")}</span>` : ""}
          <time title="${quandLong(m.le)}">${quandCourt(m.le)}</time></div>
        <div class="mx-corps"><div class="mx-texte"><div class="mx-squelette"><i></i><i></i><i></i></div></div><div class="mx-pj"></div></div></article>`);
    liste.append(bloc);
    let charge = false;
    const ouvrir = async () => {
      bloc.classList.add("ouvert");
      if (charge) return;
      charge = true;
      try {
        const c = await api("GET", `/api/outlook/mails/${encodeURIComponent(m.id)}`);
        if (!m.lu) verifierMessages(true);
        const texte = (c.texte || c.complet || "(message vide)").replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
        $(".mx-texte", bloc).textContent = texte;
        $(".mx-pj", bloc).innerHTML = c.pj.length ? `<div class="mx-pj-titre">${icone("trombone")} ${c.pj.length} pièce${c.pj.length > 1 ? "s" : ""} jointe${c.pj.length > 1 ? "s" : ""}</div>
          <div class="mx-pj-liste">${c.pj.map((a) => { const ext = (a.nom.includes(".") ? a.nom.split(".").pop() : "").slice(0, 4).toUpperCase() || "FICH";
            const url = `/api/outlook/mails/${encodeURIComponent(m.id)}/pj/${encodeURIComponent(a.id)}`;
            return `<div class="mx-fichier"><span class="mx-ext e-${ext.toLowerCase()}">${echap(ext)}</span>
              <span class="mx-fichier-nom"><b title="${echap(a.nom)}">${echap(a.nom)}</b><small>${a.taille > 1048576 ? (a.taille / 1048576).toFixed(1).replace(".", ",") + " Mo" : Math.max(1, Math.round(a.taille / 1024)) + " Ko"}</small></span>
              <a class="mx-rond" href="${url}?voir=1" target="_blank" rel="noopener" title="Ouvrir">${icone("ouvrir")}</a>
              <a class="mx-rond" href="${url}" title="Télécharger">${icone("telecharger")}</a></div>`; }).join("")}</div>` : "";
      } catch (e) { $(".mx-texte", bloc).innerHTML = `<div class="alerte">${echap(e.message)}</div>`; }
      if (dernier) liste.scrollTo({ top: Math.max(0, bloc.offsetTop - 16), behavior: "auto" });  // on arrive sur le début du dernier mail
    };
    ouvertures.push(ouvrir);
    bloc.addEventListener("click", (e) => {
      if (e.target.closest("a, button")) return;
      if (!bloc.classList.contains("ouvert")) return ouvrir();
      if (e.target.closest(".mx-mail-tete") && !dernier) bloc.classList.remove("ouvert");  // replier : clic sur l'en-tête
    });
    bloc.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target === bloc) ouvrir(); });
    if (dernier || (!m.lu && m.entrant)) ouvrir();  // le dernier et les non lus s'ouvrent d'office
  });
  $('[data-a="tout"]', lecture)?.addEventListener("click", (e) => {
    const tout = e.currentTarget.textContent === "Tout déplier";
    if (tout) ouvertures.forEach((o) => o()); else $$(".mx-mail", liste).forEach((b, i, ls) => i < ls.length - 1 && b.classList.remove("ouvert"));
    e.currentTarget.textContent = tout ? "Tout replier" : "Tout déplier";
  });
  bouton?.classList.remove("non-lu"); bouton?.querySelector(".mx-point")?.remove();
  $('[data-a="archiver"]', lecture).onclick = () => archiverFil(zone, p, fil);
  $(".mx-repondre", lecture).onclick = () => composer(zone, p, fil);
}

// ---------- Éditeur de texte des mails : gras, italique, souligné, couleur, taille, listes, liens (comme Outlook) ----------
const TAILLES_PT = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36];  // comme Outlook ; 11 par défaut (Calibri 11)
// Couleurs proposées (celles d'Outlook), puis celles du cabinet ; « Autre couleur… » pour le reste
const COULEURS_TEXTE = [["#000000", "Noir"], ["#404040", "Gris foncé"], ["#7F7F7F", "Gris"], ["#C00000", "Rouge foncé"], ["#FF0000", "Rouge"],
  ["#ED7D31", "Orange"], ["#FFC000", "Or"], ["#00B050", "Vert"], ["#375623", "Vert foncé"], ["#00B0F0", "Bleu clair"], ["#0070C0", "Bleu"],
  ["#002060", "Bleu foncé"], ["#7030A0", "Violet"]];
const COULEURS_CABINET = [["#2F6FEB", "Bleu cabinet"], ["#1F2937", "Anthracite"], ["#4B5563", "Gris (signature)"]];
function editeurTexte(html = "", indication = "") {
  const e = el(`<div class="editeur">
      <div class="ed-barre" role="toolbar" aria-label="Mise en forme">
        <select class="ed-taille" title="Taille du texte (points)">${TAILLES_PT.map((t) => `<option value="${t}" ${t === 11 ? "selected" : ""}>${t}</option>`).join("")}</select>
        <span class="ed-sep"></span>
        <button type="button" data-c="bold" title="Gras (Ctrl+B)"><b>G</b></button>
        <button type="button" data-c="italic" title="Italique (Ctrl+I)"><i>I</i></button>
        <button type="button" data-c="underline" title="Souligné (Ctrl+U)"><u>S</u></button>
        <button type="button" data-c="strikeThrough" title="Barré"><s>ab</s></button>
        <span class="ed-couleurs"><button type="button" class="ed-couleur" data-a="couleur" title="Couleur du texte"><span>A</span><i></i></button><button type="button"
          class="ed-couleur-fleche" data-a="palette" title="Choisir la couleur" aria-haspopup="true">▾</button>
          <div class="ed-palette cache" role="menu">
            <div class="ed-palette-titre">Couleurs</div>
            <div class="ed-nuancier">${COULEURS_TEXTE.map(([c, nom]) => `<button type="button" data-couleur="${c}" title="${nom}" style="background:${c}"></button>`).join("")}</div>
            <div class="ed-palette-titre">Cabinet</div>
            <div class="ed-nuancier">${COULEURS_CABINET.map(([c, nom]) => `<button type="button" data-couleur="${c}" title="${nom}" style="background:${c}"></button>`).join("")}</div>
            <label class="ed-autre">Autre couleur…<input type="color" value="#c00000"></label></div></span>
        <span class="ed-sep"></span>
        <button type="button" data-c="insertUnorderedList" title="Liste à puces"><svg viewBox="0 0 24 24"><circle cx="5" cy="7" r="1.4"/><circle cx="5" cy="12" r="1.4"/><circle cx="5" cy="17" r="1.4"/><path d="M9 7h11M9 12h11M9 17h11"/></svg></button>
        <button type="button" data-c="insertOrderedList" title="Liste numérotée"><svg viewBox="0 0 24 24"><path d="M10 7h10M10 12h10M10 17h10"/><text x="2.5" y="9" font-size="6.5">1</text><text x="2.5" y="14.5" font-size="6.5">2</text><text x="2.5" y="20" font-size="6.5">3</text></svg></button>
        <button type="button" data-c="outdent" title="Diminuer le retrait"><svg viewBox="0 0 24 24"><path d="M4 6h16M10 10h10M10 14h10M4 18h16M7 9.5 4 12l3 2.5"/></svg></button>
        <button type="button" data-c="indent" title="Augmenter le retrait"><svg viewBox="0 0 24 24"><path d="M4 6h16M10 10h10M10 14h10M4 18h16M4 9.5 7 12l-3 2.5"/></svg></button>
        <span class="ed-sep"></span>
        <button type="button" data-a="lien" title="Insérer un lien"><svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg></button>
        <button type="button" data-c="removeFormat" title="Effacer la mise en forme"><span class="ed-tx">T<sub>x</sub></span></button>
      </div>
      <div class="ed-zone" contenteditable="true" role="textbox" aria-multiline="true" data-indication="${echap(indication)}">${html}</div></div>`);
  const zone = $(".ed-zone", e);
  let plage = null;  // sélection gardée quand on clique dans la barre (couleur, taille)
  const garder = () => { const s = getSelection(); if (s.rangeCount && zone.contains(s.anchorNode)) plage = s.getRangeAt(0).cloneRange(); };
  const remettre = () => { zone.focus(); if (plage) { const s = getSelection(); s.removeAllRanges(); s.addRange(plage); } };
  const faire = (c, v = null) => { remettre(); document.execCommand("styleWithCSS", false, false); document.execCommand(c, false, v); garder(); etat(); };
  const etat = () => {
    $$("[data-c]", e).forEach((b) => { try { b.classList.toggle("actif", document.queryCommandState(b.dataset.c)); } catch { /* commande sans état */ } });
    const n = getSelection().anchorNode, x = n && (n.nodeType === 1 ? n : n.parentElement);  // taille du texte là où est le curseur
    if (x && zone.contains(x)) { const pt = Math.round(parseFloat(getComputedStyle(x).fontSize) * 0.75); if (TAILLES_PT.includes(pt)) $(".ed-taille", e).value = String(pt); }
  };
  /** Taille précise en points : le navigateur ne connaît que 7 tailles, on pose la 7 puis on la remplace par la taille choisie. */
  const taille = (pt) => {
    faire("fontSize", "7");
    $$('font[size="7"]', zone).forEach((f) => {
      const s = document.createElement("span"); s.style.fontSize = `${pt}pt`;
      while (f.firstChild) s.appendChild(f.firstChild);
      f.replaceWith(s);
    });
    garder(); etat();
  };
  $$(".ed-barre button, .ed-barre label, .ed-barre select", e).forEach((b) => b.addEventListener("mousedown", (ev) => { garder(); if (b.tagName === "BUTTON") ev.preventDefault(); }));
  $$("[data-c]", e).forEach((b) => b.onclick = () => faire(b.dataset.c));
  $(".ed-taille", e).onchange = (ev) => taille(ev.target.value);
  let couleur = "#C00000";  // la dernière choisie : « A » la remet d'un clic
  const palette = $(".ed-palette", e);
  const fermerPalette = () => palette.classList.add("cache");
  const appliquerCouleur = (c) => { couleur = c; $(".ed-couleur i", e).style.background = c; fermerPalette(); faire("foreColor", c); };
  $('[data-a="couleur"]', e).onclick = () => faire("foreColor", couleur);
  $('[data-a="palette"]', e).onclick = () => palette.classList.toggle("cache");
  $$("[data-couleur]", e).forEach((b) => b.onclick = () => appliquerCouleur(b.dataset.couleur));
  $(".ed-autre input", e).addEventListener("input", (ev) => appliquerCouleur(ev.target.value));
  document.addEventListener("mousedown", (ev) => { if (!ev.target.closest(".ed-couleurs") || !e.contains(ev.target)) fermerPalette(); });
  $('[data-a="lien"]', e).onclick = () => {
    const url = prompt("Adresse du lien (https://…)", "https://");
    if (url && /^(https?:\/\/|mailto:)/i.test(url.trim())) faire("createLink", url.trim());
  };
  zone.addEventListener("keyup", () => { garder(); etat(); });
  zone.addEventListener("mouseup", () => { garder(); etat(); });
  zone.addEventListener("paste", () => { const avant = new Set($$("img", zone)); setTimeout(() => $$("img", zone).forEach((i) => { if (!avant.has(i)) i.remove(); }), 0); });
  return { el: e, zone, html: () => zone.innerHTML, texte: () => zone.innerText.trim(), focus: () => zone.focus(),
    debut: (html) => {  // remplace le texte au-dessus de la signature (texte de relance)
      const sig = $(".signature-crm", zone);
      while (sig && zone.firstChild !== sig) zone.removeChild(zone.firstChild);
      if (!sig) zone.innerHTML = "";
      zone.insertAdjacentHTML("afterbegin", html + (sig ? "<p><br></p>" : ""));
    } };
}
/** Paragraphes séparés d'une ligne vide, comme quand on tape dans Outlook (le mail envoyé a le même espacement). */
const paragraphes = (...blocs) => blocs.map((b) => `<p>${b}</p>`).join("<p><br></p>");
const enParagraphes = (texte) => paragraphes(...String(texte || "").trim().split(/\n\s*\n/).map((b) => echap(b).replace(/\n/g, "<br>")));
/** Signature des mails : celle gardée dans le CRM ; sinon, la première fois, celle d'Outlook (au choix s'il y en a plusieurs), en
 *  demandant s'il faut la garder par défaut. */
async function maSignature() {
  if (S.signature != null) return S.signature;
  let s = { html: "", personnalisee: true };
  try { s = await api("GET", "/api/signature"); } catch { /* sans signature */ }
  S.signature = s.html;
  S.signaturePerso = !!s.personnalisee;
  if (!s.personnalisee) {
    const outlook = await signatureOutlook();
    if (outlook) S.signature = outlook;
  }
  return S.signature;
}

/** Fichiers de signature d'Outlook choisis dans le navigateur (dossier %APPDATA%\Microsoft\Signatures, ou des .htm) : chaque
 *  signature nettoyée par le serveur, avec ses images (dossier « …_fichiers ») remises dedans. */
async function signaturesDesFichiers(fichiers) {
  const tous = [...fichiers];
  const relatif = (f) => (f.webkitRelativePath || f.name).split("/").slice(f.webkitRelativePath ? 1 : 0).join("/").toLowerCase();
  const parChemin = new Map(tous.map((f) => [relatif(f), f]));
  const base64 = (f) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.readAsDataURL(f); });
  const liste = [];
  // Signatures : les .htm du dossier choisi, ou de son sous-dossier « Signatures » (dossier Microsoft choisi par erreur) ;
  // jamais ceux rangés dans un « …_fichiers » (pièces de la signature)
  const estSignature = (x) => /\.html?$/i.test(x.name) && (!relatif(x).includes("/") || /^signatures\/[^/]+$/.test(relatif(x)));
  for (const f of tous.filter(estSignature)) {
    const dossier = relatif(f).includes("/") ? relatif(f).replace(/[^/]+$/, "") : "";
    const octets = await f.arrayBuffer();
    let texte = new TextDecoder("utf-8").decode(octets);
    if (texte.includes("\ufffd") || /charset=windows-1252/i.test(texte)) texte = new TextDecoder("windows-1252").decode(octets);  // Outlook classique
    if (octets.byteLength > 1 && new Uint8Array(octets)[0] === 0xff && new Uint8Array(octets)[1] === 0xfe) texte = new TextDecoder("utf-16le").decode(octets);
    for (const src of new Set([...texte.matchAll(/src="([^"]+)"/gi)].map((m) => m[1]).filter((s) => !/^(data:|https?:|cid:)/i.test(s)))) {
      let chemin = src; try { chemin = decodeURIComponent(src); } catch { /* tel quel */ }
      const img = parChemin.get(dossier + chemin.replace(/\\/g, "/").replace(/&amp;/g, "&").toLowerCase());
      if (img && img.size < 700000) texte = texte.split(`src="${src}"`).join(`src="data:${img.type || "image/png"};base64,${await base64(img)}"`);
    }
    try {
      const html = (await api("POST", "/api/signature/apercu", { html: texte })).html;
      if (html.replace(/<[^>]+>/g, "").trim() || html.includes("<img")) liste.push({ nom: f.name.replace(/\.html?$/i, ""), html, defaut: false });
    } catch { /* fichier illisible : ignoré */ }
  }
  const moi = (S.outlook?.adresse || "").toLowerCase();  // Outlook nomme souvent la signature « … (adresse) »
  liste.forEach((s) => { s.defaut = !!moi && s.nom.toLowerCase().includes(moi); });
  return liste.sort((a, b) => b.defaut - a.defaut || a.nom.localeCompare(b.nom));
}

/** Choix de la personne, puis « la garder par défaut ? ». Retourne le HTML choisi, ou null. */
async function choisirEtProposer(liste, demander = true) {
  if (!liste.length) return null;
  const choisie = liste.length === 1 ? liste[0] : await choisirSignature(liste);
  if (!choisie) return null;
  if (demander) await proposerSignature(choisie.html);
  return choisie.html;
}

/** Sélecteur de dossier : la personne choisit son dossier de signatures Outlook (le navigateur demande la confirmation). */
function choisirDossierSignatures() {
  return new Promise((fin) => {
    const i = el('<input type="file" webkitdirectory multiple hidden>');
    i.onchange = async () => { const l = await signaturesDesFichiers(i.files); i.remove(); fin(l); };
    i.addEventListener("cancel", () => { i.remove(); fin([]); });
    document.body.append(i); i.click();
  });
}

// ---------- Reprendre la signature d'Outlook : ses fichiers sont sur le PC (%APPDATA%\Microsoft\Signatures) : on montre le dossier à
// coller dans la fenêtre Windows, puis la personne le choisit ----------
const DOSSIER_SIGNATURES = "%APPDATA%\\Microsoft\\Signatures";

/** Fenêtre « Reprendre ma signature Outlook » : dossier des signatures (adresse à coller), fichier .htm, ou derniers mails envoyés.
 *  La signature choisie est gardée par défaut pour tous les mails du CRM. HTML gardé, ou null. */
function fenetreSignatureOutlook() {
  return new Promise((fin) => {
    const f = fenetre({ titre: "Reprendre ma signature Outlook", sous: "Elle sera mise en bas de tous vos mails envoyés depuis le CRM", classe: "moyenne",
      corps: `<ol style="margin:0;padding-left:20px;line-height:1.6">
          <li>« Choisir le dossier », puis dans la fenêtre Windows, collez dans la barre d'adresse : <code>${DOSSIER_SIGNATURES}</code> et Entrée.</li>
          <li>Cliquez « Sélectionner un dossier » (et « Importer » si le navigateur le demande), puis choisissez votre signature.</li></ol>
        <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn principal" data-a="dossier">${icone("dossier")} Choisir le dossier</button>
          <button class="btn" data-a="copier">${icone("copier")} Copier l'adresse du dossier</button></div>
        <details><summary style="cursor:pointer;color:var(--muted)">Autres moyens</summary>
          <div style="color:var(--muted);margin:6px 0">Fichier de la signature (.htm) choisi à la main, ou signature reprise de vos derniers mails envoyés (nouvel Outlook, qui ne garde pas de fichier sur le PC).</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap"><label class="btn">Choisir le fichier .htm<input type="file" accept=".htm,.html" multiple hidden name="sig-fichier"></label>
            <button class="btn" data-a="envoyes">${icone("mail")} Depuis mes mails envoyés</button></div></details>
        <div class="etat-sig" style="color:var(--muted)"></div>` });
    let rendu = false;
    const finir = (html) => { if (rendu) return; rendu = true; f.fermer(); fin(html); };
    const garder = async (liste) => {
      if (!liste.length) return toast(`Aucune signature dans ce dossier : choisissez ${DOSSIER_SIGNATURES}.`, { erreur: true, duree: 8000 });
      const choisie = liste.length === 1 ? liste[0] : await choisirSignature(liste);
      if (!choisie) return;
      if (await proposerSignature(choisie.html)) finir(S.signature);
    };
    $('[data-a="copier"]', f).onclick = async () => {
      try { await navigator.clipboard.writeText(DOSSIER_SIGNATURES); toast("Adresse copiée : collez-la dans la fenêtre du navigateur."); } catch { /* sans presse-papiers */ }
    };
    $('[data-a="dossier"]', f).onclick = async () => garder(await choisirDossierSignatures());
    $('[name="sig-fichier"]', f).onchange = async (ev) => { const l = await signaturesDesFichiers(ev.target.files); ev.target.value = ""; garder(l); };
    $('[data-a="envoyes"]', f).onclick = async (ev) => {
      const b = ev.currentTarget; b.disabled = true;
      $(".etat-sig", f).textContent = "Lecture de vos derniers mails envoyés…";
      try { const r = await api("POST", "/api/signature/outlook"); await garder([{ nom: "Signature de vos mails envoyés", html: r.html, defaut: true }]); }
      catch (e) { toast(e.message, { erreur: true, duree: 8000 }); }
      $(".etat-sig", f).textContent = ""; b.disabled = false;
    };
    const obs = new MutationObserver(() => { if (!f.isConnected) { obs.disconnect(); if (!rendu) { rendu = true; fin(null); } } });
    obs.observe($("#couche-modales"), { childList: true });
  });
}

/** Signatures d'Outlook de ce PC : une seule → elle ; plusieurs → la personne choisit. Puis : « la garder par défaut ? ». */
async function signatureOutlook(demander = true) {
  let liste = [];
  try { liste = (await api("GET", "/api/signature/outlook-locales")).signatures; } catch { return null; }
  if (!liste.length) {  // autre PC, ou CRM en ligne : proposé une fois, la personne choisit son dossier de signatures
    if (demander && !S.signatureProposee) {
      S.signatureProposee = true;
      toast("Mettre votre signature Outlook dans les mails du CRM ?", { duree: 12000, action: "Reprendre ma signature",
        auClic: async () => { const h = await fenetreSignatureOutlook(); if (h) S.signature = h; } });
    }
    return null;
  }
  const choisie = liste.length === 1 ? liste[0] : await choisirSignature(liste);
  if (!choisie) return null;
  if (demander) await proposerSignature(choisie.html);
  return choisie.html;
}

function choisirSignature(liste) {
  return new Promise((fin) => {
    const f = fenetre({ titre: "Quelle signature Outlook ?", sous: "Vous en avez plusieurs dans Outlook : choisissez celle des mails envoyés depuis le CRM.", classe: "moyenne",
      corps: `<div class="choix-signatures">${liste.map((s, i) => `<button class="choix-signature" data-i="${i}"><span class="cs-nom">${echap(s.nom)}${s.defaut
        ? ' <span class="pastille p-vert">par défaut dans Outlook</span>' : ""}</span><div class="cs-apercu">${s.html}</div></button>`).join("")}</div>` });
    let rendu = false;
    $$("[data-i]", f).forEach((b) => b.onclick = () => { rendu = true; f.fermer(); fin(liste[+b.dataset.i]); });
    const obs = new MutationObserver(() => { if (!f.isConnected) { obs.disconnect(); if (!rendu) fin(null); } });
    obs.observe($("#couche-modales"), { childList: true });
  });
}

/** « Garder cette signature et en faire celle par défaut ? » : oui → enregistrée ; non → seulement pour cette fois. */
function proposerSignature(html) {
  return new Promise((fin) => {
    const f = fenetre({ titre: "Garder cette signature ?", sous: "Elle sera mise en bas de tous vos mails envoyés depuis le CRM. Modifiable dans Paramètres.", classe: "moyenne",
      corps: `<div class="cs-apercu grand">${html}</div>`,
      pied: '<button class="btn fantome" data-a="non">Seulement pour ce mail</button><button class="btn principal" data-a="oui">Oui, en faire ma signature par défaut</button>' });
    let rendu = false;
    $('[data-a="non"]', f).onclick = () => { rendu = true; f.fermer(); fin(false); };
    $('[data-a="oui"]', f).onclick = async () => {
      rendu = true;
      try { S.signature = (await api("POST", "/api/signature", { html })).html; toast("Signature enregistrée par défaut."); } catch (e) { signalerErreur(e); }
      f.fermer(); fin(true);
    };
    const obs = new MutationObserver(() => { if (!f.isConnected) { obs.disconnect(); if (!rendu) fin(false); } });
    obs.observe($("#couche-modales"), { childList: true });
  });
}

/** Rédaction : réponse (en bas de la conversation) ou nouveau mail ; destinataires et lettres de mission en pastilles.
 *  o (facultatif) : mail préparé ailleurs { a, objet, html, lettres, url, apres, annuler }. */
async function composer(zone, p, fil, o = {}) {
  const lecture = $(".mx-lecture", zone);
  const contacts = (p.contacts || []).filter((c) => c.email);
  const dernier = fil?.mails[fil.mails.length - 1];
  const aDefaut = o.a || (fil ? [dernier.entrant ? dernier.de.adresse : (dernier.a[0] || {}).adresse].filter(Boolean) : contacts.slice(0, 1).map((c) => c.email));
  const adresses = [...new Set([...contacts.map((c) => c.email), ...aDefaut])];
  let lettresP = [];
  try { lettresP = (await api("GET", "/api/lettres")).lettres.filter((l) => l.dossier.ref === p.id && l.pdf); } catch { /* facultatif */ }
  const signature = await maSignature();
  const nomContact = (a) => { const c = contacts.find((x) => x.email === a); return c ? [c.prenom, c.nom].filter(Boolean).join(" ") || a : a; };
  const f = el(`<div class="mx-composer ${fil ? "" : "plein"}">
      ${fil ? "" : `<header class="mx-tete"><h3>Nouveau mail</h3><div class="mx-gens"><span>${echap(p.denomination)}</span></div></header>`}
      <div class="mx-champs">
        <div class="mx-ligne"><span>À</span><div class="mx-pastilles">${adresses.map((a) => `<button class="mx-pastille ${aDefaut.includes(a) ? "on" : ""}" data-dest="${echap(a)}" title="${echap(a)}">${echap(nomContact(a))}</button>`).join("")}</div></div>
        ${fil ? "" : `<div class="mx-ligne"><span>Objet</span><input name="objet" placeholder="Objet du mail" value="${echap(o.objet || "")}"></div>`}
      </div>
      <div class="mx-editeur"></div>
      ${lettresP.length ? `<div class="mx-joindre"><span>${icone("livrables")} Joindre</span>${lettresP.map((l) => `<button class="mx-pastille ${(o.lettres || []).includes(l.id) ? "on" : ""}" data-lettre="${l.id}">${echap(l.libelle)}.pdf</button>`).join("")}</div>` : ""}
      <footer class="mx-pied">${o.url || p._avec ? "" : '<button class="btn fantome petit" data-a="relance">Texte de relance</button>'}
        ${S.signaturePerso === false ? `<button class="btn fantome petit" data-a="sig-outlook-mail" title="Votre mail part avec une signature simple : reprenez votre signature Outlook (avec le logo)">${icone("dossier")} Reprendre ma signature Outlook</button>` : ""}<span class="espace"></span>
        <button class="btn fantome petit" data-a="annuler">Annuler</button>
        <button class="btn principal" data-a="envoyer">Envoyer <kbd>Ctrl ↵</kbd></button></footer></div>`);
  if (fil) { $(".mx-reponse", lecture).replaceWith(f); f.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: "cubic-bezier(.33,1,.68,1)" }); }
  else { lecture.innerHTML = ""; lecture.append(f); }
  const ed = editeurTexte(`${o.html || "<p><br></p>"}<p><br></p>${signature ? `<div class="signature-crm">${signature}</div>` : ""}`,
    fil ? `Votre réponse à ${correspondant(fil)}…` : "Votre message…");
  $(".mx-editeur", f).append(ed.el);
  const zoneTexte = ed.zone;
  (fil || o.objet ? zoneTexte : $('[name="objet"]', f)).focus();
  $$(".mx-pastille", f).forEach((b) => b.onclick = () => b.classList.toggle("on"));
  $('[data-a="sig-outlook-mail"]', f)?.addEventListener("click", async (ev) => {
    const b = ev.currentTarget;
    const h = await fenetreSignatureOutlook();
    if (!h) return;
    S.signaturePerso = true;
    const sig = $(".signature-crm", zoneTexte);
    if (sig) sig.innerHTML = h; else zoneTexte.insertAdjacentHTML("beforeend", `<div class="signature-crm">${h}</div>`);
    b.remove(); toast("Signature Outlook reprise : elle est dans ce mail et dans les suivants.");
  });
  $('[data-a="annuler"]', f).onclick = () => (o.annuler ? o.annuler() : fil ? lireFil(zone, p, fil) : ongletEchanges(zone, p));
  $('[data-a="relance"]', f)?.addEventListener("click", async () => {
    const m = await api("GET", `/api/prospects/${p.id}/mail-relance`);
    ed.debut(enParagraphes(m.texte)); const ob = $('[name="objet"]', f); if (ob && !ob.value) ob.value = m.objet; zoneTexte.focus();
  });
  const envoyer = async () => {
    const b = $('[data-a="envoyer"]', f);
    const corpsEnvoi = { a: $$("[data-dest].on", f).map((x) => x.dataset.dest), objet: $('[name="objet"]', f)?.value || "",
      html: ed.html(), texte: ed.texte(), lettres: $$("[data-lettre].on", f).map((x) => x.dataset.lettre), repondre_a: dernier?.id, avec: p._avec || "" };
    if (!corpsEnvoi.a.length) return toast("Choisissez au moins un destinataire.", { erreur: true });
    if (!corpsEnvoi.texte) return zoneTexte.focus();
    try {
      b.disabled = true; b.textContent = "Envoi…";
      const r = await api("POST", o.url || `/api/prospects/${p.id}/mails`, corpsEnvoi);
      if (o.apres) { toast("Mail envoyé."); return o.apres(r); }
      await charger();
      toast(r.prochaine ? `Mail envoyé · prochaine relance le ${dateFr(r.prochaine, true)}.` : "Mail envoyé.");
      if (S.page === "pipeline") remplirColonnes();
      const fiche = $(".fenetre[data-fiche]");
      ongletEchanges(zone, p, true, fil?.id);
      if (fiche) remplirFiche(fiche);  // onglet « Ancien cabinet » : étapes à jour (lettre envoyée)
    } catch (e) {
      b.disabled = false; b.innerHTML = "Envoyer <kbd>Ctrl ↵</kbd>";
      toast(e.champs ? Object.values(e.champs)[0] : e.message, { erreur: true });
    }
  };
  $('[data-a="envoyer"]', f).onclick = envoyer;
  f.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); envoyer(); } });
}

// ---------- Annuler / rétablir ----------
async function annuler() { await defaire("/api/annuler"); }
async function retablir() { await defaire("/api/retablir"); }
async function defaire(url) {
  try {
    const r = await api("POST", url);
    await charger(); S.clients = null; S.onb = null;
    toast(r.libelle);
    rafraichirPage(); lireTableau();
    if (S.page === "onboarding") rendre(false);
    if (S.page === "clients") { await chargerClients(); rendre(false); }
  } catch (e) { signalerErreur(e); }
}
addEventListener("keydown", (e) => {
  if (!S.moi || !(e.ctrlKey || e.metaKey) || e.target.closest("input, textarea, select, [contenteditable]") || e.target.isContentEditable) return;  // dans un texte : Ctrl+Z du texte
  if (e.key.toLowerCase() === "z" && !e.shiftKey) { e.preventDefault(); annuler(); }
  if (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey)) { e.preventDefault(); retablir(); }
});

// ---------- Nouveaux mails des prospects : pastille sur la carte, compteur sur Pipeline, message à l'arrivée ----------
function majBadgeRail() {
  const boutons = $$('#gauche [data-page="pipeline"]');  // l'entrée Pipeline du menu
  if (!boutons.length) return;
  const n = Object.values(S.nonLus).reduce((t, x) => t + x.non_lus, 0);
  for (const b of boutons) {
    let pastille = $(".rail-compte", b);
    if (!pastille) { pastille = el('<span class="rail-compte"></span>'); b.append(pastille); }
    pastille.textContent = n > 99 ? "99+" : n;
    pastille.classList.toggle("cache", !n);
  }
  majTitre();
}

let verificationEnCours = null;
async function verifierMessages(frais = false) {
  if (!S.moi || !S.etat) return;
  if (verificationEnCours) return verificationEnCours;
  verificationEnCours = (async () => {
    let r;
    try { r = await api("GET", "/api/outlook/nouveaux" + (frais ? "?frais=1" : "")); } catch { return; }
    if (!r.connecte) { S.nonLus = {}; S.mailsVus = new Set(); majBadgeRail(); return; }
    const avant = JSON.stringify(S.nonLus);
    S.nonLus = r.prospects || {};
    const premiere = S.mailsVus === null;
    const vus = S.mailsVus || new Set();
    const arrivees = [];
    for (const [pid, x] of Object.entries(S.nonLus)) for (const id of x.ids) if (!vus.has(id)) { vus.add(id); arrivees.push(pid); }
    S.mailsVus = vus;
    if (!premiere && arrivees.length) {
      const pid = arrivees[arrivees.length - 1], x = S.nonLus[pid];
      const p = S.etat.prospects.find((q) => q.id === pid);
      const texte = `Nouveau message de ${x.de}${p ? ` · ${p.denomination}` : ""} : « ${x.objet} »`;
      toast(texte, { action: "Ouvrir", auClic: () => { if (S.page !== "pipeline") aller("pipeline"); ouvrirFiche(pid, "echanges"); }, duree: 9000 });
      if (document.hidden && "Notification" in window && Notification.permission === "granted") {
        try { const n = new Notification("CRM Cabinet", { body: texte, icon: "/logo.svg", tag: "crm-" + pid }); n.onclick = () => { focus(); ouvrirFiche(pid, "echanges"); n.close(); }; } catch { /* sans notification */ }
      }
    }
    majBadgeRail();
    $$(".fenetre[data-fiche]").forEach(majCompteFiche);
    if (JSON.stringify(S.nonLus) !== avant && S.page === "pipeline" && !S.geste) remplirColonnes();
  })();
  try { await verificationEnCours; } finally { verificationEnCours = null; }
}
setInterval(() => { if (!document.hidden || ("Notification" in window && Notification.permission === "granted")) verifierMessages(); }, 45000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) verifierMessages(); });

// ---------- Mises à jour d'un collègue : relecture discrète toutes les 8 secondes ----------
setInterval(async () => {
  if (!S.moi || !S.etat || S.geste || document.hidden) return;
  try {
    const { version } = await api("GET", "/api/version");
    if (version === S.etat.version) return;
    await charger(); S.clients = null;
    if (S.page === "pipeline") remplirColonnes();  // la fiche ouverte n'est pas redessinée : une saisie en cours n'est jamais perdue
    majAnnuler();
  } catch { /* hors ligne un instant : on réessaiera */ }
}, 8000);

// ---------- Démarrage ----------
async function demarrer() {
  await charger();
  reprendreAdresseVisee();  // connexion faite depuis une adresse profonde : on y retourne
  const adresse = lireAdresse() || { page: "tableau" };
  etatDepuisAdresse(adresse);
  construireCoque();
  majRail();
  NAV.remplacer = true;  // l'adresse demandée est déjà dans l'historique (/ ou /parametres : complétée)
  rendre(true);
  if (adresse.fiche) { NAV.remplacer = true; ouvrirFicheAdresse(adresse); }
  majAnnuler();
  if (RETOUR_MICROSOFT && !demarrer.retourFait) { demarrer.retourFait = true; terminerRetourMicrosoft(); }
  if (RETOUR_PENNYLANE) {
    const r = RETOUR_PENNYLANE;
    RETOUR_PENNYLANE = null;
    toast(MESSAGES_PENNYLANE[r] || MESSAGES_PENNYLANE.erreur, { erreur: r !== "ok", duree: 8000 });
  }
  if (RETOUR_CONNEXION) {
    const r = RETOUR_CONNEXION;
    RETOUR_CONNEXION = null;
    if (r === "lie") toast("Compte Microsoft lié : vous pourrez vous connecter avec Microsoft.");
    else toast(MESSAGES_MICROSOFT[r] || MESSAGES_MICROSOFT.erreur, { erreur: true, duree: 9000 });
    S.paramSection = "securite"; NAV.remplacer = true; aller("parametres");
  }
  verifierMessages();
}
let RETOUR_PENNYLANE = (() => {  // /?pennylane=ok|refuse|expire|inscription|erreur : retour de « Connecter Pennylane »
  const r = new URLSearchParams(location.search).get("pennylane");
  if (r) history.replaceState(null, "", "/");
  return r;
})();
const MESSAGES_PENNYLANE = {
  ok: "Pennylane connecté au CRM : « Mettre à jour les infos » lit maintenant les fiches directement dans Pennylane.",
  refuse: "Accès refusé dans Pennylane : rien n'a changé.",
  expire: "La connexion à Pennylane a expiré : recommencez (Paramètres › Pennylane).",
  inscription: "Pennylane n'a pas accepté d'enregistrer CRM Cabinet : « Mettre à jour les infos » reste sur l'ancienne méthode (Claude).",
  erreur: "Pennylane n'a pas pu confirmer la connexion : réessayez.",
};
const RETOUR_MICROSOFT = (() => {  // retour de la page Microsoft sur le CRM : gardé, puis l'adresse est nettoyée
  const q = new URLSearchParams(location.search);
  if (!q.get("state") || !(q.get("code") || q.get("error"))) return null;
  const adresse = location.href;
  history.replaceState(null, "", "/");
  return adresse;
})();

async function terminerRetourMicrosoft() {
  try {
    const r = await api("POST", "/api/outlook/connexion/retour", { adresse: RETOUR_MICROSOFT });
    toast(`Boîte connectée : ${r.adresse}`);
  } catch (e) { if (e.message !== "401") toast(e.message, { erreur: true, duree: 9000 }); }
  S.paramSection = "messagerie"; NAV.remplacer = true; aller("parametres");
}

// ---------- Signature électronique : JeSignExpert, par une extension de navigateur (non publiée ici ; suivi côté CRM : src/jesignexpert.php) ----------
const JSE_EXTRANET = "https://extranet.jesignexpert.com/extranet";
const INTERROMPRE = `<button class="btn petit fantome" data-a="interrompre" title="Mettre en pause : l'extension ne l'envoie plus et ne la suit plus">Interrompre</button>`;

/** Dans la ligne d'une lettre (Lettres de mission) : le bouton « Signature électronique », puis l'état de l'envoi JeSignExpert. */
function rendreJse(e, zone) {
  if (!zone) return;
  const j = e.jse;
  const quand = (iso) => (iso ? dateFr(iso.slice(0, 10)) : "");
  const lien = j?.lien || JSE_EXTRANET;
  let html = "";
  if (!j) {
    html = `<button class="btn petit" data-a="jse" ${e.pdf ? "" : 'disabled title="Créez d’abord le PDF"'} title="Faire signer électroniquement (JeSignExpert, par l'extension de navigateur)">Signature électronique</button>`;
  } else if (j.etat === "a_envoyer") {
    html = `<span class="pastille p-orange" title="L'extension l'enverra à la prochaine ouverture de JeSignExpert">À envoyer · JeSignExpert</span>
      <a class="btn petit" href="${lien}" target="_blank" rel="noopener">Ouvrir JeSignExpert</a>${INTERROMPRE}`;
  } else if (j.etat === "preparee") {
    html = `<span class="pastille p-bleu" title="Lettre et signataire déposés dans JeSignExpert : reste le clic « Envoyer » sur l'extranet">Préparée · à envoyer sur JeSignExpert</span>
      <a class="btn petit" href="${lien}" target="_blank" rel="noopener">Finir l'envoi</a>${INTERROMPRE}`;
  } else if (j.etat === "envoyee") {
    const signeeLaBas = ["finished", "signed", "completed"].includes(j.statut_jse || "");
    html = signeeLaBas
      ? `<span class="pastille p-vert" title="Signée dans JeSignExpert ; l'extension n'a pas pu rapatrier le PDF">Signée · PDF à récupérer</span>
         <button class="btn petit" data-a="deposer" title="Déposer ici le PDF signé (ou le zip) téléchargé de JeSignExpert">Déposer le PDF signé</button>`
      : `<span class="pastille p-bleu" title="${echap(j.verifie_le ? "Statut relu le " + instantFr(j.verifie_le) : "")}">En signature depuis le ${quand(j.envoyee_le)}</span>
         <a class="btn petit" href="${lien}" target="_blank" rel="noopener">Suivre</a>${INTERROMPRE}`;
  } else if (j.etat === "signee") {
    html = `<span class="pastille p-vert">Signée le ${quand(j.signee_le)}</span>
      ${j.signe ? `<a class="btn petit" href="/api/lettres/${e.id}/signe.pdf?voir=1" target="_blank" rel="noopener">PDF signé</a>` : ""}
      ${j.preuve ? `<a class="btn petit fantome" href="/api/lettres/${e.id}/preuve.pdf" title="Dossier de preuve JeSignExpert">Preuve</a>` : ""}
      ${j.rangement ? `<small class="aide" title="${echap((j.rangement.fichiers || []).join(", "))}">SharePoint › ${echap(j.rangement.dossier)}</small>`
        : `<button class="btn petit" data-a="ranger" title="${echap(j.rangement_erreur || "Ranger dans SharePoint › Lettres de mission")}">⚠ Ranger dans SharePoint</button>`}`;
  } else if (["refusee", "annulee", "expiree", "erreur"].includes(j.etat)) {
    html = `<span class="pastille p-rouge" title="${echap(j.erreur || "")}">${echap(j.libelle)}</span>
      <button class="btn petit" data-a="jse">Renvoyer</button>${j.etat === "erreur" ? INTERROMPRE : ""}`;
  } else if (j.etat === "interrompue") {
    html = `<span class="pastille p-gris" title="${echap(j.interrompue_le ? `Le ${instantFr(j.interrompue_le)} · ${j.interrompue_par || ""}` : "")}">Interrompue</span>
      ${j.a_annuler ? `<a class="btn petit" href="${lien}" target="_blank" rel="noopener" title="L'extension n'annule rien d'elle-même">Pensez à annuler l'envoi dans JeSignExpert</a>` : ""}
      <button class="btn petit" data-a="reprendre">Reprendre</button>`;
  }
  zone.innerHTML = html;
  $('[data-a="jse"]', zone)?.addEventListener("click", () => fenetreSignatureJse(e));
  for (const quoi of ["interrompre", "reprendre"]) {
    $(`[data-a="${quoi}"]`, zone)?.addEventListener("click", async () => {
      try { await api("POST", `/api/lettres/${e.id}/jesignexpert/${quoi}`, {}); rendre(false); } catch (err) { signalerErreur(err); }
    });
  }
  $('[data-a="ranger"]', zone)?.addEventListener("click", async (ev) => {
    ev.currentTarget.disabled = true; ev.currentTarget.textContent = "Rangement…";
    try { const r = await api("POST", `/api/lettres/${e.id}/jesignexpert/ranger`, {}); toast(`Rangée dans SharePoint › ${r.lettre.jse.rangement.dossier}.`); }
    catch (err) { toast(err.message, { erreur: true, duree: 9000, action: "Paramètres", auClic: () => { S.paramSection = "messagerie"; aller("parametres"); } }); }
    rendre(false);
  });
  $('[data-a="deposer"]', zone)?.addEventListener("click", () => deposerPdfSigne(e));
}

/** Choix du signataire, puis la lettre attend l'extension (état « à envoyer »). */
async function fenetreSignatureJse(e) {
  let v = {}, propose = {};
  try { const r = await api("GET", `/api/lettres/${e.id}`); v = r.lettre.valeurs || {}; propose = r.signataire || {}; } catch { /* sans pré-remplissage */ }
  const p = e.dossier.source === "prospect" ? (S.etat.prospects || []).find((x) => x.id === e.dossier.ref) : null;
  // Le signataire est l'interlocuteur choisi pour la lettre ; à défaut (lettre sans destinataire), le représentant légal de la fiche
  const contacts = (v.contacts || []).length ? v.contacts : (p?.contacts || []);
  const c = contacts.find((x) => v.contact_id && x.id === v.contact_id) || contacts.find((x) => propose.email && (x.email || "").toLowerCase() === propose.email.toLowerCase())
    || contacts.find((x) => x.role === "REPRESENTANT_LEGAL") || contacts.find((x) => x.role === "DECLARANT") || contacts[0] || null;
  const s = e.jse?.signataire || { prenom: propose.prenom || c?.prenom || "", nom: propose.nom || c?.nom || "", email: propose.email || c?.email || "",
    telephone: c?.telephone || c?.mobile || c?.portable || "" };
  const f = fenetre({
    titre: "Signature électronique de la lettre de mission",
    sous: `${echap(e.dossier.nom || "")} · ${echap(e.libelle)}. JeSignExpert enverra le lien de signature à cette personne.`,
    corps: `<div class="grille2">${champ("prenom", "Prénom", saisie("prenom", s.prenom))}${champ("nom", "Nom", saisie("nom", s.nom))}</div>
      ${champ("email", "E-mail du signataire", saisie("email", s.email, 'type="email" autocomplete="off"'))}
      ${champ("telephone", "Téléphone mobile (code SMS de signature)", saisie("telephone", s.telephone, 'inputmode="tel" placeholder="06…"'), true)}
      <div class="alerte-info">Ensuite, l'extension de navigateur du cabinet dépose la lettre et le signataire dans JeSignExpert, il ne reste
        que le clic « Envoyer ». La lettre signée revient dans le CRM et dans SharePoint (extension non fournie dans cette version publique).</div>`,
    pied: `<button class="btn fantome" data-a="non">Annuler</button><button class="btn principal" data-a="ok">Mettre en file pour JeSignExpert</button>`,
  });
  $('[data-a="non"]', f).onclick = f.fermer;
  $('[data-a="ok"]', f).onclick = async () => {
    try {
      await api("POST", `/api/lettres/${e.id}/jesignexpert`, valeurs(f));
      f.fermer(); rendre(false);
      toast("Lettre en file : l'extension de navigateur s'en charge à la prochaine ouverture de JeSignExpert.", { duree: 9000, action: "Ouvrir JeSignExpert", auClic: () => window.open(JSE_EXTRANET, "_blank", "noopener") });
    } catch (err) { erreursChamps(f, err.champs); if (!err.champs) toast(err.message, { erreur: true, duree: 9000 }); }
  };
}

/** Secours : le PDF signé (ou le zip « tous les fichiers ») téléchargé à la main depuis JeSignExpert. */
function deposerPdfSigne(e) {
  const inp = el('<input type="file" accept=".pdf,.zip,application/pdf,application/zip" style="display:none">');
  document.body.append(inp);
  inp.onchange = async () => {
    const fichier = inp.files[0]; inp.remove();
    if (!fichier) return;
    const fd = new FormData(); fd.append("fichier", fichier); fd.append("signee_le", S.etat.aujourdhui || "");
    try {
      const r = await fetch(`/api/lettres/${e.id}/jesignexpert/signee`, { method: "POST", credentials: "same-origin", headers: { "X-CRM": "1" }, body: fd });
      const d = r.headers.get("content-type")?.includes("json") ? await r.json() : {};
      if (!r.ok) throw new Error(d.erreur || "Dépôt refusé.");
      toast("Lettre signée enregistrée." + (d.lettre.jse.rangement ? ` Rangée dans SharePoint › ${d.lettre.jse.rangement.dossier}.` : " Reste à la ranger dans SharePoint."));
    } catch (err) { toast(err.message, { erreur: true, duree: 9000 }); }
    rendre(false);
  };
  inp.click();
}

/** Paramètres : compteurs des lettres en signature électronique. */
async function sectionJse(bloc) {
  let etat = null;
  try { etat = await api("GET", "/api/jesignexpert"); } catch { /* pas bloquant */ }
  const n = etat?.compteurs || {};
  const chiffres = [["a_envoyer", "À envoyer"], ["preparee", "Préparées"], ["envoyee", "En signature"], ["signee", "Signées"]];
  bloc.innerHTML = `<div class="p-carte">
    <div class="p-carte-tete"><div><h3>Lettres en signature électronique</h3><p>Envoyées depuis la page Lettres de mission, bouton « Signature électronique ».</p></div>
      <a class="btn petit" href="${JSE_EXTRANET}" target="_blank" rel="noopener">Extranet JeSignExpert ↗</a></div>
    ${etat ? `<div class="p-chiffres">${chiffres.map(([k, l]) => `<div><b>${n[k] || 0}</b><span>${l}</span></div>`).join("")}</div>`
      : '<div class="p-ligne p-vide">Compteurs indisponibles pour l\'instant.</div>'}</div>
    <div class="p-carte">
      <div class="p-carte-tete"><div><h3>Extension de navigateur</h3><p>Dans la version du cabinet, une extension Chrome dépose la lettre et le signataire dans JeSignExpert, suit la signature et ramène le PDF signé dans le CRM et SharePoint.</p>
        ${pPlus("Elle travaille dans l'onglet où la personne est connectée au service de signature : aucun identifiant n'est enregistré. Elle dépend de l'interface interne du service et n'est donc pas publiée dans cette version publique : ici, le PDF signé se dépose à la main (« Déposer le PDF signé »).")}</div></div></div>`;
}

(async () => {
  try { S.moi = await api("GET", "/api/moi"); } catch (e) { if (e.message !== "401") pageConnexion(); return; }
  await demarrer();
})();
