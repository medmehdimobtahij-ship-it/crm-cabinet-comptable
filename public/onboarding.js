/* Questionnaire d'onboarding (page publique, client), rendu façon formulaire conversationnel : une page par section, barre de
   progression fine en haut, questions l'une sous l'autre, « Précédent » / « Suivant » puis « Envoyer » sur la dernière page.
   Fonctionnement inchangé : brouillon gardé sur le serveur à chaque page, pièces déposées dès qu'elles sont choisies (ou glissées),
   contrôles refaits par le serveur à l'envoi. Aucune bibliothèque, aucun script extérieur, aucun style en ligne (CSP stricte). */
"use strict";
(() => {
  const jeton = (location.pathname.match(/^\/onboarding\/([0-9a-f]{48})$/) || [])[1];
  const API = `/api/onboarding/public/${jeton}`;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const echap = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const el = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const racine = $("#racine");
  const ICONE_OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const ICONE_DEPOT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4m0 0-4 4m4-4 4 4"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>';
  const ICONE_RETOUR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>';
  const FORMATS = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";

  let D = null;          // ce que le serveur a envoyé : prénom, nom, questionnaire, brouillon, fichiers
  let reponses = {};     // réponses texte (toutes les sections)
  let fichiers = [];     // pièces déjà reçues par le serveur
  let etape = 1;         // 1..n = sections
  let erreursServeur = {};
  let reprise = false;

  function toast(texte, erreur = false) {
    const t = el(`<div class="toast ${erreur ? "erreur" : ""}">${echap(texte)}</div>`);
    $("#toasts").append(t);
    setTimeout(() => { t.classList.add("part"); setTimeout(() => t.remove(), 300); }, erreur ? 6000 : 3200);
  }

  async function api(methode, chemin = "", corps, formData) {
    let r;
    try {
      r = await fetch(API + chemin, { method: methode, credentials: "omit", cache: "no-store",
        headers: formData ? {} : { "Content-Type": "application/json" }, body: formData || (corps === undefined ? undefined : JSON.stringify(corps)) });
    } catch { throw new Error("Pas de connexion : vérifiez votre réseau puis réessayez."); }
    const d = r.headers.get("content-type")?.includes("json") ? await r.json() : {};
    if (!r.ok) { const e = new Error(d.erreur || "Une erreur est survenue : réessayez."); e.champs = d.champs; e.statut = r.status; throw e; }
    return d;
  }

  const sections = () => D.questionnaire.sections;
  const fichiersDe = (id) => fichiers.filter((f) => f.champ === id);
  const taille = (o) => o < 1024 * 1024 ? `${Math.max(1, Math.round(o / 1024))} Ko` : `${(o / 1048576).toFixed(1).replace(".", ",")} Mo`;
  const dateFr = (iso) => iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : iso || "";

  /** Numéro de sécurité sociale : 13 caractères (2A / 2B pour la Corse) + clé = 97 - (numéro mod 97). Mêmes règles que le serveur. */
  const nirNormal = (v) => String(v || "").replace(/[\s.\-_/]+/g, "").toUpperCase();
  function nirErreur(v) {
    const m = nirNormal(v).match(/^([1-478]\d{4}(?:\d{2}|2A|2B)\d{6})(\d{2})$/);
    if (!m) return "Numéro de sécurité sociale : 15 caractères (13 chiffres et la clé à 2 chiffres).";
    const corps = m[1].slice(0, 5) + ({ "2A": "19", "2B": "18" }[m[1].slice(5, 7)] || m[1].slice(5, 7)) + m[1].slice(7);
    let reste = 0;
    for (const c of corps) reste = (reste * 10 + +c) % 97;
    return 97 - reste === +m[2] ? "" : "Numéro de sécurité sociale : la clé ne correspond pas, vérifiez le numéro.";
  }
  /** « 1 85 05 78 006 084 36 », comme sur la carte Vitale. */
  const nirAffiche = (v) => { const n = nirNormal(v); return [n.slice(0, 1), n.slice(1, 3), n.slice(3, 5), n.slice(5, 7), n.slice(7, 10), n.slice(10, 13), n.slice(13, 15)].filter(Boolean).join(" "); };

  /** Ce qui manque dans une section (mêmes règles que le serveur). */
  function erreursSection(s) {
    const e = {};
    for (const c of s.champs) {
      const v = (reponses[c.id] || "").trim();
      if (c.type === "fichier") { if (c.obligatoire && !fichiersDe(c.id).length) e[c.id] = "Déposez ce document."; continue; }
      if (c.obligatoire && !v) e[c.id] = "Ce champ est obligatoire.";
      else if (v && c.type === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) e[c.id] = "Adresse e-mail invalide.";
      else if (v && c.type === "telephone" && (v.match(/\d/g) || []).length < 9) e[c.id] = "Numéro de téléphone incomplet.";
      else if (v && c.type === "nir" && nirErreur(v)) e[c.id] = nirErreur(v);
    }
    return e;
  }

  function progression() {
    const n = sections().length;
    const barre = $(".barre-haut > i");
    if (barre) barre.style.width = `${Math.round(((D.statut === "recu" ? n : etape - 1) / n) * 100)}%`;  // CSSOM : permis par la CSP
    $(".barre-haut")?.setAttribute("aria-valuenow", String(D.statut === "recu" ? n : etape - 1));
  }

  function rendre() {
    racine.innerHTML = "";
    const vue = D.statut === "recu" ? vueMerci(D.recu_le) : vueSection(sections()[etape - 1]);
    racine.append(vue);
    vue.classList.add("entree");
    progression();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  const requis = (c) => c.obligatoire ? '<span class="requis" aria-hidden="true">*</span>' : "";

  function champHtml(c) {
    const v = reponses[c.id] || "";
    const id = `c-${echap(c.id)}`;
    const aide = c.aide ? `<div class="aide" id="a-${echap(c.id)}">${echap(c.aide)}</div>` : "";
    const decrit = c.aide ? `aria-describedby="a-${echap(c.id)}"` : "";
    const req = c.obligatoire ? 'aria-required="true"' : "";
    if (c.type === "choix") {
      return `<div class="champ" data-id="${echap(c.id)}"><div class="libelle" id="l-${echap(c.id)}">${echap(c.libelle)}${requis(c)}</div>${aide}
        <div class="choix ${c.options.length === 2 ? "deux" : ""}" role="radiogroup" aria-labelledby="l-${echap(c.id)}" ${decrit} ${req}>
        ${c.options.map((o) => `<label class="option"><input type="radio" name="${echap(c.id)}" value="${echap(o)}" ${o === v ? "checked" : ""}><span class="rond"></span><span>${echap(o)}</span></label>`).join("")}</div></div>`;
    }
    if (c.type === "fichier") {
      const recus = fichiersDe(c.id);
      return `<div class="champ" data-id="${echap(c.id)}"><div class="libelle" id="l-${echap(c.id)}">${echap(c.libelle)}${requis(c)}</div>${aide}
        <div class="depot" data-champ="${echap(c.id)}">
          ${recus.length ? `<div class="fichiers">${recus.map((f) => `<div class="fichier">${ICONE_OK}<span>${echap(f.nom)}</span><small>${taille(f.taille)}</small></div>`).join("")}</div>` : ""}
          <label class="zone">${ICONE_DEPOT}<b>${recus.length ? "Ajouter un autre fichier" : "Cliquez ou glissez un fichier"}</b><small>PDF, JPG ou PNG · 15 Mo au plus${recus.length ? " · un fichier déposé ne peut plus être retiré" : ""}</small>
            <input type="file" name="f-${echap(c.id)}" accept="${FORMATS}" aria-labelledby="l-${echap(c.id)}" ${decrit}></label></div></div>`;
    }
    const type = { email: "email", telephone: "tel", date: "date" }[c.type] || "text";
    const attrs = { email: 'autocomplete="email" inputmode="email"', telephone: 'autocomplete="tel" inputmode="tel"', date: "",
      nir: 'autocomplete="off" spellcheck="false" autocapitalize="characters" maxlength="21" placeholder="ex. 1 85 05 78 006 084 36"' }[c.type]
      ?? ({ prenom: 'autocomplete="given-name"', nom: 'autocomplete="family-name"', adresse: 'autocomplete="address-line1"', ville: 'autocomplete="address-level2"',
        cp: 'autocomplete="postal-code" inputmode="numeric"', cp_naissance: 'inputmode="numeric"', cp_siege: 'inputmode="numeric"', siren: 'inputmode="numeric"',
        pays_naissance: 'autocomplete="country-name"', nationalite: 'autocomplete="off"' }[c.id] || "");
    const valeur = c.type === "nir" ? nirAffiche(v) : v;
    return `<div class="champ" data-id="${echap(c.id)}"><label for="${id}">${echap(c.libelle)}${requis(c)}</label>${aide}
      <input id="${id}" name="${echap(c.id)}" class="saisie ${c.type === "nir" ? "nir" : ""}" type="${type}" value="${echap(valeur)}" maxlength="300" ${attrs} ${decrit} ${req}></div>`;
  }

  function vueSection(s) {
    const n = sections().length, derniere = etape === n;
    const tete = etape === 1
      ? `<div class="tete"><img class="logo" src="/logo.svg" alt="${echap(D.cabinet)}"><h1>Onboarding</h1>
          <p>Merci de compléter ce questionnaire afin de finaliser votre intégration au sein du cabinet ${echap(D.cabinet)}.</p>
          ${reprise ? '<p class="muted">Vos réponses précédentes sont enregistrées : vous pouvez reprendre là où vous en étiez.</p>' : ""}</div>`
      : `<div class="tete"><h2>${echap(s.titre)}</h2>${s.intro ? `<p class="muted">${echap(s.intro)}</p>` : ""}</div>`;
    const v = el(`<form class="page" novalidate>${tete}
      ${s.champs.map(champHtml).join("")}
      <input class="hp" name="site" tabindex="-1" autocomplete="off" aria-hidden="true">
      <div class="actions">${etape > 1 ? `<button type="button" class="btn discret" data-a="retour">${ICONE_RETOUR}Précédent</button>` : ""}
        <button type="submit" class="btn principal">${derniere ? "Envoyer" : "Suivant"}</button></div>
      <p class="pied">Page ${etape} sur ${n} · vos réponses sont enregistrées à chaque page${D.expire_le ? `, lien valable jusqu’au ${dateFr(D.expire_le)}` : ""}.</p></form>`);
    $$("input.saisie[name]", v).forEach((x) => { x.oninput = x.onchange = () => { reponses[x.name] = x.value; effacerErreur(x.closest(".champ")); }; });
    $$('input[type="radio"]', v).forEach((x) => { x.onchange = () => { reponses[x.name] = x.value; effacerErreur(x.closest(".champ")); }; });
    $$("input.saisie.nir", v).forEach((x) => {
      x.oninput = () => { reponses[x.name] = nirNormal(x.value); effacerErreur(x.closest(".champ")); };
      x.onblur = () => { if (x.value.trim()) { x.value = nirAffiche(x.value); const m = nirErreur(x.value); if (m) montrerErreurs(v, { [x.name]: m }, false); } };
    });
    $$(".depot", v).forEach(brancherDepot);
    const erreurs = Object.fromEntries(Object.entries(erreursServeur).filter(([id]) => s.champs.some((c) => c.id === id)));
    if (Object.keys(erreurs).length) setTimeout(() => montrerErreurs(v, erreurs), 0);
    erreursServeur = {};
    $('[data-a="retour"]', v)?.addEventListener("click", async () => { await sauver(etape - 1, true); etape -= 1; rendre(); });
    v.onsubmit = async (ev) => {
      ev.preventDefault();
      const e = erreursSection(s);
      if (Object.keys(e).length) return montrerErreurs(v, e);
      const b = $("[type=submit]", v); b.disabled = true;
      if (derniere) return envoyer(b);
      if (await sauver(etape + 1)) { etape += 1; rendre(); } else b.disabled = false;
    };
    return v;
  }

  function effacerErreur(bloc) {
    if (!bloc) return;
    $(".msg-erreur", bloc)?.remove();
    $$(".erreur", bloc).forEach((x) => x.classList.remove("erreur"));
  }

  function montrerErreurs(v, erreurs, defiler = true) {
    let premier = null;
    for (const [id, msg] of Object.entries(erreurs)) {
      const bloc = $(`.champ[data-id="${CSS.escape(id)}"]`, v);
      if (!bloc) continue;
      effacerErreur(bloc);
      $(".saisie, .choix, .depot", bloc)?.classList.add("erreur");
      bloc.append(el(`<div class="msg-erreur" role="alert">${echap(msg)}</div>`));
      premier ??= bloc;
    }
    if (premier && defiler) { premier.scrollIntoView({ behavior: "smooth", block: "center" }); $("input:not([type=file])", premier)?.focus({ preventScroll: true }); }
  }

  /** Brouillon sur le serveur (toutes les réponses + la page à reprendre). Retourne true si c'est enregistré. */
  async function sauver(prochaine, silencieux = false) {
    try { await api("POST", "/brouillon", { reponses, etape: prochaine, site: $(".hp")?.value || "" }); return true; }
    catch (e) { if (!silencieux) toast(e.message, true); return false; }
  }

  /** Dernière page : tout est revérifié ; s'il manque quelque chose ailleurs, on y retourne. */
  async function envoyer(bouton) {
    const i = sections().findIndex((s) => Object.keys(erreursSection(s)).length);
    if (i >= 0) {
      erreursServeur = erreursSection(sections()[i]);
      await sauver(i + 1, true);
      etape = i + 1; rendre();
      return toast("Des réponses manquent encore sur cette page.", true);
    }
    bouton.textContent = "Envoi…";
    try {
      const r = await api("POST", "/envoyer", { reponses, site: $(".hp")?.value || "" });
      D.statut = "recu"; D.recu_le = r.recu_le; rendre();
    } catch (e) {
      bouton.disabled = false; bouton.textContent = "Envoyer";
      if (e.champs) {
        erreursServeur = e.champs;
        const j = sections().findIndex((s) => s.champs.some((c) => c.id in e.champs));
        etape = j >= 0 ? j + 1 : etape; rendre();
        toast("Des réponses manquent encore.", true);
      } else toast(e.message, true);
    }
  }

  function brancherDepot(depot) {
    const champ = depot.dataset.champ, entree = $("input[type=file]", depot), zone = $(".zone", depot);
    const deposer = async (f) => {
      if (!f || depot.classList.contains("attente")) return;
      if (f.size > 15 * 1024 * 1024) return toast("Fichier trop volumineux : 15 Mo au plus par document.", true);
      if (/\.hei[cf]$/i.test(f.name) || /image\/hei[cf]/i.test(f.type)) {
        return toast("Photo au format HEIC (iPhone) : non lisible par le cabinet. Dans Réglages › Appareil photo › Formats, choisissez « Le plus compatible », reprenez la photo, ou envoyez un PDF.", true);
      }
      if (!/\.(pdf|jpe?g|png)$/i.test(f.name) && !/^(application\/pdf|image\/(jpeg|png))$/.test(f.type)) return toast("Format non accepté : PDF, JPG ou PNG.", true);
      const fd = new FormData();
      fd.append("champ", champ); fd.append("site", $(".hp")?.value || ""); fd.append("fichier", f, f.name);
      depot.classList.add("attente"); $("b", zone).textContent = "Envoi en cours…";
      try {
        const r = await api("POST", "/fichier", undefined, fd);
        fichiers.push(r.fichier);
        const bloc = depot.closest(".champ");
        bloc.outerHTML = champHtml(sections()[etape - 1].champs.find((c) => c.id === champ));
        brancherDepot($(`.depot[data-champ="${CSS.escape(champ)}"]`, racine));
        toast("Document reçu.");
      } catch (e) {
        toast(e.message, true);
        depot.classList.remove("attente"); $("b", zone).textContent = fichiersDe(champ).length ? "Ajouter un autre fichier" : "Cliquez ou glissez un fichier";
      }
    };
    entree.onchange = () => { const f = entree.files[0]; entree.value = ""; deposer(f); };
    zone.ondragover = (ev) => { ev.preventDefault(); depot.classList.add("survol"); };
    zone.ondragleave = () => depot.classList.remove("survol");
    zone.ondrop = (ev) => { ev.preventDefault(); depot.classList.remove("survol"); deposer(ev.dataTransfer?.files?.[0]); };
  }

  function vueMerci(recuLe) {
    return el(`<div class="merci"><span class="coche">${ICONE_OK}</span>
      <h1>Merci${D.prenom ? ` ${echap(D.prenom)}` : ""} !</h1>
      <p>Votre questionnaire a bien été reçu${recuLe ? ` le ${dateFr(recuLe)}` : ""}. Le cabinet ${echap(D.cabinet)} revient vers vous rapidement s’il manque un élément.</p>
      <p class="muted petit">Vous recevez un accusé de réception par e-mail. Ce lien ne permet plus de modifier vos réponses.</p></div>`);
  }

  async function demarrer() {
    if (!jeton) return;
    try {
      D = await api("GET");
      reponses = { ...(D.reponses || {}) };
      fichiers = D.fichiers || [];
      if (D.statut !== "recu") {
        const n = sections().length;
        reprise = D.etape > 1 || Object.keys(reponses).length > 0;
        etape = Math.min(Math.max(1, +D.etape || 1), n);  // un brouillon d'avant la 1.11 pouvait être sur le récapitulatif (n + 1)
        $(".barre-haut")?.setAttribute("aria-valuemax", String(n));
      }
      rendre();
    } catch (e) {
      racine.innerHTML = "";
      racine.append(el(`<div class="carte message"><img class="logo" src="/logo.svg" alt=""><h1>${e.statut === 404 ? "Lien invalide ou expiré" : "Un instant"}</h1><p>${echap(e.message)}</p></div>`));
    }
  }
  demarrer();
})();
