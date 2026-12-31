"""1.11.0 : les éléments archivés n'apparaissent plus que dans Paramètres › Archives (GET /api/archives) ; les listes des pages
(/api/lettres, /api/onboarding, /api/clients) et le tableau de bord ne les montrent ni ne les comptent. Un client en onboarding
issu d'un prospect peut être remis dans le pipeline (rien n'est effacé, Ctrl+Z l'annule, re-signé il reprend tel quel)."""
import json
import os
import time

from test_api import (DOSSIER, H, app, client_onboarding, connecter, creer, lien_envoye, prospect, serveur)  # noqa: F401

LETTRE = {"valeurs": {"modele": "ETABLISSEMENT", "type": "SOCIETE", "denomination": "NOUVELLE SAS"}}


def noms_clients(c):
    return [x["nom"] for x in c.get("/api/clients").json()["clients"]]


def test_archives_seulement_dans_parametres(app):
    c, pid = client_onboarding(app, "NOUVELLE SAS")
    lid = c.post("/api/lettres", json=LETTRE, headers=H).json()["lettre"]["id"]
    t = c.get("/api/tableau-de-bord").json()
    assert any(x.get("lettre") == lid for x in t["a_faire"]) and t["onboarding"]["a_envoyer"] == 1
    assert t["clients"] == {"actifs": 1, "onboarding": 1}
    # Les trois archivés
    assert c.post(f"/api/lettres/{lid}/archiver", headers=H).status_code == 200
    assert c.post(f"/api/onboarding/{pid}/archiver", headers=H).status_code == 200
    assert c.post("/api/clients/statut", json={"id": "PL-1", "statut": "ARCHIVE"}, headers=H).json() == {"ok": True}
    # Absents des listes des pages…
    assert c.get("/api/lettres").json()["lettres"] == []
    onb = c.get("/api/onboarding").json()
    assert onb["clients"] == [] and "archives" not in onb
    assert noms_clients(c) == ["NOUVELLE SAS"]  # client toujours là : seul son onboarding est archivé
    assert "ATELIER DUPAIN" not in [d["nom"] for d in c.get("/api/lettres/dossiers").json()["dossiers"]]  # ni dans l'assistant
    # … et du tableau de bord (compteurs du menu compris)
    t = c.get("/api/tableau-de-bord").json()
    assert not any(x.get("lettre") == lid or x.get("pid") == pid for x in t["a_faire"])
    assert t["onboarding"] == {"a_envoyer": 0, "a_relancer": 0, "a_ranger": 0} and t["lettres"] == {"en_signature": 0, "a_envoyer": 0, "a_finir": 0}
    assert t["clients"] == {"actifs": 0, "onboarding": 1}
    # Paramètres › Archives : les trois, avec ce qu'il faut pour les fichiers SharePoint et la restauration
    a = c.get("/api/archives").json()
    assert [x["id"] for x in a["lettres"]] == [lid] and a["lettres"][0]["archivee"]["par"] and "archives_sp" in a["lettres"][0]
    assert [x["pid"] for x in a["onboarding"]] == [pid] and a["onboarding"][0]["archive"]["statut_avant"] == "NON_ENVOYE"
    assert [(x["id"], x["statut"]) for x in a["clients"]] == [("PL-1", "ACTIF")]
    # Restaurer : de retour dans les pages, plus dans les archives
    c.post(f"/api/lettres/{lid}/desarchiver", headers=H)
    c.post(f"/api/onboarding/{pid}/desarchiver", headers=H)
    c.post("/api/clients/statut", json={"id": "PL-1", "statut": "ACTIF"}, headers=H)
    assert [x["id"] for x in c.get("/api/lettres").json()["lettres"]] == [lid]
    assert [x["pid"] for x in c.get("/api/onboarding").json()["clients"]] == [pid]
    assert sorted(noms_clients(c)) == ["ATELIER DUPAIN", "NOUVELLE SAS"]
    assert c.get("/api/archives").json() == {"lettres": [], "onboarding": [], "clients": []}


