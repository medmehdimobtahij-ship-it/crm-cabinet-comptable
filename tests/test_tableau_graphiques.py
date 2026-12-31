"""Tableau de bord : graphiques commerciaux (canaux, entonnoir, honoraires signés, motifs de perte, complétude des données).

Calculés par GET /api/tableau-de-bord (clé « graphiques »), sur les 12 derniers mois, à partir des fichiers du CRM seulement.
Les prospects sont créés par l'API puis antidatés dans le fichier temporaire (l'API date tout d'aujourd'hui).
Mêmes fixtures que test_api.py (serveur PHP réel, faux Microsoft, données dans un dossier temporaire).
"""
import json
import os
from datetime import date, datetime
from zoneinfo import ZoneInfo

from test_api import DOSSIER, H, MS, app, connecter, serveur  # noqa: F401


def mois_decale(d, n):
    """Premier jour du mois, n mois avant d."""
    m = d.year * 12 + d.month - 1 - n
    return date(m // 12, m % 12 + 1, 1)


def nouveau(c, nom, source="", autre="", mensuel=0):
    d = {"nature": "PROFESSIONNEL", "type_pro": "SOCIETE", "denomination": nom, "origine": "EXISTANTE", "source": source,
         "contact": {"nom": "Dupont", "email": "d@exemple.fr", "role": "REPRESENTANT_LEGAL"}}
    if autre:
        d["source_autre"] = autre
    r = c.post("/api/prospects", json=d, headers=H)
    assert r.status_code == 200, r.text
    pid = r.json()["resultat"]
    if mensuel:
        c.post(f"/api/prospects/{pid}/honoraires", json={"lignes": [{"libelle": "Compta", "montant": str(mensuel), "unite": "mois"}]}, headers=H)
    return pid


def antidater(dates):
    """dates : {pid: {champ: valeur}} ; « perte_le » change la date de perte."""
    f = os.path.join(DOSSIER, "prospects.json")
    with open(f, encoding="utf-8") as x:
        ps = json.load(x)
    for p in ps:
        for k, v in dates.get(p["id"], {}).items():
            if k == "perte_le":
                p["perte"]["le"] = v
            elif v is None:
                p.pop(k, None)
            else:
                p[k] = v
    with open(f, "w", encoding="utf-8") as x:
        json.dump(ps, x, ensure_ascii=False)


def test_graphiques_tableau_de_bord(app):
    c = connecter(app)
    auj = datetime.now(ZoneInfo("Europe/Paris")).date()
    vide = c.get("/api/tableau-de-bord").json()["graphiques"]
    assert vide["canaux"] == [] and [e["n"] for e in vide["entonnoir"]] == [0] * 5 and vide["pertes"] == {"total": 0, "motifs": []}
    assert len(vide["honoraires"]["mois"]) == 12 and vide["honoraires"]["mois"][-1]["mois"] == auj.isoformat()[:7]
    assert vide["honoraires"]["mois"][0]["mois"] == mois_decale(auj, 11).isoformat()[:7] and vide["completude"]["fiches"] == 0

    il_y_a_3 = mois_decale(auj, 3).isoformat()
    vieux = mois_decale(auj, 13).isoformat()  # hors période
    site1 = nouveau(c, "SITE 1", "SITE_INTERNET", mensuel=100)
    site2 = nouveau(c, "SITE 2", "SITE_INTERNET")
    site3 = nouveau(c, "SITE 3", "SITE_INTERNET")
    reco = nouveau(c, "RECO", "RECOMMANDATION", mensuel=250)
    li1 = nouveau(c, "LI 1", "AUTRE", "LinkedIn")
    li2 = nouveau(c, "LI 2", "AUTRE", "linkedin ")
    salon = nouveau(c, "SALON", "AUTRE", "Salon")
    sans = nouveau(c, "SANS SOURCE")
    ancien = nouveau(c, "ANCIEN", "RESEAU", mensuel=500)  # entré, signé et perdu hors période
    perdu_vieux = nouveau(c, "PERDU VIEUX", "RESEAU")
    sans_date = nouveau(c, "SANS DATE", "CONFRERE")

    # Parcours : SITE 1 signé (passé par la proposition), SITE 2 allé jusqu'à la proposition puis revenu au RDV et perdu (prix),
    # RECO signé directement depuis « À qualifier » (compte jusqu'à Signé), LI 1 au RDV, LI 2 perdu (sans réponse) depuis « À qualifier »
    for e in ("RDV_DECOUVERTE", "PROPOSITION_ENVOYEE"):
        c.post(f"/api/prospects/{site1}/deplacer", json={"etape": e}, headers=H)
        c.post(f"/api/prospects/{site2}/deplacer", json={"etape": e}, headers=H)
    c.post(f"/api/prospects/{site2}/deplacer", json={"etape": "RDV_DECOUVERTE"}, headers=H)
    c.post(f"/api/prospects/{site2}/perdu", json={"motif": "PRIX"}, headers=H)
    c.post(f"/api/prospects/{li1}/deplacer", json={"etape": "RDV_DECOUVERTE"}, headers=H)
    c.post(f"/api/prospects/{li2}/perdu", json={"motif": "SANS_REPONSE"}, headers=H)
    c.post(f"/api/prospects/{site1}/signee", json={"le": auj.isoformat()}, headers=H)
    c.post(f"/api/prospects/{reco}/signee", json={"le": il_y_a_3}, headers=H)
    c.post(f"/api/prospects/{ancien}/signee", json={"le": vieux}, headers=H)
    c.post(f"/api/prospects/{perdu_vieux}/perdu", json={"motif": "CONCURRENT"}, headers=H)
    antidater({ancien: {"cree_le": vieux}, perdu_vieux: {"cree_le": vieux, "perte_le": vieux}, sans_date: {"cree_le": ""},
               reco: {"cree_le": mois_decale(auj, 4).isoformat()}})

    avant = len(MS["envoyes"]) + len(MS["lus"])
    g = c.get("/api/tableau-de-bord").json()["graphiques"]
    assert len(MS["envoyes"]) + len(MS["lus"]) == avant  # aucun appel Microsoft

    # Canaux : 8 prospects entrés sur la période (ANCIEN, PERDU VIEUX et SANS DATE exclus), « Non renseigné » en dernier
    canaux = {x["code"]: x for x in g["canaux"]}
    assert [x["code"] for x in g["canaux"]] == ["AUTRE", "SITE_INTERNET", "RECOMMANDATION", "NON_RENSEIGNE"]
    assert canaux["SITE_INTERNET"]["n"] == 3 and canaux["SITE_INTERNET"]["signes"] == 1 and abs(canaux["SITE_INTERNET"]["taux"] - 1 / 3) < 1e-9
    assert canaux["RECOMMANDATION"]["libelle"] == "Recommandation d'un client" and canaux["RECOMMANDATION"]["taux"] == 1
    assert canaux["AUTRE"]["precisions"] == [{"libelle": "LinkedIn", "n": 2}, {"libelle": "Salon", "n": 1}]  # regroupées sans la casse
    assert canaux["NON_RENSEIGNE"]["libelle"] == "Non renseigné" and canaux["NON_RENSEIGNE"]["n"] == 1

    # Entonnoir : étape la plus avancée (historique), client = signé
    assert [(e["libelle"], e["n"]) for e in g["entonnoir"]] == [("À qualifier", 8), ("RDV découverte", 4), ("Proposition", 3),
                                                                 ("Lettre envoyée", 2), ("Signé", 2)]
    assert g["entonnoir"][0]["passage"] is None and g["entonnoir"][1]["passage"] == 0.5 and g["entonnoir"][4]["passage"] == 1
    assert g["entonnoir"][4]["depuis_entree"] == 0.25

    # Honoraires signés par mois (récurrent annuel) et cumul de l'année civile
    mois = {m["mois"]: m for m in g["honoraires"]["mois"]}
    assert mois[auj.isoformat()[:7]] == {"mois": auj.isoformat()[:7], "n": 1, "gain": 1200}
    assert mois[il_y_a_3[:7]] == {"mois": il_y_a_3[:7], "n": 1, "gain": 3000}
    assert sum(m["gain"] for m in g["honoraires"]["mois"]) == 4200  # ANCIEN (hors période) exclu
    assert g["honoraires"]["annee"] == str(auj.year)
    assert g["honoraires"]["cumul_annee"] == 1200 + (3000 if il_y_a_3[:4] == str(auj.year) else 0)

    # Motifs de perte sur la période (PERDU VIEUX exclu)
    assert g["pertes"]["total"] == 2
    assert [(m["libelle"], m["n"], m["part"]) for m in g["pertes"]["motifs"]] == [("Prix", 1, 0.5), ("Pas de réponse", 1, 0.5)]

    # Complétude : toutes les fiches du CRM
    assert g["completude"] == {"fiches": 11, "source": 10, "entree": 10, "clients": 3, "signature": 3}
    antidater({reco: {"signee_le": None}})
    assert c.get("/api/tableau-de-bord").json()["graphiques"]["completude"]["signature"] == 2
