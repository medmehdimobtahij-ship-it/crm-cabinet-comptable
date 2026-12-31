"""Onboarding : catalogue des pièces et moteur de règles (docs/onboarding-catalogue.md, version 1.7.0 ; phases et NIR en 1.11.0).

Les dix cas du document (items attendus présents, items exclus absents), la qualification déduite de la fiche et corrigée,
la requalification (différentiel sans écraser les choix manuels), le retrait d'un item obligatoire avec motif journalisé,
le questionnaire figé à l'envoi, et le catalogue modifiable depuis Paramètres (ajout d'un item, seuils, conservation).
Mêmes fixtures que test_api.py (serveur PHP réel, faux Microsoft, données dans un dossier temporaire).
"""
import json
import os
import time

from test_api import DOSSIER, H, MS, app, client_onboarding, connecter, connecter_boite, creer, lien_envoye, prospect, serveur  # noqa: F401

# Les dix cas minimaux du document (section 6) : qualification -> items attendus, items exclus
CAS = [
    ("Micro-entrepreneur BNC, franchise, création", "EI", {"categories_revenus": ["BNC"], "regime_fiscal": "MICRO", "regime_tva": "FRANCHISE", "type_entree": "CREATION", "statut_social_dirigeant": "TNS"},
     ["pp_identite", "nir", "ei_immatriculation", "micro_declarations_ca", "fe_plateforme"], ["pm_statuts", "rep_fec", "soc_convention"]),
    ("EURL à l'IR, gérant TNS, changement d'EC", "EURL", {"imposition_benefices": "IR", "statut_social_dirigeant": "TNS", "type_entree": "CHANGEMENT_EC"},
     ["pm_statuts", "be_liste", "nir", "avis_ir_foyer", "rep_confrere", "rep_fec"], ["micro_declarations_ca"]),
    ("SAS à l'IS, président non rémunéré, sans salarié", "SAS", {"statut_social_dirigeant": "NON_REMUNERE", "a_des_salaries": "NON"},
     ["pm_extrait_registre", "be_liste", "soc_repartition_capital"], ["nir", "avis_ir_foyer", "soc_convention"]),
    ("SAS à l'IS, président rémunéré, social, salariés", "SAS", {"statut_social_dirigeant": "ASSIMILE_SALARIE", "missions": ["SOCIAL"], "a_des_salaries": "OUI"},
     ["nir", "soc_convention", "soc_registre", "acces_urssaf"], ["micro_livres"]),
    ("SCI à l'IR", "SCI", {"imposition_benefices": "IR", "regime_tva": "NON_ASSUJETTI", "statut_social_dirigeant": "NON_REMUNERE"},
     ["sci_actes", "sci_baux", "sci_demembrement", "be_liste"], ["nir", "fe_plateforme"]),
    ("LMNP, meublé de tourisme, micro", "EI", {"categories_revenus": ["LM"], "regime_fiscal": "MICRO", "activite_reglementee": "MEUBLE_TOURISME"},
     ["lm_siret", "lm_biens", "lm_enregistrement", "lm_autres_revenus"], ["pm_statuts", "lm_liasse_n1"]),
    ("GAEC au réel", "GAEC", {"categories_revenus": ["BA"], "regime_fiscal": "REEL_SIMPLIFIE"},
     ["agri_msa", "agri_pac", "agri_inventaire", "gaec_agrement"], ["micro_declarations_ca"]),
    ("SELARL de médecins (activité exonérée)", "SELARL", {"activite_reglementee": "LIBERALE_ORDRE", "profession_sante": "OUI", "regime_tva": "NON_ASSUJETTI"},
     ["lib_ordre", "lib_agrement_sel", "lib_releves_sante"], ["tva_numero"]),
    ("Association employeuse", "ASSOCIATION", {"a_des_salaries": "OUI", "statut_social_dirigeant": "NON_REMUNERE"},
     ["asso_recepisse", "asso_dirigeants", "soc_convention", "asso_lucrativite"], ["nir"]),
    ("Particulier, revenus fonciers, mission IR", "PARTICULIER", {"categories_revenus": ["RF"], "missions": ["IR_DIRIGEANT"]},
     ["pa_avis_ir", "pa_foncier", "acces_ir"], ["pm_extrait_registre", "fe_plateforme"]),
]