def test_remettre_un_client_en_onboarding_dans_le_pipeline_puis_ctrl_z(app):
    c, pid = client_onboarding(app, "NOUVELLE SAS")
    c.post(f"/api/prospects/{pid}/honoraires", json={"lignes": [{"libelle": "Compta", "montant": "100", "unite": "mois"}]}, headers=H)
    lid = c.post("/api/lettres", json=LETTRE, headers=H).json()["lettre"]["id"]
    c.post(f"/api/onboarding/{pid}/envoyer", json={}, headers=H)
    jeton = lien_envoye()
    pub = app["client"]()
    pub.post(f"/api/onboarding/public/{jeton}/brouillon", json={"reponses": {"prenom": "Jean"}, "etape": 1})
    pub.post(f"/api/onboarding/public/{jeton}/fichier", data={"champ": "piece_identite"}, files={"fichier": ("cni.pdf", b"%PDF-1.4 cni", "application/pdf")})
    avant = prospect(c, pid)
    t = c.get("/api/tableau-de-bord").json()
    assert t["prospects"]["en_cours"] == 0 and t["clients"]["onboarding"] == 1
    # Refus : étape inconnue, dossier qui n'est pas un client en onboarding
    assert c.post(f"/api/prospects/{pid}/pipeline", json={"etape": "SIGNE"}, headers=H).status_code == 422
    autre = creer(c, "AUTRE SAS")
    assert c.post(f"/api/prospects/{autre}/pipeline", json={}, headers=H).status_code == 409
    # Remis dans le pipeline (par défaut : Lettre de mission envoyée)
    r = c.post(f"/api/prospects/{pid}/pipeline", json={}, headers=H).json()
    assert r["resultat"] is True and r["annulation"]["annuler"] == "NOUVELLE SAS : Remis dans le pipeline (étape Lettre de mission envoyée)."
    p = prospect(c, pid)
    assert p["statut"] == "PROSPECT" and p["etape"] == "LETTRE_ENVOYEE" and p["historique"][-1]["texte"] == "Remis dans le pipeline (étape Lettre de mission envoyée)."
    assert p["signee_le"] == "2026-11-20" and p["remises_pipeline"][0]["signee_le"] == "2026-11-20"  # rien d'effacé, signature d'avant gardée
    assert p["honoraires"] == avant["honoraires"] and p["contacts"] == avant["contacts"] and p["recurrent"] == 1200
    assert [x["id"] for x in c.get("/api/lettres").json()["lettres"]] == [lid]
    # Quitte Clients et Onboarding ; le questionnaire est interrompu, rien n'est supprimé
    assert "NOUVELLE SAS" not in noms_clients(c) and c.get("/api/onboarding").json()["clients"] == []
    assert pub.get(f"/api/onboarding/public/{jeton}").status_code == 410 and pub.get(f"/onboarding/{jeton}").status_code == 410
    d = json.load(open(os.path.join(DOSSIER, "onboarding", pid, "dossier.json"), encoding="utf-8"))
    assert d["reponses"]["prenom"] == "Jean" and len(d["fichiers"]) == 1
    # Tableau de bord et graphiques : de nouveau un prospect
    t = c.get("/api/tableau-de-bord").json()
    assert t["prospects"]["en_cours"] == 2 and t["prospects"]["gain"] == 1200 and t["clients"] == {"actifs": 1, "onboarding": 0}
    assert next(e for e in t["prospects"]["etapes"] if e["code"] == "LETTRE_ENVOYEE")["n"] == 1
    g = t["graphiques"]
    assert [e["n"] for e in g["entonnoir"]] == [2, 1, 1, 1, 0] and g["honoraires"]["cumul_annee"] == 0
    # Ctrl+Z : de retour en onboarding, le questionnaire repart tel quel (même lien, brouillon et pièce)
    assert c.post("/api/annuler", headers=H).status_code == 200
    p = prospect(c, pid)
    assert p["statut"] == "CLIENT" and p["onboarding"] == "EN_COURS" and "remises_pipeline" not in p
    assert "NOUVELLE SAS" in noms_clients(c) and [x["pid"] for x in c.get("/api/onboarding").json()["clients"]] == [pid]
    assert pub.get(f"/api/onboarding/public/{jeton}").json()["reponses"]["prenom"] == "Jean"
    # Ctrl+Y puis nouvelle signature : client en onboarding, même questionnaire, ancienne signature dans l'historique
    assert c.post("/api/retablir", headers=H).status_code == 200 and prospect(c, pid)["statut"] == "PROSPECT"
    c.post(f"/api/prospects/{pid}/signee", json={"le": "2026-11-27"}, headers=H)
    p = prospect(c, pid)
    assert p["statut"] == "CLIENT" and p["signee_le"] == "2026-11-27" and p["remises_pipeline"][0]["signee_le"] == "2026-11-20"
    v = c.get(f"/api/onboarding/{pid}").json()["client"]
    assert v["statut"] == "ENVOYE" and jeton in v["lien"] and pub.get(f"/api/onboarding/public/{jeton}").status_code == 200


def test_client_remis_quitte_aussi_sa_ligne_pennylane_et_sharepoint(app):
    json.dump({"maj": "05/11/2026", "t": int(time.time()), "dossiers": ["ATELIER DUPAIN"], "juridique": [], "societe": [], "compta_annees": {}},
              open(os.path.join(DOSSIER, "dossiers-reseau.json"), "w", encoding="utf-8"))
    c, pid = client_onboarding(app, "ATELIER DUPAIN")  # même nom que le client Pennylane PL-1
    dupain = next(x for x in c.get("/api/clients").json()["clients"] if x["nom"] == "ATELIER DUPAIN")
    assert dupain["id"] == "PL-1" and dupain["pid"] == pid and dupain["statut"] == "ONBOARDING"
    c.post(f"/api/prospects/{pid}/pipeline", json={"etape": "PROPOSITION_ENVOYEE"}, headers=H)
    assert prospect(c, pid)["etape"] == "PROPOSITION_ENVOYEE"
    assert noms_clients(c) == []  # ni la ligne Pennylane, ni un client « SharePoint » pour son dossier
    c.post("/api/annuler", headers=H)
    assert noms_clients(c) == ["ATELIER DUPAIN"]
    # Seul un client en onboarding se remet dans le pipeline (client Pennylane ou SharePoint sans fiche : pas de pid, pas d'action)
    c.post(f"/api/prospects/{pid}/onboarding-termine", headers=H)
    assert c.post(f"/api/prospects/{pid}/pipeline", json={}, headers=H).status_code == 409  # client actif : non plus
