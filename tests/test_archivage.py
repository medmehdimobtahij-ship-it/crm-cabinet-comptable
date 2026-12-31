"""Archiver plutôt que supprimer (1.9.0) : lettres de mission, signature JeSignExpert interrompue puis reprise, onboarding
interrompu / repris / archivé, restauration d'une lettre depuis une sauvegarde. Rien n'est jamais supprimé, ni dans le CRM ni
dans SharePoint (le faux Microsoft note toute demande de suppression)."""
import json
import os
import re
import shutil
import subprocess
import tempfile

from test_api import (DOSSIER, H, MS, PHP, RACINE, SP, app, client_onboarding, connecter, connecter_boite, lien_envoye,  # noqa: F401
                      serveur, sp_ajouter, sp_enfant)

LETTRE = {"valeurs": {"modele": "ETABLISSEMENT", "type": "SOCIETE", "denomination": "Atelier Dupain SAS"}}
SIGNATAIRE = {"prenom": "Jean", "nom": "Dupont", "email": "jean@acme.fr"}
REPONSES = {"prenom": "Jean", "nom": "Dupont", "email": "jean@acme.fr", "telephone": "06 12 34 56 78", "nationalite": "Française", "adresse": "1 rue X",
            "ville": "Paris", "cp": "75001", "date_naissance": "1980-05-01", "ville_naissance": "Lyon", "cp_naissance": "69001", "pays_naissance": "France",
            "situation_matrimoniale": "Marié(e)", "activite": "Distribution", "ancien_cabinet": "Oui", "salaries": "Oui"}


def lettre_avec_pdf(c):
    lid = c.post("/api/lettres", json=LETTRE, headers=H).json()["lettre"]["id"]
    e = c.post(f"/api/lettres/{lid}/pdf", headers=H).json()["lettre"]
    assert e["pdf"] is True, e
    return lid, e


def dossier_sp(*chemin):
    """Identifiant du dossier du faux SharePoint au bout de Lettres de mission › … (ou None)."""
    i = "lm"
    for nom in chemin:
        i = sp_enfant(i, nom)
        if i is None:
            return None
    return i


def noms_dans(i):
    return sorted(x["nom"] for x in SP.values() if x["parent"] == i)


def lettre(c, lid):
    """La lettre, en cours (page Lettres de mission) ou archivée (Paramètres › Archives seulement)."""
    return next(x for x in c.get("/api/lettres").json()["lettres"] + c.get("/api/archives").json()["lettres"] if x["id"] == lid)


def fichiers_crm(lid):
    return sorted(n for n in os.listdir(os.path.join(DOSSIER, "lettres")) if n.startswith(lid))


def test_archiver_desarchiver_une_lettre_avec_sharepoint_aller_retour(app):
    c = connecter(app)
    connecter_boite(c)
    lid, e = lettre_avec_pdf(c)
    origine = dossier_sp("0. Non signees", "ATELIER DUPAIN SAS")
    deposes = e["classement"]["fichiers"]
    assert noms_dans(origine) == sorted(deposes)
    assert c.post(f"/api/lettres/{lid}/jesignexpert", json=SIGNATAIRE, headers=H).status_code == 200
    assert [x["id"] for x in c.get("/api/jesignexpert/file").json()["a_envoyer"]] == [lid]
    avant = fichiers_crm(lid)
    # Archiver : marquée, sortie de la file de l'extension, fichiers SharePoint déplacés (pas copiés, pas supprimés)
    r = c.post(f"/api/lettres/{lid}/archiver", headers=H).json()
    a = r["lettre"]["archivee"]
    assert a["par"] and a["le"] and a["avant"]["jse"] == "a_envoyer"
    archives = dossier_sp("0. Archives", "ATELIER DUPAIN SAS")
    assert archives and noms_dans(archives) == sorted(deposes) and noms_dans(origine) == []
    assert r["lettre"]["archives_sp"] == {"a_faire": False, "erreur": "", "archives": 2, "dossier": "Lettres de mission › 0. Archives › ATELIER DUPAIN SAS",
                                          "introuvables": []}
    assert lettre(c, lid)["archivee"] and fichiers_crm(lid) == avant  # rien n'est effacé dans le CRM
    assert c.get("/api/jesignexpert/file").json()["a_envoyer"] == []
    assert c.post(f"/api/lettres/{lid}/pdf", headers=H).status_code == 409  # archivée : plus rien ne la modifie
    assert c.post(f"/api/lettres/{lid}/archiver", headers=H).status_code == 200  # deux fois : sans effet
    assert noms_dans(archives) == sorted(deposes)
    # Désarchiver : exactement comme avant, fichiers remis à leur place sous leur nom
    sp_ajouter(origine, "autre.txt")
    r = c.post(f"/api/lettres/{lid}/desarchiver", headers=H).json()
    assert r["lettre"]["archivee"] is None and r["lettre"]["jse"]["etat"] == "a_envoyer"
    assert noms_dans(origine) == sorted(deposes + ["autre.txt"]) and noms_dans(archives) == []
    assert r["lettre"]["classement"]["fichiers"] == deposes
    assert [x["id"] for x in c.get("/api/jesignexpert/file").json()["a_envoyer"]] == [lid]
    # Deuxième aller-retour : les fichiers sont retrouvés par leur identifiant
    c.post(f"/api/lettres/{lid}/archiver", headers=H)
    assert noms_dans(archives) == sorted(deposes)
    c.post(f"/api/lettres/{lid}/desarchiver", headers=H)
    assert noms_dans(origine) == sorted(deposes + ["autre.txt"])
    assert len(MS["deplacements"]) == 8 and not MS.get("suppressions")