def client_qualifie(c, nom, forme, qualif):
    """Un client (lettre signée) de la forme voulue, qualifié. Retourne son pid."""
    nature = "PARTICULIER" if forme == "PARTICULIER" else "PROFESSIONNEL"
    d = {"nature": nature, "denomination": nom, "contact": {"prenom": "Jean", "nom": "Dupont", "email": "j@x.fr", "role": "REPRESENTANT_LEGAL"}}
    if nature == "PROFESSIONNEL":
        d.update(type_pro="EI" if forme == "EI" else "SOCIETE", origine="EXISTANTE", forme="" if forme == "EI" else forme)
    r = c.post("/api/prospects", json=d, headers=H)
    assert r.status_code == 200, r.text
    pid = r.json()["resultat"]
    assert c.post(f"/api/prospects/{pid}/signee", json={"le": "2026-11-20"}, headers=H).status_code == 200
    r = c.post(f"/api/prospects/{pid}/qualification", json={"qualification": {"forme_juridique": forme, **qualif}}, headers=H)
    assert r.status_code == 200, r.text
    return pid


def ids_actifs(template):
    return [it["item"] or it["id"] for s in template["sections"] for it in s["items"] if it["actif"]]


def tous_items(template):
    return {(it["item"] or it["id"]): it for s in template["sections"] for it in s["items"]}


def test_les_dix_cas_du_document(app):
    """Les dix cas du document. 1.11.0 : par défaut, les pièces comptables (phase « comptable ») sont proposées décochées ; avec
    « Inclure les pièces comptables » allumé, chaque cas redonne exactement la liste du document."""
    c = connecter(app)
    phases = {it["id"]: it["phase"] for it in c.get("/api/onboarding/catalogue").json()["catalogue"]["items"]}
    for comptables in (False, True):
        r = c.post("/api/onboarding/catalogue", json={"pieces_comptables": comptables}, headers=H)
        assert r.status_code == 200 and r.json()["pieces_comptables"] is comptables
        for nom, forme, qualif, attendus, exclus in CAS:
            pid = client_qualifie(c, f"{nom} {comptables}", forme, qualif)
            t = c.get(f"/api/onboarding/{pid}/template").json()
            ids = ids_actifs(t["template"])
            tous = tous_items(t["template"])
            # Ouverture : toujours dans le questionnaire ; comptable : seulement si l'interrupteur est allumé, sinon proposé décoché
            actifs_attendus = [x for x in attendus if comptables or phases[x] == "ouverture"]
            manquants = [x for x in actifs_attendus if x not in ids]
            presents = [x for x in exclus if x in ids]
            assert not manquants and not presents, f"{nom} : manquants {manquants}, à exclure {presents}"
            for x in attendus:
                if phases[x] == "comptable" and not comptables:
                    assert x in tous and tous[x]["actif"] is False and tous[x]["hors_phase"] is True and tous[x]["phase"] == "comptable", f"{nom} : {x}"
            assert not comptables or not any(it["hors_phase"] for it in tous.values())
            assert t["qualification"]["forme_juridique"] == forme and not t["forme_manquante"] and t["pieces_comptables"] is comptables
            # Le socle LCB-FT est toujours là, et les items sensibles ne sont demandés que si leur condition est vraie
            for socle in ("pp_identite", "pp_etat_civil", "pp_profession", "ppe", "connaissance_client", "rib_client", "lettre_mission", "rgpd_info"):
                assert socle in ids, f"{nom} : {socle}"
            sensibles = {it["item"] for s in t["template"]["sections"] for it in s["items"] if it["sensible"] and it["actif"]}
            assert sensibles <= {"pp_identite", "nir", "nir_associes", "be_identite", "asso_dirigeants"}
    c.post("/api/onboarding/catalogue", json={"pieces_comptables": False}, headers=H)
    # Le texte des conditions est lisible (écran du catalogue, README)
    cat = c.get("/api/onboarding/catalogue").json()
    assert cat["conditions"]["nir"].startswith("Statut social du dirigeant = TNS") and " OU (" in cat["conditions"]["nir"]
    assert cat["conditions"]["pp_identite"] == "Tous"


