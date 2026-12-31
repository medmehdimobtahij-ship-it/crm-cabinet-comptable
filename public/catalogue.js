// ---------- Onboarding : qualification de la fiche, template du questionnaire avant envoi, catalogue des pièces (onboarding_catalogue.php) ----------
// Chargé après app.js (page.html) : utilise ses outils (api, fenetre, toast, echap, $, $$, el, dateFr, erreursChamps, signalerErreur).
const NIVEAU_CLASSE = { obligatoire: "p-rouge", recommande: "p-bleu", facultatif: "p-gris" };
const NIVEAU_COURT = { obligatoire: "Obligatoire", recommande: "Recommandé", facultatif: "Facultatif" };
const selectQ = (attrs, options, valeur) => `<select class="saisie" ${attrs}>${Object.entries(options).map(([k, l]) => `<option value="${echap(k)}" ${k === valeur ? "selected" : ""}>${echap(l)}</option>`).join("")}</select>`;

/** Bloc « Qualification » d'une fiche (prospect ou client) : les variables qui sélectionnent les pièces du questionnaire,
 *  pré-remplies depuis la fiche, corrigeables. Seules les valeurs qui diffèrent de celles déduites sont enregistrées. */
async function blocQualification(bloc, pid) {
  if (!bloc) return;
  const titre = '<div class="groupe-titre">QUALIFICATION · ONBOARDING</div>';
  bloc.innerHTML = `${titre}<div class="muted">Chargement…</div>`;
  let q;
  try { q = await api("GET", `/api/prospects/${pid}/qualification`); } catch (e) { bloc.innerHTML = `${titre}<div class="alerte">${echap(e.message)}</div>`; return; }
  const saisies = Object.keys(q.saisie);
  const cons = q.conservation;
  bloc.innerHTML = `${titre}
    <div class="muted">Pré-remplie depuis la fiche (forme, missions, origine, registre) ; corrigez ce qui diffère. Elle sélectionne les pièces du questionnaire d’onboarding.</div>
    ${q.forme_fiche && !q.valeurs.forme_juridique ? `<div class="alerte">Forme « ${echap(q.forme_fiche)} » non reconnue : choisissez la forme juridique.</div>` : ""}
    <div class="qualif-grille">${q.variables.map((v) => `<div class="champ"><label>${echap(v.libelle)}${saisies.includes(v.cle) ? ' <span class="facultatif">(corrigée)</span>' : ""}</label>
      ${v.multi ? `<div class="cases-ligne">${Object.entries(v.options).map(([k, l]) => `<label class="case petite"><input type="checkbox" data-q="${v.cle}" value="${echap(k)}" ${(q.valeurs[v.cle] || []).includes(k) ? "checked" : ""}>${echap(l)}</label>`).join("")}</div>`
        : selectQ(`data-q="${v.cle}"`, v.cle === "forme_juridique" ? { "": "Choisir…", ...v.options } : v.options, q.valeurs[v.cle] ?? "")}</div>`).join("")}</div>
    <small class="aide">Pièces d’onboarding conservées ${cons.annees} ans après la fin de la relation${cons.jusqu_au ? ` : jusqu’au ${dateFr(cons.jusqu_au, true)} (client archivé le ${dateFr(cons.fin_relation, true)})` : " (relation en cours)"}.
      Rien n’est supprimé automatiquement. Durée réglable dans Paramètres › Onboarding.</small>
    <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn petit" data-a="enreg-q">Enregistrer la qualification</button>
      ${saisies.length ? '<button class="btn petit fantome" data-a="deduits">Revenir aux valeurs déduites</button>' : ""}</div>`;
  const lire = () => {
    const d = {};
    for (const v of q.variables) d[v.cle] = v.multi ? $$(`[data-q="${v.cle}"]:checked`, bloc).map((x) => x.value) : $(`[data-q="${v.cle}"]`, bloc).value;
    return d;
  };
  $('[data-a="enreg-q"]', bloc).onclick = async () => {
    try { await api("POST", `/api/prospects/${pid}/qualification`, { qualification: lire() }); toast("Qualification enregistrée."); blocQualification(bloc, pid); if (typeof rafraichirPage === "function") rafraichirPage(); }
    catch (e) { signalerErreur(e); }
  };
  $('[data-a="deduits"]', bloc)?.addEventListener("click", async () => {
    try { await api("POST", `/api/prospects/${pid}/qualification`, { defauts: true }); toast("Qualification : valeurs déduites de la fiche."); blocQualification(bloc, pid); } catch (e) { signalerErreur(e); }
  });
}