def test_ancienne_route_supprimer_archive_sans_rien_supprimer(app):
    c = connecter(app)
    connecter_boite(c)
    lid, e = lettre_avec_pdf(c)
    origine = dossier_sp("0. Non signees", "ATELIER DUPAIN SAS")
    perdu = e["classement"]["fichiers"][0]
    del SP[sp_enfant(origine, perdu)]  # effacé à la main dans SharePoint entre-temps
    avant = fichiers_crm(lid)
    s = connecter(app, "paul")  # boîte Microsoft pas connectée : archivée quand même, SharePoint « à faire »
    r = s.post(f"/api/lettres/{lid}/supprimer", headers=H)
    assert r.status_code == 200 and r.json()["lettre"]["archivee"]
    sp = r.json()["lettre"]["archives_sp"]
    assert sp["a_faire"] is True and "Connectez votre boîte" in sp["erreur"]
    assert fichiers_crm(lid) == avant and c.get("/api/lettres").json()["lettres"] == []  # archivée : seulement dans les archives
    assert [x["id"] for x in c.get("/api/archives").json()["lettres"]] == [lid]
    assert noms_dans(origine) == [e["classement"]["fichiers"][1]]  # rien de bougé tant que ce n'est pas fait
    r = c.post(f"/api/lettres/{lid}/archives-sharepoint", headers=H).json()  # relancé par quelqu'un de connecté
    assert r["lettre"]["archives_sp"]["a_faire"] is False and r["lettre"]["archives_sp"]["archives"] == 1
    assert r["lettre"]["archives_sp"]["introuvables"] == [perdu]  # noté, sans bloquer
    assert noms_dans(dossier_sp("0. Archives", "ATELIER DUPAIN SAS")) == [e["classement"]["fichiers"][1]]
    assert not MS.get("suppressions")
    php = open(os.path.join(RACINE, "src", "lettres.php"), encoding="utf-8").read()
    assert "lettres_supprimer" not in php and "unlink" not in php


def test_signature_interrompue_puis_reprise_et_file_de_l_extension(app):
    c = connecter(app)
    connecter_boite(c)
    lid, _ = lettre_avec_pdf(c)
    c.post(f"/api/lettres/{lid}/jesignexpert", json=SIGNATAIRE, headers=H)
    j = c.post(f"/api/lettres/{lid}/jesignexpert/interrompre", headers=H).json()["lettre"]["jse"]
    assert j["etat"] == "interrompue" and j["avant"] == "a_envoyer" and j["a_annuler"] is False
    assert c.get("/api/jesignexpert/file").json()["a_envoyer"] == []  # l'extension ne la prend plus
    assert c.post(f"/api/lettres/{lid}/jesignexpert", json=SIGNATAIRE, headers=H).status_code == 409
    j = c.post(f"/api/lettres/{lid}/jesignexpert/reprendre", headers=H).json()["lettre"]["jse"]
    assert j["etat"] == "a_envoyer" and j["signataire"]["email"] == "jean@acme.fr"
    assert [x["id"] for x in c.get("/api/jesignexpert/file").json()["a_envoyer"]] == [lid]
    # Déjà chez JeSignExpert : interrompue, plus suivie, « pensez à annuler l'envoi » avec le lien de l'envoi
    c.post(f"/api/lettres/{lid}/jesignexpert/preparee", json={"transaction": "777"}, headers=H)
    c.post(f"/api/lettres/{lid}/jesignexpert/envoyee", json={"transaction": "777"}, headers=H)
    assert [x["id"] for x in c.get("/api/jesignexpert/file").json()["en_cours"]] == [lid]
    j = c.post(f"/api/lettres/{lid}/jesignexpert/interrompre", headers=H).json()["lettre"]["jse"]
    assert j["etat"] == "interrompue" and j["avant"] == "envoyee" and j["a_annuler"] is True and j["lien"].endswith("/transaction/777")
    assert c.get("/api/jesignexpert/file").json()["en_cours"] == []
    # Un événement tardif de l'extension ne relance rien
    j = c.post(f"/api/lettres/{lid}/jesignexpert/statut", json={"statut": "inProgress"}, headers=H).json()["lettre"]["jse"]
    assert j["etat"] == "interrompue" and j["avant"] == "envoyee"
    r = c.post(f"/api/lettres/{lid}/jesignexpert/signee", files={"fichier": ("s.pdf", b"%PDF-1.4 signe", "application/pdf")}, headers=H)
    assert r.status_code == 409
    j = c.post(f"/api/lettres/{lid}/jesignexpert/reprendre", headers=H).json()["lettre"]["jse"]
    assert j["etat"] == "envoyee" and j["transaction"] == "777"
    # L'ancien « annuler » n'efface plus la demande : il interrompt
    j = c.post(f"/api/lettres/{lid}/jesignexpert/annuler", headers=H).json()["lettre"]["jse"]
    assert j["etat"] == "interrompue" and j["signataire"]["nom"] == "Dupont"
    assert c.get("/api/jesignexpert").json()["compteurs"]["interrompue"] == 1
    # L'extension de navigateur n'est pas publiée : son téléchargement répond clairement « non fournie »
    r = c.get("/api/jesignexpert/extension.zip")
    assert r.status_code == 404 and "non fournie" in r.json()["erreur"]