def test_qualification_deduite_de_la_fiche_puis_corrigee(app):
    c = connecter(app)
    # Société SASU reprise d'un confrère, effectif connu du registre : IS, assimilé salarié, changement d'expert-comptable
    r = c.post("/api/prospects", json={"nature": "PROFESSIONNEL", "type_pro": "SOCIETE", "denomination": "SASU TEST", "origine": "REPRISE", "cabinet_precedent": "Cabinet X",
                                       "forme": "Société par actions simplifiée à associé unique ou SASU", "contact": {"nom": "Dupont", "email": "d@x.fr"}}, headers=H)
    pid = r.json()["resultat"]
    q = c.get(f"/api/prospects/{pid}/qualification").json()
    v = q["valeurs"]
    assert v["forme_juridique"] == "SASU" and v["imposition_benefices"] == "IS" and v["statut_social_dirigeant"] == "ASSIMILE_SALARIE" and v["type_entree"] == "CHANGEMENT_EC"
    assert v["categories_revenus"] == ["BIC"] and v["identification_a_distance"] == "OUI" and q["saisie"] == {} and q["derivees"]["nature_personne"] == "MORALE"
    assert q["conservation"]["annees"] == 5 and q["conservation"]["jusqu_au"] is None  # relation en cours : rien n'est supprimé
    # Correction : seules les valeurs qui diffèrent des valeurs déduites sont gardées ; l'historique le note
    r = c.post(f"/api/prospects/{pid}/qualification", json={"qualification": {"forme_juridique": "SASU", "a_des_salaries": "OUI", "missions": ["SOCIAL", "TENUE"], "inconnue": "x"}}, headers=H).json()
    assert r["saisie"] == {"a_des_salaries": "OUI", "missions": ["TENUE", "SOCIAL"]} and r["valeurs"]["a_des_salaries"] == "OUI"
    p = prospect(c, pid)
    assert p["qualification"] == {"a_des_salaries": "OUI", "missions": ["TENUE", "SOCIAL"]} and any("Qualification onboarding modifiée" in h["texte"] for h in p["historique"])
    assert c.post(f"/api/prospects/{pid}/qualification", json={"qualification": {"a_des_salaries": "PEUT-ETRE"}}, headers=H).json()["valeurs"]["a_des_salaries"] == "NON"  # valeur inconnue écartée
    assert c.post(f"/api/prospects/{pid}/qualification", json={"defauts": True}, headers=H).json()["saisie"] == {}
    # EI en LMNP : location meublée ; particulier revenus fonciers : RF + mission IR ; forme inconnue : à choisir
    r = c.post("/api/prospects", json={"nature": "PROFESSIONNEL", "type_pro": "EI", "denomination": "LOUEUR", "origine": "CREATION", "en_creation": True,
                                       "missions": ["BIC (déclaration 2031)", "LMNP (location meublée)"], "contact": {"nom": "Martin"}}, headers=H)
    v = c.get(f"/api/prospects/{r.json()['resultat']}/qualification").json()["valeurs"]
    assert v["forme_juridique"] == "EI" and "LM" in v["categories_revenus"] and v["type_entree"] == "CREATION" and v["statut_social_dirigeant"] == "TNS"
    r = c.post("/api/prospects", json={"nature": "PARTICULIER", "denomination": "FOYER", "missions": ["Revenus fonciers (2044)"], "contact": {"nom": "Durand"}}, headers=H)
    v = c.get(f"/api/prospects/{r.json()['resultat']}/qualification").json()["valeurs"]
    assert v["forme_juridique"] == "PARTICULIER" and v["categories_revenus"] == ["RF"] and v["missions"] == ["IR_DIRIGEANT"] and v["regime_tva"] == "NON_ASSUJETTI"
    q = c.get(f"/api/prospects/{creer(c, 'SANS FORME')}/qualification").json()
    assert q["valeurs"]["forme_juridique"] == "" and q["derivees"]["entreprise"] == "NON"