/** Avant l'envoi du questionnaire : le template généré depuis la qualification, à élaguer, renommer, réordonner, compléter.
 *  Retirer un item obligatoire demande un motif (journalisé). « Continuer » enregistre le template puis appelle `apres` (fenêtre d'envoi). */
async function fenetreTemplateOnboarding(c, apres) {
  let d;
  try { d = await api("GET", `/api/onboarding/${c.pid}/template`); } catch (e) { signalerErreur(e); return; }
  const T = d.template;
  const f = fenetre({ titre: "Questionnaire à envoyer", classe: "large", sous: `${echap(c.nom)} · ${echap(d.resume)} · catalogue ${echap(d.catalogue_version)}`, corps: "",
    pied: `<button class="btn fantome" data-a="non">Annuler</button><span class="muted" data-compte style="margin-right:auto"></span><button class="btn principal" data-a="ok">Continuer vers l’envoi</button>` });
  const corps = $(".f-corps", f);
  const presents = () => new Set(T.sections.flatMap((s) => s.items.map((it) => it.item || it.id)));
  const compter = () => {
    const n = T.sections.reduce((a, s) => a + s.items.filter((it) => it.actif).length, 0);
    $("[data-compte]", f).textContent = `${n} item${n > 1 ? "s" : ""} dans le questionnaire`;
  };
  const ligne = (i, j, it) => `<div class="tpl-item ${it.actif ? "" : "inactif"} ${it.hors_regles ? "hors" : ""}" data-s="${i}" data-c="${j}">
      <label class="case" title="${it.actif ? "Retirer du questionnaire" : "Remettre dans le questionnaire"}"><input type="checkbox" data-k="actif" ${it.actif ? "checked" : ""}></label>
      <div class="tpl-libelle"><input class="saisie" data-k="libelle" value="${echap(it.libelle)}" title="Renommer (libellé vu par le client)">
        <small class="muted">${echap(d.types[it.type] || it.type)}${it.base_legale ? ` · ${echap(it.base_legale)}` : ""}${it.hors_regles ? " · plus proposé par les règles" : ""}${it.manuel ? " · ajouté à la main" : ""}${it.sensible ? " · donnée sensible" : ""}${it.phase === "comptable" ? ` · <span class="pastille p-gris">Pièce comptable</span>${it.hors_phase ? " hors questionnaire par défaut, cochez pour l’ajouter" : ""}` : ""}</small>
        ${it.niveau === "obligatoire" && !it.actif && !it.hors_regles ? `<div class="champ"><input class="saisie" name="${echap(it.id)}" data-k="motif" placeholder="Motif du retrait (obligatoire, journalisé)" value="${echap(it.motif || "")}"></div>` : ""}</div>
      <span class="pastille ${NIVEAU_CLASSE[it.niveau] || "p-gris"}">${NIVEAU_COURT[it.niveau] || it.niveau}</span>
      <div class="onb-ordre"><button class="btn petit fantome" data-monter title="Monter" ${j === 0 ? "disabled" : ""}>↑</button><button class="btn petit fantome" data-descendre title="Descendre" ${j === T.sections[i].items.length - 1 ? "disabled" : ""}>↓</button>
        ${it.manuel ? `<button class="btn petit fantome danger" data-suppr title="Retirer cet ajout">${icone("fermer")}</button>` : ""}</div></div>`;
  const rendre = () => {
    const deja = presents();
    const ajoutables = d.catalogue.items.filter((it) => !deja.has(it.id));
    const parSection = Object.fromEntries(d.catalogue.sections.map((s) => [s.id, s.titre]));
    corps.innerHTML = `
      ${d.forme_manquante ? '<div class="alerte">Forme juridique non renseignée sur la fiche : seuls les items communs à tous sont proposés. Qualifiez la fiche (bloc « Qualification ») puis rouvrez cette fenêtre.</div>'
        : `<div class="muted">Items proposés d’après la qualification de la fiche. Décochez ce qui ne s’applique pas (un item obligatoire demande un motif), renommez, réordonnez, ajoutez. Rien ne part avant « Envoyer ».
          ${d.pieces_comptables ? "Pièces comptables incluses (Paramètres › Onboarding)." : "Pièces comptables décochées par défaut : cochez celles à demander dès maintenant (Paramètres › Onboarding pour les inclure toujours)."}</div>`}
      ${d.diff && (d.diff.ajouts.length || d.diff.retraits.length) ? `<div class="alerte-info"><b>Requalification</b> : ${d.diff.ajouts.length ? `ajouté${d.diff.ajouts.length > 1 ? "s" : ""} : ${d.diff.ajouts.map(echap).join(", ")}` : ""}${d.diff.ajouts.length && d.diff.retraits.length ? " · " : ""}${d.diff.retraits.length ? `retiré${d.diff.retraits.length > 1 ? "s" : ""} : ${d.diff.retraits.map(echap).join(", ")}` : ""}. Vos choix précédents sont gardés.</div>` : ""}
      ${T.sections.map((s, i) => `<div class="onb-section tpl-section" data-s="${i}">
        <div class="onb-section-tete"><input class="saisie" data-k="titre" data-s="${i}" value="${echap(s.titre)}" title="Titre de la page vue par le client"><span class="muted">${s.items.filter((it) => it.actif).length}/${s.items.length}</span></div>
        <div class="tpl-items">${s.items.map((it, j) => ligne(i, j, it)).join("")}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><select class="saisie tpl-ajout" data-ajout="${i}"><option value="">＋ Item du catalogue…</option>
          ${ajoutables.map((it) => `<option value="${echap(it.id)}">${echap(parSection[it.section] || it.section)} · ${echap(it.libelle)}${it.phase === "comptable" ? " (comptable)" : ""}</option>`).join("")}</select>
          <button class="btn petit fantome" data-libre="${i}">＋ Item libre</button></div></div>`).join("")}`;
    compter();
    $$(".tpl-item", corps).forEach((el_) => {
      const it = T.sections[+el_.dataset.s].items[+el_.dataset.c];
      $('[data-k="actif"]', el_).onchange = (ev) => { it.actif = ev.target.checked; rendre(); };
      $('[data-k="libelle"]', el_).oninput = (ev) => { it.libelle = ev.target.value; };
      $('[data-k="motif"]', el_)?.addEventListener("input", (ev) => { it.motif = ev.target.value; });
      const bouge = (delta) => { const l = T.sections[+el_.dataset.s].items, j = +el_.dataset.c; const [x] = l.splice(j, 1); l.splice(j + delta, 0, x); rendre(); };
      $("[data-monter]", el_).onclick = () => bouge(-1);
      $("[data-descendre]", el_).onclick = () => bouge(1);
      $("[data-suppr]", el_)?.addEventListener("click", () => { T.sections[+el_.dataset.s].items.splice(+el_.dataset.c, 1); rendre(); });
    });
    $$('[data-k="titre"]', corps).forEach((x) => x.oninput = () => { T.sections[+x.dataset.s].titre = x.value; });
    $$("[data-ajout]", corps).forEach((sel) => sel.onchange = () => {
      const it = d.catalogue.items.find((x) => x.id === sel.value);
      if (!it) return;
      T.sections[+sel.dataset.ajout].items.push({ id: it.id, item: it.id, libelle: it.libelle, type: it.type, niveau: it.niveau, phase: it.phase, actif: true, manuel: true, hors_regles: false, motif: "", base_legale: "", sensible: false });
      rendre();
    });
    $$("[data-libre]", corps).forEach((b) => b.onclick = () => fenetreItemLibre((it) => { T.sections[+b.dataset.libre].items.push(it); rendre(); }));
  };
  rendre();
  $('[data-a="non"]', f).onclick = f.fermer;
  $('[data-a="ok"]', f).onclick = async () => {
    const ok = $('[data-a="ok"]', f); ok.disabled = true;
    const sections = T.sections.map((s) => ({ id: s.id, titre: s.titre, intro: s.intro || "", items: s.items.map((it) => ({ id: it.id, item: it.item || "", libelle: it.libelle, actif: !!it.actif, motif: it.motif || "", type: it.type, options: it.options || [] })) }));
    try {
      const r = await api("POST", `/api/onboarding/${c.pid}/template`, { sections });
      toast(`Questionnaire prêt : ${r.compte.items} items${r.retraits ? ` · ${r.retraits} retrait${r.retraits > 1 ? "s" : ""} d’obligatoire journalisé${r.retraits > 1 ? "s" : ""}` : ""}.`);
      f.fermer(); apres?.();
    } catch (e) {
      ok.disabled = false;
      if (e.champs) { erreursChamps(corps, e.champs); } else signalerErreur(e);
    }
  };
}