def test_onboarding_interrompu_repris_puis_archive(app):
    c, pid = client_onboarding(app, "Atelier Dupain SAS")
    c.post(f"/api/onboarding/{pid}/envoyer", json={}, headers=H)
    ancien = lien_envoye()
    pub = app["client"]()
    pub.post(f"/api/onboarding/public/{ancien}/brouillon", json={"reponses": {"prenom": "Jean"}, "etape": 1})
    pub.post(f"/api/onboarding/public/{ancien}/fichier", data={"champ": "piece_identite"}, files={"fichier": ("cni.pdf", b"%PDF-1.4 cni", "application/pdf")})
    # Interrompre : le lien n'est plus actif, rien n'est perdu
    v = c.post(f"/api/onboarding/{pid}/interrompre", headers=H).json()["client"]
    assert v["statut"] == "INTERROMPU" and v["lien"] == "" and v["interrompu"]["le"]
    page = pub.get(f"/onboarding/{ancien}")
    assert page.status_code == 410 and "plus actif" in page.text and "Contactez le cabinet" in page.text
    assert pub.get(f"/api/onboarding/public/{ancien}").status_code == 410
    d = json.load(open(os.path.join(DOSSIER, "onboarding", pid, "dossier.json"), encoding="utf-8"))
    assert d["reponses"]["prenom"] == "Jean" and len(d["fichiers"]) == 1
    assert c.post(f"/api/onboarding/{pid}/interrompre", headers=H).status_code == 409
    # Reprendre : nouveau lien à copier, le client repart de son brouillon
    MS["envoyes"].clear()
    v = c.post(f"/api/onboarding/{pid}/reprendre", headers=H).json()["client"]
    assert v["statut"] == "ENVOYE" and v["lien"] and ancien not in v["lien"] and MS["envoyes"] == []  # aucun mail
    nouveau = re.search(r"/onboarding/([0-9a-f]{48})", v["lien"]).group(1)
    assert pub.get(f"/api/onboarding/public/{nouveau}").json()["reponses"]["prenom"] == "Jean"
    assert pub.get(f"/api/onboarding/public/{ancien}").status_code == 404
    # Reçu, rangé dans SharePoint, puis archivé : les pièces vont dans Pieces onboarding › 0. Archives › client
    pub.post(f"/api/onboarding/public/{nouveau}/fichier", data={"champ": "rib"}, files={"fichier": ("rib.pdf", b"%PDF-1.4 rib", "application/pdf")})
    r = pub.post(f"/api/onboarding/public/{nouveau}/envoyer", json={"reponses": REPONSES})
    assert r.status_code == 200, r.text
    rangement = c.post(f"/api/onboarding/{pid}/ranger", json={}, headers=H).json()["client"]["rangement"]
    client_sp = sp_enfant("po", "ATELIER DUPAIN SAS")
    assert noms_dans(client_sp) == sorted(rangement["fichiers"])
    sur_disque = sorted(os.listdir(os.path.join(DOSSIER, "onboarding", pid)))
    r = c.post(f"/api/onboarding/{pid}/archiver", headers=H).json()["client"]
    assert r["archive"]["statut_avant"] == "RANGE" and r["archives_sp"]["archives"] == len(rangement["fichiers"])
    archives = sp_enfant(sp_enfant("po", "0. Archives"), "ATELIER DUPAIN SAS")
    assert noms_dans(archives) == sorted(rangement["fichiers"]) and noms_dans(client_sp) == []
    liste = c.get("/api/onboarding").json()
    assert liste["clients"] == [] and "archives" not in liste  # archivé : seulement dans Paramètres › Archives
    assert [x["pid"] for x in c.get("/api/archives").json()["onboarding"]] == [pid]
    assert c.post(f"/api/onboarding/{pid}/envoyer", json={}, headers=H).status_code == 409
    assert sorted(os.listdir(os.path.join(DOSSIER, "onboarding", pid))) == sur_disque
    # Désarchiver : de retour dans la liste, pièces remises à leur place
    r = c.post(f"/api/onboarding/{pid}/desarchiver", headers=H).json()["client"]
    assert r["archive"] is None and noms_dans(client_sp) == sorted(rangement["fichiers"]) and noms_dans(archives) == []
    assert [x["pid"] for x in c.get("/api/onboarding").json()["clients"]] == [pid]
    assert c.post(f"/api/onboarding/{pid}/supprimer", headers=H).status_code == 404  # pas de suppression possible
    assert not MS.get("suppressions")