def test_requalification_differentiel_sans_ecraser_les_choix(app):
    c = connecter(app)
    pid = client_qualifie(c, "SAS REQUALIF", "SAS", {"a_des_salaries": "NON", "statut_social_dirigeant": "ASSIMILE_SALARIE"})
    t = c.get(f"/api/onboarding/{pid}/template").json()
    assert t["diff"] is None and "soc_convention" not in ids_actifs(t["template"])
    # Édition : un item renommé, un facultatif retiré, un item du catalogue ajouté, un item libre ajouté
    sections = t["template"]["sections"]
    structure = next(s for s in sections if s["id"] == "structure")
    pacte = next(it for it in structure["items"] if it["item"] == "soc_pacte")
    pacte["actif"] = False
    siege = next(it for it in structure["items"] if it["item"] == "soc_siege")
    siege["libelle"] = "Bail du siège (renommé)"
    structure["items"].append({"id": "sci_option_tva", "item": "sci_option_tva", "libelle": "Option TVA", "actif": True})
    structure["items"].append({"id": "", "item": "", "libelle": "Contrat de franchise", "type": "fichier", "actif": True})
    r = c.post(f"/api/onboarding/{pid}/template", json={"sections": sections}, headers=H)
    assert r.status_code == 200, r.text
    ids = ids_actifs(r.json()["template"])
    assert "soc_pacte" not in ids and "sci_option_tva" in ids and r.json()["retraits"] == 0
    # Requalification : des salariés maintenant -> le différentiel montre les ajouts, les choix manuels restent
    c.post(f"/api/prospects/{pid}/qualification", json={"qualification": {"forme_juridique": "SAS", "a_des_salaries": "OUI", "statut_social_dirigeant": "ASSIMILE_SALARIE"}}, headers=H)
    t = c.get(f"/api/onboarding/{pid}/template").json()
    assert "Convention collective applicable (IDCC)" in t["diff"]["ajouts"] and t["diff"]["retraits"] == []
    ids = ids_actifs(t["template"])
    items = {it["item"] or it["libelle"]: it for s in t["template"]["sections"] for it in s["items"]}
    assert "soc_convention" in ids and "soc_pacte" not in ids and "sci_option_tva" in ids and items["Contrat de franchise"]["actif"] is True
    assert items["soc_siege"]["libelle"] == "Bail du siège (renommé)" and items["soc_pacte"]["actif"] is False and items["Contrat de franchise"]["manuel"] is True
    assert c.post(f"/api/onboarding/{pid}/template", json={"sections": t["template"]["sections"]}, headers=H).status_code == 200
    # Retour en arrière : les items du module social sont retirés par les règles (gardés inactifs, « plus proposé »)
    c.post(f"/api/prospects/{pid}/qualification", json={"qualification": {"forme_juridique": "SAS", "a_des_salaries": "NON", "statut_social_dirigeant": "ASSIMILE_SALARIE"}}, headers=H)
    t = c.get(f"/api/onboarding/{pid}/template").json()
    assert "Convention collective applicable (IDCC)" in t["diff"]["retraits"] and "soc_convention" not in ids_actifs(t["template"])
    conv = next(it for s in t["template"]["sections"] for it in s["items"] if it["item"] == "soc_convention")
    assert conv["hors_regles"] is True and conv["actif"] is False


