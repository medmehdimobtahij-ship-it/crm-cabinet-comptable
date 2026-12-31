<?php
/**
 * CRM Cabinet (PHP) : point d'entrée unique. Sert la page de l'interface, la page publique du questionnaire d'onboarding et
 * l'API (/api/…) ; les fichiers de l'interface (app.js, styles.css, logo) sont servis directement par le serveur web.
 * Données dans ../data (../data-demo en mode démo), jamais publiques.
 */
declare(strict_types=1);

ini_set('display_errors', '0');
ini_set('expose_php', '0');
header_remove('X-Powered-By');
$demo = in_array(strtolower((string)getenv('CRM_DEMO')), ['1', 'true', 'oui'], true);  // la démo n'appelle aucun service : curl inutile
$manquantes = array_values(array_filter($demo ? ['openssl', 'zip', 'dom', 'mbstring', 'json'] : ['curl', 'openssl', 'zip', 'dom', 'mbstring', 'json'],
    fn($e) => !extension_loaded($e)));
if ($manquantes || PHP_VERSION_ID < 80200) {  // hébergement mal réglé : on le dit clairement plutôt qu'une page blanche
    http_response_code(500);
    header('Content-Type: text/plain; charset=utf-8');
    exit('CRM Cabinet : PHP 8.2 ou plus récent est nécessaire (ici ' . PHP_VERSION . ')'
        . ($manquantes ? ', avec les extensions : ' . implode(', ', $manquantes) . ' (php.ini : lignes extension=…).' : '.'));
}
$src = dirname(__DIR__) . '/src';
$methode = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$chemin = (string)parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);

// Page publique du questionnaire d'onboarding (client, sans session) : à part de tout le reste, seul onboarding.php est chargé.
if (preg_match('#^/(onboarding/[0-9a-f]{48}|api/onboarding/public/[0-9a-f]{48}(/[a-z]+)?)$#', $chemin)) {
    require "$src/noyau.php";
    require "$src/onboarding.php";
    onboarding_public($methode, $chemin);  // répond et s'arrête, 16 Mo au plus pour un dépôt de fichier, 512 Ko sinon
}

foreach (['noyau', 'comptes', 'securite', 'donnees', 'modules', 'lettres', 'outlook', 'sharepoint', 'import', 'pennylane', 'pennylane_mcp', 'jesignexpert',
    'onboarding', 'onboarding_catalogue', 'pdf', 'onboarding_cabinet', 'api', 'demo'] as $m) {
    require "$src/$m.php";
}
demo_initialiser();  // mode démo : données fictives créées au premier lancement (rien sinon)

// En-têtes de sécurité (OWASP) : rien d'extérieur ne s'exécute, la page ne s'affiche dans aucun cadre, rien ne fuit vers d'autres sites.
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: same-origin');
header("Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; "
    . "connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
header('Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()');
header('Cross-Origin-Opener-Policy: same-origin');
header('Cross-Origin-Resource-Policy: same-origin');
if (en_https()) {
    header('Strict-Transport-Security: max-age=63072000; includeSubDomains');
}

// Adresses des pages de l'interface (une par page, fiche ou section des Paramètres) : toutes servent page.html, app.js lit l'adresse.
// Fiches : l'identifiant, suivi ou non du nom lisible (« <id>--atelier-dupain »). Liste blanche stricte : un autre chemin reste « Introuvable ». /onboarding/client/<pid> (fiche interne) ne peut pas être pris pour
// la page publique /onboarding/<jeton de 48 caractères hex>, traitée plus haut.
const PAGES_APPLI = '#^/(?:tableau-de-bord|propositions|lettres-de-mission'
    . '|pipeline(?:/[A-Za-z0-9_-]{1,150}(?:/(?:infos|echanges|contacts|ancien|historique))?)?'
    . '|clients(?:/[A-Za-z0-9_-]{1,150})?'
    . '|onboarding(?:/client/[A-Za-z0-9_-]{1,150})?'
    . '|parametres(?:/(?:equipe|relances|onboarding|archives|pennylane|jse|messagerie|securite))?)/?$#';

if (!str_starts_with($chemin, '/api/')) {
    if ($chemin === '/' || $chemin === '/index.html' || preg_match(PAGES_APPLI, $chemin)) {
        if (in_array($chemin, ['/', '/index.html'], true) && microsoft_flux_attendu((string)($_GET['state'] ?? ''))) {  // retour de la page Microsoft : connexion au CRM
            (new Api())->retour_microsoft();
        }
        if (MODE_DEMO && isset($_GET['demo'])) {  // démo seulement : connexion directe au compte de démonstration (captures d'écran)
            ouvrir_session(['identifiant' => DEMO_IDENTIFIANT, 'nom' => DEMO_NOM], 'mot_de_passe');
            $page = preg_replace('#[^a-z/-]#', '', (string)($_GET['page'] ?? ''));
            redirection('/' . (preg_match(PAGES_APPLI, "/$page") ? $page : 'tableau-de-bord'));
        }
        if ($chemin === '/' && ($_SERVER['QUERY_STRING'] ?? '') === '') {  // accueil : le tableau de bord (les retours ?microsoft=, ?pennylane= restent sur /)
            redirection('/tableau-de-bord');
        }
        header('Content-Type: text/html; charset=utf-8');
        header('Cache-Control: no-cache');
        readfile("$src/page.html");
        exit;
    }
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    exit('Introuvable.');
}

try {
    $maxi = $chemin === '/api/clients/import' ? 8 : (str_ends_with($chemin, '/jesignexpert/signee') ? 24 : 2);  // Mo ; signee = PDF signé + preuve
    if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > $maxi * 1024 * 1024) {
        arret(413, 'Envoi trop volumineux.');
    }
    (new Api())->traiter($methode, $chemin);
} catch (Arret $e) {
    json_reponse($e->statut, $e->corps);
} catch (ErreurSaisie $e) {
    json_reponse(422, ['champs' => $e->champs]);
} catch (Throwable $e) {
    error_log('CRM Cabinet : ' . $e);
    json_reponse(500, ['erreur' => 'Erreur du serveur.']);
}