/** Un item libre (pièce ou question propre à ce client), hors catalogue. */
function fenetreItemLibre(apres) {
  const types = { fichier: "Fichier à déposer", texte: "Question (texte)", ouinon: "Question oui / non", date: "Date", choix: "Choix (options séparées par des points-virgules)" };
  const f = fenetre({ titre: "Item libre", classe: "moyenne", sous: "Propre à ce questionnaire ; pour une pièce récurrente, ajoutez-la au catalogue (Paramètres › Onboarding).",
    corps: `${champ("libelle", "Libellé vu par le client", saisie("libelle", "", 'maxlength="120"'))}${champ("type", "Type", liste("type", types, "fichier"))}
      <div class="revele" data-revele="options"><div>${champ("options", "Options", saisie("options", "", 'placeholder="Oui ; Non ; Je ne sais pas"'))}</div></div>`,
    pied: `<button class="btn fantome" data-a="non">Annuler</button><button class="btn principal" data-a="ok">Ajouter</button>` });
  $('[name="type"]', f).onchange = (ev) => ouvrirRevele($('[data-revele="options"]', f), ev.target.value === "choix");
  $('[data-a="non"]', f).onclick = f.fermer;
  $('[data-a="ok"]', f).onclick = () => {
    const libelle = $('[name="libelle"]', f).value.trim(), type = $('[name="type"]', f).value;
    const options = $('[name="options"]', f).value.split(";").map((o) => o.trim()).filter(Boolean);
    if (!libelle) return erreursChamps(f, { libelle: "Indiquez le libellé." });
    if (type === "choix" && options.length < 2) return erreursChamps(f, { options: "Au moins deux options." });
    apres({ id: "", item: "", libelle, type, options, niveau: "facultatif", actif: true, manuel: true, hors_regles: false, motif: "", base_legale: "", sensible: false });
    f.fermer();
  };
}