def test_retrait_d_un_obligatoire_avec_motif_journalise_et_envoi_fige(app):
    c, pid = client_onboarding(app, "OBLIG SAS")
    c.post(f"/api/prospects/{pid}/qualification", json={"qualification": {"forme_juridique": "SAS"}}, headers=H)
    t = c.get(f"/api/onboarding/{pid}/template").json()
    sections = t["template"]["sections"]
    statuts = next(it for s in sections for it in s["items"] if it["item"] == "pm_statuts")
    assert statuts["niveau"] == "obligatoire" and statuts["base_legale"] == "CMF R561-5-1, 4°"
    statuts["actif"] = False
    r = c.post(f"/api/onboarding/{pid}/template", json={"sections": sections}, headers=H)
    assert r.status_code == 422 and "motif" in r.json()["champs"]["pm_statuts"]
    statuts["motif"] = "Statuts déjà reçus par mail le 20/11"
    r = c.post(f"/api/onboarding/{pid}/template", json={"sections": sections}, headers=H)
    assert r.status_code == 200 and r.json()["retraits"] == 1 and "pm_statuts" not in ids_actifs(r.json()["template"])
    journal = [json.loads(l) for l in open(os.path.join(DOSSIER, "journal-securite.jsonl"), encoding="utf-8") if l.strip()]
    retrait = next(l for l in journal if l["evt"] == "onboarding_item_retire")
    assert retrait["item"] == "pm_statuts" and retrait["motif"] == "Statuts déjà reçus par mail le 20/11" and retrait["compte"] == "claire"
    assert any("item obligatoire « Statuts à jour, certifiés conformes et signés » retiré" in h["texte"] and "20/11" in h["texte"] for h in prospect(c, pid)["historique"])
    assert c.post(f"/api/onboarding/{pid}/template", json={"sections": sections}, headers=H).json()["retraits"] == 0  # même motif : pas rejournalisé
    # Envoi : le template devient le questionnaire du client, figé avec la version du catalogue ; un instantané par envoi
    assert c.post(f"/api/onboarding/{pid}/envoyer", json={}, headers=H).status_code == 200
    d = json.load(open(os.path.join(DOSSIER, "onboarding", pid, "dossier.json"), encoding="utf-8"))
    assert d["catalogue_version"] == "2026-11-27.11" and d["template_envoye"]["sections"] and len(d["instantanes"]) == 1
    pub = app["client"]()
    q = pub.get(f"/api/onboarding/public/{lien_envoye()}").json()["questionnaire"]
    champs = [ch["id"] for s in q["sections"] for ch in s["champs"]]
    assert q["sections"][0]["id"] == "identite" and q["sections"][0]["titre"] == "Vous"
    assert {"prenom", "nom", "email", "telephone", "pp_identite", "pm_extrait_registre", "be_liste", "ppe", "rib_client", "rgpd_info", "remarques"} <= set(champs)
    assert "pm_statuts" not in champs and "nir" not in champs  # retiré avec motif ; président assimilé salarié sans mission social
    ppe = next(ch for s in q["sections"] for ch in s["champs"] if ch["id"] == "ppe")
    assert ppe["type"] == "choix" and ppe["options"] == ["Oui", "Non"]
    assert sum(1 for s in q["sections"] for ch in s["champs"] if ch["type"] == "fichier") == c.get(f"/api/onboarding/{pid}").json()["client"]["pieces_attendues"]
    # Le questionnaire de Paramètres change : le client, lui, garde ce qui lui a été envoyé
    p = c.get("/api/onboarding/parametres").json()
    p["questionnaire"]["sections"][0]["champs"].append({"libelle": "Champ ajouté après", "type": "texte"})
    assert c.post("/api/onboarding/parametres", json={"questionnaire": p["questionnaire"]}, headers=H).status_code == 200
    q2 = pub.get(f"/api/onboarding/public/{lien_envoye()}").json()["questionnaire"]
    assert q2 == q
    # Le client répond : réponses nettoyées sur ses champs, le cabinet voit les sections du questionnaire envoyé
    r = pub.post(f"/api/onboarding/public/{lien_envoye()}/brouillon", json={"reponses": {"prenom": "Jean", "ppe": "Non", "ppe_origine": "", "pm_statuts": "x"}, "etape": 1})
    assert r.status_code == 200
    v = c.get(f"/api/onboarding/{pid}").json()
    assert v["sections"][0]["titre"] == "Vous" and next(l for l in v["sections"][0]["lignes"] if l["id"] == "prenom")["valeur"] == "Jean"
    assert all(l["id"] != "pm_statuts" for s in v["sections"] for l in s["lignes"])
    # Un envoi sans template (API seule) suit Paramètres, comme avant
    c2, pid2 = connecter(app), None
    pid2 = creer(c2, "SANS TEMPLATE")
    c2.post(f"/api/prospects/{pid2}/signee", json={"le": "2026-11-20"}, headers=H)
    connecter_boite(c2)
    assert c2.post(f"/api/onboarding/{pid2}/envoyer", json={}, headers=H).status_code == 200
    q3 = pub.get(f"/api/onboarding/public/{lien_envoye()}").json()["questionnaire"]
    assert q3["sections"][0]["id"] == "vous" and "champ_ajoute_apres" in [ch["id"] for ch in q3["sections"][0]["champs"]]
    assert "catalogue_version" not in json.load(open(os.path.join(DOSSIER, "onboarding", pid2, "dossier.json"), encoding="utf-8"))


