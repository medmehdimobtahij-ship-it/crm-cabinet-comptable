"""Tableau de bord : période choisie (Ce mois, 3 mois, 12 mois, Année) et comparaison à la période précédente.

GET /api/tableau-de-bord?periode=… (clé « periode ») ; les graphiques suivent la même période. Mêmes fixtures que test_api.py.
"""
from datetime import date, datetime
from zoneinfo import ZoneInfo

from test_api import H, app, connecter, serveur  # noqa: F401
from test_tableau_graphiques import antidater, mois_decale, nouveau


def decaler(d, n):
    """Même jour n mois plus tôt (ramené au dernier jour du mois si besoin)."""
    m = mois_decale(date(d.year, d.month, 1), n)
    suivant = mois_decale(m, -1)
    return date(m.year, m.month, min(d.day, (suivant - m).days))


def test_periode_tableau_de_bord(app):
    c = connecter(app)
    auj = datetime.now(ZoneInfo("Europe/Paris")).date()
    defaut = c.get("/api/tableau-de-bord").json()
    assert defaut["periode"]["code"] == "12mois" and defaut["periode"]["debut"] == mois_decale(auj, 11).isoformat()
    assert c.get("/api/tableau-de-bord?periode=nimporte").json()["periode"]["code"] == "12mois"

    recent = nouveau(c, "RECENT", "SITE_INTERNET", mensuel=100)   # entré ce mois, signé ce mois
    avant = nouveau(c, "AVANT", "RESEAU", mensuel=50)             # entré et signé le mois dernier
    perdu = nouveau(c, "PERDU", "SITE_INTERNET")                  # entré ce mois, perdu ce mois
    encours = nouveau(c, "EN COURS", "SITE_INTERNET")             # entré ce mois, toujours prospect
    c.post(f"/api/prospects/{recent}/signee", json={"le": auj.isoformat()}, headers=H)
    le_avant = decaler(auj, 1).isoformat()
    c.post(f"/api/prospects/{avant}/signee", json={"le": le_avant}, headers=H)
    c.post(f"/api/prospects/{perdu}/perdu", json={"motif": "PRIX"}, headers=H)
    antidater({avant: {"cree_le": le_avant}})

    m = c.get("/api/tableau-de-bord?periode=mois").json()
    T = m["periode"]
    assert (T["debut"], T["fin"]) == (auj.isoformat()[:8] + "01", auj.isoformat())
    assert (T["prec_debut"], T["prec_fin"]) == (mois_decale(auj, 1).isoformat(), le_avant)
    assert T["pas"] == "semaine" and T["serie"][0]["debut"] == T["debut"] and T["serie"][-1]["fin"] == auj.isoformat()
    assert T["kpi"] == {"nouveaux": [3, 1], "signes": [1, 1], "honoraires": [1200, 600], "perdus": [1, 0]}
    assert T["transformation"] == {"entres": 3, "signes": 1, "en_cours": 1, "perdus": 1}
    assert sum(s["nouveaux"] for s in T["serie"]) == 3 and sum(s["gain"] for s in T["serie"]) == 1200
    assert T["signatures"]["total"] == 1 and T["signatures"]["lignes"][0]["nom"] == "RECENT"
    assert T["signatures"]["lignes"][0]["type"] == "Société" and T["signatures"]["lignes"][0]["onboarding"] == "EN_COURS"
    # Les graphiques suivent la période : AVANT (mois dernier) n'y est pas
    g = m["graphiques"]
    assert [x["code"] for x in g["canaux"]] == ["SITE_INTERNET"] and len(g["honoraires"]["mois"]) == 1

    a = c.get("/api/tableau-de-bord?periode=12mois").json()
    assert a["periode"]["pas"] == "mois" and len(a["periode"]["serie"]) == 12
    assert a["periode"]["kpi"]["signes"] == [2, 0] and a["periode"]["transformation"]["entres"] == 4
    assert c.get("/api/tableau-de-bord?periode=annee").json()["periode"]["debut"] == f"{auj.year}-01-01"
    assert c.get("/api/tableau-de-bord?periode=3mois").json()["periode"]["debut"] == mois_decale(auj, 2).isoformat()