// ---------- Paramètres › Onboarding : le catalogue (items, conditions, seuils datés, conservation) ----------
/** Condition « plate » (une liste de clauses ET ou OU sur des variables) : éditable sans JSON ; sinon JSON brut. */
function conditionPlate(c) {
  if (c === true || c === null || c === undefined) return { mode: "et", clauses: [] };
  const clause = (x) => x && x.var && ("est" in x || "pas" in x || "contient" in x || "parmi" in x) ? { var: x.var, op: "est" in x ? "est" : "pas" in x ? "pas" : "contient" in x ? "contient" : "parmi", val: "parmi" in x ? x.parmi.join(", ") : x.est ?? x.pas ?? x.contient } : null;
  const une = clause(c);
  if (une) return { mode: "et", clauses: [une] };
  for (const mode of ["et", "ou"]) {
    if (Array.isArray(c[mode])) { const cl = c[mode].map(clause); if (cl.every(Boolean)) return { mode, clauses: cl }; }
  }
  return null;
}
function conditionDepuisPlate(p) {
  const clauses = p.clauses.filter((x) => x.var).map((x) => x.op === "parmi" ? { var: x.var, parmi: x.val.split(",").map((v) => v.trim()).filter(Boolean) } : { var: x.var, [x.op]: x.val });
  if (!clauses.length) return true;
  return clauses.length === 1 ? clauses[0] : { [p.mode]: clauses };
}