def test_personnes_declarees_repetent_l_identite(app):
    c = connecter(app)
    pid = client_qualifie(c, "DEUX ASSOCIES", "SARL", {"statut_social_dirigeant": "TNS"})
    c.post(f"/api/prospects/{pid}/contacts", json={"prenom": "Marie", "nom": "Martin", "role": "ASSOCIE"}, headers=H)
    t = c.get(f"/api/onboarding/{pid}/template").json()["template"]
    ids = {s["id"]: [it["id"] for it in s["items"]] for s in t["sections"]}
    # 1.11.0 : l'état civil précède la pièce d'identité (ordre du formulaire Tally), la profession suit
    assert ids["identite"] == ["pp_etat_civil", "pp_identite", "pp_profession"] and ids["identite__2"] == ["pp_etat_civil__2", "pp_identite__2", "pp_profession__2"]
    deux = next(s for s in t["sections"] if s["id"] == "identite__2")
    assert deux["titre"] == "Marie MARTIN" and deux["items"][1]["libelle"].startswith("Marie MARTIN : Copie d’une pièce d’identité")
    assert [s["id"] for s in t["sections"]][:2] == ["identite", "identite__2"]
    nir = [it for s in t["sections"] for it in s["items"] if it["item"] == "nir"]
    assert len(nir) == 1 and nir[0]["personne"] == prospect(c, pid)["contacts"][0]["id"]  # le NIR : le dirigeant seulement
    champs = [ch["id"] for s in t["sections"] for it in s["items"] if it["type"] == "groupe" for ch in it["champs"]]
    assert "prenom" in champs and "prenom__2" in champs


def test_catalogue_modifiable_sans_developpeur_seuils_et_conservation(app):
    c = connecter(app)
    d = c.get("/api/onboarding/catalogue").json()
    assert d["catalogue"]["version"] == "2026-11-27.11" and len(d["catalogue"]["items"]) == 117 and len(d["catalogue"]["sections"]) == 16
    assert os.path.exists(os.path.join(DOSSIER, "onboarding", "catalogue.json")) and os.path.exists(os.path.join(DOSSIER, "onboarding", "seuils.json"))  # copiés à la première utilisation
    micro = next(s for s in d["seuils"] if s["cle"] == "micro_bic_ventes")
    assert micro["valeur"] == 203100 and micro["periode"] == "2026 à 2028" and micro["verifie_le"] == "2026-11-27" and "Service Public" in micro["source"]
    assert d["conservation_annees"] == 5 and [v["cle"] for v in d["variables"]][0] == "forme_juridique"
    # Un juriste ajoute une pièce pour les SAS, sans développeur ; une condition sur une variable inconnue est refusée
    cat = d["catalogue"]
    cat["items"].append({"id": "pm_attestation_test", "section": "structure", "libelle": "Attestation test", "type": "fichier", "niveau": "recommande",
                         "condition": {"var": "forme_juridique", "est": "SAS"}, "base_legale": "Pratique du cabinet"})
    r = c.post("/api/onboarding/catalogue", json={"catalogue": cat, "seuils": [dict(s, valeur=99999) if s["cle"] == "micro_bic_ventes" else s for s in d["seuils"]], "conservation_annees": "7"}, headers=H)
    assert r.status_code == 200, r.text
    version = r.json()["catalogue"]["version"]
    assert version != "2026-11-27.11" and version[:10] == time.strftime("%Y-%m-%d") and r.json()["conservation_annees"] == 7  # nouvelle version datée
    assert next(s for s in r.json()["seuils"] if s["cle"] == "micro_bic_ventes")["valeur"] == 99999
    mauvais = dict(cat, items=cat["items"] + [{"id": "x_y", "section": "structure", "libelle": "X", "condition": {"var": "couleur", "est": "bleu"}}])
    r = c.post("/api/onboarding/catalogue", json={"catalogue": mauvais}, headers=H)
    assert r.status_code == 422 and "couleur" in r.json()["champs"]["item.x_y"]
    sas = client_qualifie(c, "SAS CAT", "SAS", {})
    ei = client_qualifie(c, "EI CAT", "EI", {})
    t = c.get(f"/api/onboarding/{sas}/template").json()
    assert "pm_attestation_test" in ids_actifs(t["template"]) and t["catalogue_version"] == t["template"]["version"]
    assert "pm_attestation_test" not in ids_actifs(c.get(f"/api/onboarding/{ei}/template").json()["template"])
    assert c.get(f"/api/prospects/{sas}/qualification").json()["conservation"]["annees"] == 7
    # Le seuil modifié se lit dans l'aide d'un item micro (jamais en dur) ; retour au catalogue standard
    micro_ei = client_qualifie(c, "MICRO CAT", "EI", {"regime_fiscal": "MICRO", "categories_revenus": ["BIC"]})
    aide = next(it["aide"] for s in c.get(f"/api/onboarding/{micro_ei}/template").json()["template"]["sections"] for it in s["items"] if it["item"] == "ei_activite_mixte")
    assert "99 999 €" in aide and "83 600 €" in aide and "2026 à 2028" in aide
    r = c.post("/api/onboarding/catalogue", json={"standard": True}, headers=H).json()
    assert r["catalogue"]["version"] == "2026-11-27.11" and len(r["catalogue"]["items"]) == 117 and next(s for s in r["seuils"] if s["cle"] == "micro_bic_ventes")["valeur"] == 203100
    journal = open(os.path.join(DOSSIER, "journal-securite.jsonl"), encoding="utf-8").read()
    assert "onboarding_catalogue" in journal