def test_archiver_un_onboarding_en_cours_coupe_le_lien(app):
    c, pid = client_onboarding(app, "NOUVELLE SAS")
    c.post(f"/api/onboarding/{pid}/envoyer", json={}, headers=H)
    jeton = lien_envoye()
    r = c.post(f"/api/onboarding/{pid}/archiver", headers=H).json()["client"]
    assert r["statut"] == "INTERROMPU" and r["archive"]["statut_avant"] == "ENVOYE"
    assert app["client"]().get(f"/onboarding/{jeton}").status_code == 410
    assert c.post(f"/api/onboarding/{pid}/reprendre", headers=H).status_code == 409  # archivé : désarchiver d'abord
    c.post(f"/api/onboarding/{pid}/desarchiver", headers=H)
    assert c.post(f"/api/onboarding/{pid}/reprendre", headers=H).json()["client"]["statut"] == "ENVOYE"
    # Un dossier jamais envoyé s'archive aussi (rien à couper)
    c2, pid2 = client_onboarding(app, "AUTRE SAS")
    assert c2.post(f"/api/onboarding/{pid2}/archiver", headers=H).json()["client"]["statut"] == "NON_ENVOYE"


def test_restaurer_une_lettre_depuis_une_sauvegarde(app, serveur):
    c = connecter(app)
    connecter_boite(c)
    lid, e = lettre_avec_pdf(c)
    sauvegarde = tempfile.mkdtemp(prefix="crm-sauvegarde-")
    shutil.copytree(DOSSIER, os.path.join(sauvegarde, "data"))
    # Comme une lettre « test » supprimée avant la 1.9.0 : sortie de l'index, fichiers effacés (dossier de test seulement)
    index = os.path.join(DOSSIER, "lettres", "index.json")
    json.dump([x for x in json.load(open(index, encoding="utf-8")) if x["id"] != lid], open(index, "w", encoding="utf-8"))
    for n in fichiers_crm(lid):
        os.remove(os.path.join(DOSSIER, "lettres", n))
    assert c.get("/api/lettres").json()["lettres"] == []
    cmd = [PHP, "outils/restaurer_lettre.php", os.path.join(sauvegarde, "data"), lid]
    r = subprocess.run(cmd, cwd=RACINE, env=serveur["env"], capture_output=True, text=True, encoding="utf-8")
    assert r.returncode == 0, r.stderr
    assert "restaurée" in r.stdout and f"{lid}.docx" in r.stdout
    l = lettre(c, lid)
    assert l["archivee"]["par"] == "Restauration" and l["archives_sp"]["a_faire"] is True and l["pdf"] is True
    assert fichiers_crm(lid) == sorted([f"{lid}.docx", f"{lid}.pdf"])
    r2 = subprocess.run(cmd, cwd=RACINE, env=serveur["env"], capture_output=True, text=True, encoding="utf-8")
    assert r2.returncode == 1 and "existe déjà" in r2.stderr  # jamais d'écrasement
    assert len(c.get("/api/archives").json()["lettres"]) == 1 and c.get("/api/lettres").json()["lettres"] == []
    # Ses fichiers SharePoint (jamais supprimés) se rangent dans les archives au clic
    r = c.post(f"/api/lettres/{lid}/archives-sharepoint", headers=H).json()["lettre"]
    assert r["archives_sp"]["a_faire"] is False and r["archives_sp"]["archives"] == 2
    assert noms_dans(dossier_sp("0. Archives", "ATELIER DUPAIN SAS")) == sorted(e["classement"]["fichiers"])
    assert c.post(f"/api/lettres/{lid}/desarchiver", headers=H).json()["lettre"]["archivee"] is None
    assert noms_dans(dossier_sp("0. Non signees", "ATELIER DUPAIN SAS")) == sorted(e["classement"]["fichiers"])
    shutil.rmtree(sauvegarde, ignore_errors=True)
