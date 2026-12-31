"""Une adresse par page (1.12.0) : le serveur sert la page de l'interface sur les chemins de l'application (liste blanche),
garde l'API, les fichiers de l'interface et la page publique d'onboarding intacts ; tout autre chemin reste « Introuvable »."""
from test_api import H, app, connecter, connecter_boite, creer, lien_envoye, serveur  # noqa: F401

PAGES = ["/tableau-de-bord", "/pipeline", "/propositions", "/lettres-de-mission", "/onboarding", "/clients", "/parametres",
         "/pipeline/0123456789abcdef0123456789abcdef", "/pipeline/0123456789abcdef0123456789abcdef/echanges",
         "/pipeline/0123456789abcdef0123456789abcdef/historique", "/clients/PL-1", "/clients/CSV-9a86d57b995d",
         "/onboarding/client/0123456789abcdef0123456789abcdef", "/pipeline/", "/index.html",
         "/pipeline/0123456789abcdef0123456789abcdef--acme-sas/echanges", "/clients/PL-1--atelier-dupain",
         "/onboarding/client/0123456789abcdef0123456789abcdef--beta-conseil"] + [
    f"/parametres/{s}" for s in ("equipe", "relances", "onboarding", "archives", "pennylane", "jse", "messagerie", "securite")]

INCONNUS = ["/inconnu", "/pipelines", "/pipeline/x/y/z", "/pipeline/abc/inconnu", "/parametres/inconnue", "/clients/a/b",
            "/onboarding/client", "/onboarding/abc", "/onboarding/" + "0" * 47, "/onboarding/client/x/y", "/tableau-de-bord/x",
            "/propositions/1", "/lettres-de-mission/x", "/clients/a.b", "/clients/PL-1--Atelier Dupain", "/pipeline/%3Cscript%3E", "/src/page.html", "/data/comptes.json", "/parametres/poste"]


def test_pages_de_l_application_servent_l_interface(app):
    c = app["client"]()
    for chemin in PAGES:
        r = c.get(chemin)
        assert r.status_code == 200, chemin
        assert r.headers["Content-Type"].startswith("text/html") and '<script src="/app.js"' in r.text, chemin
        assert "frame-ancestors 'none'" in r.headers["Content-Security-Policy"] and r.headers["Cache-Control"] == "no-cache", chemin
    # Fichiers de l'interface en chemins absolus : ils ne cassent pas sous /pipeline/<id>
    page = c.get("/pipeline/abc").text
    for f in ('href="/styles.css"', 'href="/logo.svg"', 'src="/app.js"', 'src="/catalogue.js"'):
        assert f in page
    for f in ("/app.js", "/styles.css", "/logo.svg", "/catalogue.js", "/onboarding.js", "/onboarding.css"):
        assert c.get(f).status_code == 200, f


def test_accueil_redirige_vers_le_tableau_de_bord(app):
    c = app["client"]()
    r = c.get("/", allow_redirects=False)
    assert r.status_code == 302 and r.headers["Location"] == "/tableau-de-bord"
    for retour in ("/?microsoft=refuse", "/?pennylane=ok"):  # retours de Microsoft et de Pennylane : la page, sur /, lit le paramètre
        r = c.get(retour, allow_redirects=False)
        assert r.status_code == 200 and "/app.js" in r.text, retour


def test_chemins_inconnus_introuvables(app):
    c = app["client"]()
    for chemin in INCONNUS:
        r = c.get(chemin, allow_redirects=False)
        assert r.status_code == 404, chemin
        assert "app.js" not in r.text, chemin


def test_api_inchangee_et_fermee_sans_session(app):
    c = app["client"]()
    assert c.get("/api/etat").status_code == 401 and c.get("/api/inconnue").status_code in (401, 404)
    c = connecter(app)
    assert c.get("/api/etat", headers=H).status_code == 200


def test_page_publique_d_onboarding_intacte(app):
    c = connecter(app)
    pid = creer(c, "ACME")
    c.post(f"/api/prospects/{pid}/signee", json={"le": "2026-11-20"}, headers=H)
    connecter_boite(c)
    assert c.post(f"/api/onboarding/{pid}/envoyer", json={}, headers=H).status_code == 200
    jeton = lien_envoye()
    pub = app["client"]()
    page = pub.get(f"/onboarding/{jeton}")
    assert page.status_code == 200 and "onboarding.js" in page.text and "app.js" not in page.text  # la page du client, pas le CRM
    assert page.headers["Referrer-Policy"] == "no-referrer" and page.headers["Cache-Control"] == "no-store"
    faux = pub.get("/onboarding/" + "a" * 48)
    assert faux.status_code == 404 and "app.js" not in faux.text  # faux jeton : toujours introuvable, jamais l'interface du CRM
    # La fiche interne de ce client a sa propre adresse, sans collision possible avec la page publique
    interne = pub.get(f"/onboarding/client/{pid}")
    assert interne.status_code == 200 and "/app.js" in interne.text and "onboarding.js" not in interne.text
    assert pub.get(f"/api/onboarding/{pid}").status_code == 401  # l'adresse sert la page ; les données restent derrière la connexion