def nir_avec_cle(treize):
    """Numéro de sécurité sociale complet : 13 caractères + clé (97 - numéro mod 97 ; Corse 2A -> 19, 2B -> 18)."""
    n = int(treize[:5] + {"2A": "19", "2B": "18"}.get(treize[5:7], treize[5:7]) + treize[7:])
    return f"{treize}{97 - n % 97:02d}"


def test_pieces_comptables_interrupteur_et_ajout_un_par_un(app):
    c = connecter(app)
    cat = c.get("/api/onboarding/catalogue").json()
    assert cat["pieces_comptables"] is False and set(cat["phases"]) == {"ouverture", "comptable"}
    phases = {it["id"]: it["phase"] for it in cat["catalogue"]["items"]}
    for x in ("rep_fec", "rep_comptes_liasses", "bq_comptes", "fin_emprunts", "soc_derniers_bulletins", "soc_absences", "agri_inventaire", "micro_declarations_ca", "soc_pv_approbation"):
        assert phases[x] == "comptable", x
    for x in ("pp_identite", "pm_statuts", "be_liste", "rib_client", "nir", "acces_impots_pro", "rep_confrere", "tva_regime", "pm_identification"):
        assert phases[x] == "ouverture", x
    pid = client_qualifie(c, "EURL REPRISE", "EURL", {"imposition_benefices": "IR", "type_entree": "CHANGEMENT_EC"})
    t = c.get(f"/api/onboarding/{pid}/template").json()
    tous = tous_items(t["template"])
    assert tous["rep_confrere"]["actif"] and not tous["rep_fec"]["actif"] and tous["rep_fec"]["phase"] == "comptable"
    # Le collaborateur coche une pièce comptable (rep_fec) : elle part dans le questionnaire
    for s in t["template"]["sections"]:
        for it in s["items"]:
            if it["item"] == "rep_fec":
                it["actif"] = True
    r = c.post(f"/api/onboarding/{pid}/template", json={"sections": t["template"]["sections"]}, headers=H)
    assert r.status_code == 200 and "rep_fec" in ids_actifs(r.json()["template"]) and "rep_comptes_liasses" not in ids_actifs(r.json()["template"])
    # Interrupteur allumé : les autres pièces comptables arrivent (différentiel), la case cochée à la main reste ; éteint : elles repartent
    c.post("/api/onboarding/catalogue", json={"pieces_comptables": True}, headers=H)
    t = c.get(f"/api/onboarding/{pid}/template").json()
    assert "rep_comptes_liasses" in ids_actifs(t["template"]) and "Comptes annuels et liasses fiscales des deux derniers exercices" in t["diff"]["ajouts"]
    c.post("/api/onboarding/catalogue", json={"pieces_comptables": False}, headers=H)
    t = c.get(f"/api/onboarding/{pid}/template").json()
    ids = ids_actifs(t["template"])
    assert "rep_comptes_liasses" not in ids and "rep_fec" in ids and "rep_confrere" in ids
    assert '"pieces_comptables":false' in open(os.path.join(DOSSIER, "journal-securite.jsonl"), encoding="utf-8").read()