/** Fenêtre d'édition d'un item du catalogue (nouvel item : `it` sans id). `apres(item | null)` ; null = supprimer. */
function fenetreItemCatalogue(d, it, apres) {
  const C = d.catalogue, nouveau = !it.id;
  const vars = Object.fromEntries(d.variables.map((v) => [v.cle, v]));
  const plate = conditionPlate(it.condition);
  let json = plate ? "" : JSON.stringify(it.condition);
  const ops = { est: "est", pas: "n’est pas", contient: "contient", parmi: "parmi (liste)" };
  const f = fenetre({ titre: nouveau ? "Nouvel item du catalogue" : `Item « ${echap(it.id)} »`, classe: "large", sous: "Une pièce ou une question, et la condition qui la fait proposer. Enregistré avec le catalogue (bouton en bas de la section).",
    corps: `<div class="grille2">${champ("id", "Identifiant (stable, sans accent)", saisie("id", it.id || "", nouveau ? 'placeholder="ex. pm_attestation_x"' : "readonly"))}${champ("section", "Section (page du client)", liste("section", Object.fromEntries(C.sections.map((s) => [s.id, s.titre])), it.section || C.sections[0].id))}</div>
      ${champ("libelle", "Libellé vu par le client (vouvoiement, une phrase)", saisie("libelle", it.libelle || "", 'maxlength="120"'))}
      ${champ("aide", "Aide (où trouver la pièce ; {seuil:cle} et {periode:cle} insèrent un seuil daté)", saisie("aide", it.aide || "", 'maxlength="200"'), true)}
      <div class="grille2">${champ("type", "Type", liste("type", d.types, it.type || "fichier"))}${champ("niveau", "Niveau", liste("niveau", d.niveaux, it.niveau || "recommande"))}</div>
      ${champ("phase", "Phase (ouverture : mettre le dossier sur pied ; comptable : tenir ou reprendre la comptabilité, hors questionnaire par défaut)", liste("phase", d.phases, it.phase || "ouverture"))}
      <div class="revele ${(it.type || "fichier") === "choix" ? "ouvert" : ""}" data-revele="options"><div>${champ("options", "Options (points-virgules)", saisie("options", (it.options || []).join(" ; ")))}</div></div>
      <div class="revele ${it.type === "groupe" ? "ouvert" : ""}" data-revele="champs"><div>${champ("champs", "Questions du groupe, une par ligne : identifiant ; libellé ; type (texte, email, telephone, date, choix, ouinon, nir, fichier) ; options séparées par /", zoneTexte("champs", (it.champs || []).map((x) => [x.id, x.libelle, x.type, (x.options || []).join(" / ")].join(" ; ")).join("\n"), 'style="min-height:90px"'))}</div></div>
      <div class="grille2">${champ("base_legale", "Base légale", saisie("base_legale", it.base_legale || "", 'maxlength="120"'), true)}${champ("lien", "Lien vers le texte", saisie("lien", it.lien || "", 'maxlength="200"'), true)}</div>
      <div class="grille2">${champ("validite", "Validité (ex. moins de 3 mois)", saisie("validite", it.validite || "", 'maxlength="60"'), true)}${champ("repetable", "Répété pour", liste("repetable", d.repetables, it.repetable || ""))}</div>
      <div class="cases-ligne"><label class="case"><input type="checkbox" name="obligatoire_client" ${(it.obligatoire_client ?? it.niveau === "obligatoire") ? "checked" : ""}>Obligatoire pour le client (bloque l’envoi s’il manque)</label>
        <label class="case"><input type="checkbox" name="sensible" ${it.sensible ? "checked" : ""}>Donnée sensible (identité, NIR)</label></div>
      <div class="champ"><label>Condition</label><div class="cat-cond"></div></div>`,
    pied: `${nouveau ? "" : '<button class="btn fantome danger gauche" data-a="suppr">Supprimer l’item</button>'}<button class="btn fantome" data-a="non">Annuler</button><button class="btn principal" data-a="ok">Valider</button>` });
  $('[name="type"]', f).onchange = (ev) => { ouvrirRevele($('[data-revele="options"]', f), ev.target.value === "choix"); ouvrirRevele($('[data-revele="champs"]', f), ev.target.value === "groupe"); };
  const zone = $(".cat-cond", f);
  const rendreCond = () => {
    if (!plate) {
      zone.innerHTML = `<div class="muted">Condition imbriquée (ET dans OU) : en JSON. Opérateurs : et, ou, non, var + est / pas / contient / parmi.</div><textarea class="saisie" name="json" style="min-height:70px">${echap(json)}</textarea>`;
      $('[name="json"]', f).oninput = (ev) => { json = ev.target.value; };
      return;
    }
    zone.innerHTML = `${plate.clauses.length > 1 ? `<div class="cases-ligne"><label class="case petite"><input type="radio" name="mode" value="et" ${plate.mode === "et" ? "checked" : ""}>Toutes les clauses (ET)</label><label class="case petite"><input type="radio" name="mode" value="ou" ${plate.mode === "ou" ? "checked" : ""}>Au moins une (OU)</label></div>` : ""}
      ${plate.clauses.map((cl, i) => `<div class="cat-clause" data-i="${i}">${selectQ('data-k="var"', Object.fromEntries(d.variables.map((v) => [v.cle, v.libelle + (v.deduite ? " (déduite)" : "")])), cl.var)}${selectQ('data-k="op"', ops, cl.op)}
        ${cl.op !== "parmi" && vars[cl.var]?.options ? selectQ('data-k="val"', vars[cl.var].options, cl.val) : `<input class="saisie" data-k="val" value="${echap(cl.val)}" placeholder="${cl.op === "parmi" ? "codes séparés par des virgules" : "code"}">`}
        <button class="btn petit fantome danger" data-k="suppr">${icone("fermer")}</button></div>`).join("") || '<div class="muted">Aucune condition : proposé à tous.</div>'}
      <div><button class="btn petit" data-k="plus">＋ Clause</button></div>`;
    $$('[name="mode"]', zone).forEach((r) => r.onchange = () => { plate.mode = r.value; });
    $$(".cat-clause", zone).forEach((el_) => {
      const cl = plate.clauses[+el_.dataset.i];
      $('[data-k="var"]', el_).onchange = (ev) => { cl.var = ev.target.value; cl.val = Object.keys(vars[cl.var]?.options || {})[0] || ""; rendreCond(); };
      $('[data-k="op"]', el_).onchange = (ev) => { cl.op = ev.target.value; rendreCond(); };
      $('[data-k="val"]', el_).onchange = $('[data-k="val"]', el_).oninput = (ev) => { cl.val = ev.target.value; };
      $('[data-k="suppr"]', el_).onclick = () => { plate.clauses.splice(+el_.dataset.i, 1); rendreCond(); };
    });
    $('[data-k="plus"]', zone).onclick = () => { const v = d.variables[0]; plate.clauses.push({ var: v.cle, op: "est", val: Object.keys(v.options)[0] || "" }); rendreCond(); };
  };
  rendreCond();
  $('[data-a="non"]', f).onclick = f.fermer;
  $('[data-a="suppr"]', f)?.addEventListener("click", () => { if (confirm(`Retirer « ${it.id} » du catalogue ? (effectif après « Enregistrer le catalogue »)`)) { apres(null); f.fermer(); } });
  $('[data-a="ok"]', f).onclick = () => {
    const v = valeurs(f);
    let condition;
    if (plate) condition = conditionDepuisPlate(plate);
    else { try { condition = json.trim() === "" ? true : JSON.parse(json); } catch { return erreursChamps(f, { json: "JSON illisible." }); } }
    const champs = v.type === "groupe" ? v.champs.split("\n").map((l) => l.split(";").map((x) => x.trim())).filter((l) => l[0]).map(([id, libelle, type, options]) => ({ id, libelle: libelle || id, type: type || "texte", options: (options || "").split("/").map((o) => o.trim()).filter(Boolean) })) : [];
    if (!v.libelle.trim()) return erreursChamps(f, { libelle: "Indiquez le libellé." });
    if (!v.id.trim()) return erreursChamps(f, { id: "Indiquez l’identifiant." });
    apres({ ...it, id: v.id.trim(), section: v.section, libelle: v.libelle.trim(), aide: v.aide.trim(), type: v.type, niveau: v.niveau, phase: v.phase, options: v.options.split(";").map((o) => o.trim()).filter(Boolean),
      champs, base_legale: v.base_legale.trim(), lien: v.lien.trim(), validite: v.validite.trim(), repetable: v.repetable, obligatoire_client: v.obligatoire_client, sensible: v.sensible, condition });
    f.fermer();
  };
}