def test_societe_a_l_ir_demande_le_nir_saisi_et_controle(app):
    c = connecter(app)
    # SARL à l'IR : NIR du gérant ET de l'associé personne physique (sur sa page) ; SCI à l'IR : pas de NIR (cas du document)
    pid = client_qualifie(c, "SARL FAMILLE", "SARL", {"imposition_benefices": "IR", "statut_social_dirigeant": "NON_REMUNERE"})
    c.post(f"/api/prospects/{pid}/contacts", json={"prenom": "Marie", "nom": "Martin", "role": "ASSOCIE"}, headers=H)
    t = c.get(f"/api/onboarding/{pid}/template").json()["template"]
    ids = ids_actifs(t)
    assert "nir" in ids and "nir_associes" in ids and "pm_identification" in ids
    nir = next(it for s in t["sections"] for it in s["items"] if it["item"] == "nir")
    assert nir["type"] == "groupe" and [ch["type"] for ch in nir["champs"]] == ["nir", "fichier"] and nir["champs"][1]["obligatoire"] is False
    associe = next(s for s in t["sections"] if s["id"] == "identite__2")
    assert [it["item"] for it in associe["items"]][-1] == "nir_associes" and associe["items"][-1]["champs"][0]["libelle"].startswith("Marie MARTIN : ")
    sci = client_qualifie(c, "SCI IR", "SCI", {"imposition_benefices": "IR", "statut_social_dirigeant": "NON_REMUNERE"})
    assert not {"nir", "nir_associes"} & set(ids_actifs(c.get(f"/api/onboarding/{sci}/template").json()["template"]))
    # Envoi : la page 1 reprend Tally dans l'ordre ; le NIR est une saisie dont la clé est contrôlée (Corse 2A / 2B gérée)
    c2, pid2 = client_onboarding(app, "SARL IR ENVOI")
    c2.post(f"/api/prospects/{pid2}/qualification", json={"qualification": {"forme_juridique": "SARL", "imposition_benefices": "IR", "statut_social_dirigeant": "NON_REMUNERE"}}, headers=H)
    t = c2.get(f"/api/onboarding/{pid2}/template").json()
    assert c2.post(f"/api/onboarding/{pid2}/template", json={"sections": t["template"]["sections"]}, headers=H).status_code == 200
    assert c2.post(f"/api/onboarding/{pid2}/envoyer", json={}, headers=H).status_code == 200
    pub = app["client"]()
    A = f"/api/onboarding/public/{lien_envoye()}"
    q = pub.get(A).json()["questionnaire"]
    page1 = q["sections"][0]
    assert [ch["libelle"] for ch in page1["champs"]][:14] == ["Prénom", "Nom", "Email", "Numéro de portable", "Nationalité", "Adresse (Personnel)", "Ville (Personnel)",
        "Code postal (Personnel)", "Date de naissance", "Ville de naissance", "Code postal de naissance", "Pays de naissance", "Situation matrimoniale",
        "Copie d’une pièce d’identité/passeport en cours de validité"]
    assert page1["champs"][5]["aide"] == "Sans le code postal ni la ville" and page1["champs"][13]["aide"] == "Recto verso en un fichier PDF."
    assert all(ch["obligatoire"] for ch in page1["champs"][:14]) and page1["champs"][12]["type"] == "choix"
    assert [s["id"] for s in q["sections"]][:3] == ["identite", "structure", "dirigeant"]
    champ_nir = next(ch for s in q["sections"] for ch in s["champs"] if ch["id"] == "nir")
    assert champ_nir["type"] == "nir" and champ_nir["obligatoire"] is True
    for faux in ("1850578006084", "185057800608400", "2900"):
        pub.post(A + "/brouillon", json={"reponses": {"nir": faux}, "etape": 1})
        r = pub.post(A + "/envoyer", json={"reponses": {"nir": faux}})
        assert r.status_code == 422 and "Numéro de sécurité sociale" in r.json()["champs"]["nir"], faux
    for bon in (nir_avec_cle("1850578006084"), nir_avec_cle("290022A004123"), nir_avec_cle("178052B012345")):
        espace = f"{bon[0]} {bon[1:3]} {bon[3:5]} {bon[5:7]} {bon[7:10]} {bon[10:13]} {bon[13:]}".lower()
        r = pub.post(A + "/envoyer", json={"reponses": {"nir": espace}})
        assert r.status_code == 422 and "nir" not in r.json()["champs"], bon  # le reste manque encore, mais le NIR est bon
    pub.post(A + "/brouillon", json={"reponses": {"nir": "2 90 02 2a 004 123 " + nir_avec_cle("290022A004123")[-2:]}, "etape": 2})
    assert json.load(open(os.path.join(DOSSIER, "onboarding", pid2, "dossier.json"), encoding="utf-8"))["reponses"]["nir"] == nir_avec_cle("290022A004123")