/** Paramètres › Onboarding › Catalogue : liste des items (clic = modifier), seuils datés, conservation. */
async function sectionCatalogue(bloc) {
  if (!bloc) return;
  let d;
  try { d = await api("GET", "/api/onboarding/catalogue"); } catch (e) { bloc.innerHTML = `<div class="alerte">${echap(e.message)}</div>`; return; }
  const C = d.catalogue;
  let S = d.seuils;
  const parSection = () => Object.fromEntries(C.sections.map((s) => [s.id, s.titre]));
  const rendre = () => {
    const sections = parSection();
    bloc.innerHTML = `<details class="onb-details" ${bloc.dataset.ouvert ? "open" : ""}><summary><span>Catalogue des pièces</span><small>Version ${echap(C.version)} · ${C.items.length} items</small></summary>
      <div class="p-repli-corps">
      <p class="p-texte">Le questionnaire de chaque client est généré depuis ce catalogue d’après sa fiche, puis élagué avant l’envoi. Cliquez sur un item pour le modifier.</p>
      ${typeof pPlus === "function" ? pPlus("Le questionnaire suit la qualification de la fiche (forme juridique, régime, salariés…). Un item ajouté ici est proposé à tous les clients qui remplissent sa condition. Chaque envoi garde la version du catalogue utilisée.") : ""}
      <div class="p-rang"><div class="p-lib"><label>Conservation des pièces</label><small>Après la fin de la relation. Affichée sur la fiche du client ; aucune suppression automatique.</small></div>
        <div class="champ"><div class="p-unite"><input class="saisie" data-conservation inputmode="numeric" value="${echap(String(d.conservation_annees))}" aria-label="Conservation des pièces (années)"><span>années</span></div></div></div>
      <div class="p-rang"><div class="p-lib"><label for="onb-comptables">Inclure les pièces comptables</label><small>Éteint : seules les pièces d’ouverture du dossier (identification, structure, dirigeant, banque, accès) partent ; les pièces comptables (bilans, FEC, relevés, emprunts…) restent au catalogue et se cochent une par une dans « Questionnaire à envoyer ».</small></div>
        <label class="interrupteur"><input type="checkbox" id="onb-comptables" data-comptables ${d.pieces_comptables ? "checked" : ""}><span></span></label></div>
      <div class="tableau-cat"><table class="journal-securite cat-table"><thead><tr><th>Item</th><th>Libellé vu par le client</th><th>Section</th><th>Phase</th><th>Type</th><th>Niveau</th><th>Condition</th><th>Base</th></tr></thead><tbody>
        ${C.items.map((it, i) => `<tr data-i="${i}"><td><code>${echap(it.id)}</code></td><td>${echap(it.libelle)}</td><td>${echap(sections[it.section] || it.section)}</td><td>${it.phase === "comptable" ? '<span class="pastille p-gris">Comptable</span>' : '<span class="pastille p-vert">Ouverture</span>'}</td><td>${echap(d.types[it.type] || it.type)}</td>
          <td><span class="pastille ${NIVEAU_CLASSE[it.niveau]}">${NIVEAU_COURT[it.niveau]}</span></td><td>${echap(d.conditions?.[it.id] ?? "")}</td><td>${echap(it.base_legale || "")}</td></tr>`).join("")}</tbody></table></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="btn petit" data-a="plus-item">＋ Item</button><button class="btn lien" data-a="cat-std">Revenir au catalogue standard</button></div>
      <details class="onb-details"><summary>Seuils et échéances datés (${S.length})</summary>
        <div class="muted">Chaque valeur avec sa source et sa date de vérification, à revoir à chaque loi de finances. Dans les aides des items : {seuil:cle}, {periode:cle}.</div>
        <table class="journal-securite cat-seuils"><thead><tr><th>Clé</th><th>Libellé</th><th>Valeur</th><th>Unité</th><th>Période</th><th>Source</th><th>Vérifié le</th></tr></thead><tbody>
          ${S.map((s, i) => `<tr><td><code>${echap(s.cle)}</code></td>${["libelle", "valeur", "unite", "periode", "source", "verifie_le"].map((k) => `<td><input class="saisie" data-seuil="${i}" data-k="${k}" value="${echap(String(s[k] ?? ""))}"></td>`).join("")}</tr>`).join("")}</tbody></table></details>
      </div><footer class="p-pied"><button class="btn" data-a="enreg-cat">Enregistrer le catalogue</button></footer></details>`;
    $("details", bloc).ontoggle = (ev) => { bloc.dataset.ouvert = ev.target.open ? "1" : ""; };
    $$("tbody tr[data-i]", bloc).forEach((tr) => tr.onclick = () => fenetreItemCatalogue(d, C.items[+tr.dataset.i], (it) => { if (it === null) C.items.splice(+tr.dataset.i, 1); else C.items[+tr.dataset.i] = it; bloc.dataset.ouvert = "1"; rendre(); }));
    $('[data-a="plus-item"]', bloc).onclick = () => fenetreItemCatalogue(d, { condition: true, niveau: "recommande", type: "fichier" }, (it) => { if (it) { C.items.push(it); bloc.dataset.ouvert = "1"; rendre(); } });
    $$("[data-seuil]", bloc).forEach((x) => x.oninput = () => { S[+x.dataset.seuil][x.dataset.k] = x.value; });
    $("[data-comptables]", bloc).onchange = async (ev) => {
      try {
        const r = await api("POST", "/api/onboarding/catalogue", { pieces_comptables: ev.target.checked });
        d.pieces_comptables = r.pieces_comptables;
        toast(r.pieces_comptables ? "Pièces comptables incluses dans les questionnaires." : "Pièces comptables hors questionnaire (à cocher une par une).");
      } catch (e) { ev.target.checked = !ev.target.checked; signalerErreur(e); }
    };
    $('[data-a="cat-std"]', bloc).onclick = async () => {
      if (!confirm("Remplacer le catalogue et les seuils par ceux livrés avec le CRM ? Les items ajoutés ou modifiés ici seront perdus.")) return;
      try { const r = await api("POST", "/api/onboarding/catalogue", { standard: true }); Object.assign(C, r.catalogue); S = r.seuils; d.conditions = r.conditions; toast("Catalogue standard rétabli."); rendre(); } catch (e) { signalerErreur(e); }
    };
    $('[data-a="enreg-cat"]', bloc).onclick = async () => {
      try {
        const r = await api("POST", "/api/onboarding/catalogue", { catalogue: C, seuils: S, conservation_annees: $("[data-conservation]", bloc).value.trim() });
        Object.assign(C, r.catalogue); S = r.seuils; d.conditions = r.conditions; d.conservation_annees = r.conservation_annees; toast(`Catalogue enregistré (version ${r.catalogue.version}).`); rendre();
      } catch (e) { if (e.champs) Object.values(e.champs).forEach((m) => toast(m, { erreur: true, duree: 7000 })); else signalerErreur(e); }
    };
  };
  rendre();
}
