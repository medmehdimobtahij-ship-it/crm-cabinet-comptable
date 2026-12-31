<?php
/**
 * Onboarding des nouveaux clients : le questionnaire en ligne du cabinet (il remplace un formulaire en ligne externe), à part du CRM.
 *
 * Ce fichier est le SEUL chargé (avec noyau.php) pour les adresses publiques /onboarding/<jeton> et
 * /api/onboarding/public/<jeton>/… : pas de session, pas de liste de clients, rien du cabinet. Le client ne voit que son
 * prénom, son nom et le questionnaire ; il ne peut qu'écrire son brouillon et déposer ses pièces, jamais rien supprimer.
 * Une fois le questionnaire envoyé, son lien ne montre plus que « bien reçu » : seul le cabinet peut émettre un nouveau lien.
 *
 *   - jeton : 48 caractères hex (24 octets aléatoires), 30 jours, gardé HACHÉ (HMAC avec la clé du serveur), comparé en temps
 *     constant ; gardé aussi CHIFFRÉ (AES-256-GCM, clé du serveur) pour que le CRM puisse recopier le lien tant qu'il vaut ;
 *     un nouveau jeton à chaque envoi ou relance (l'ancien ne marche plus) ; révocable depuis le CRM ;
 *   - limitation : 60 requêtes par 10 minutes par adresse IP et par jeton ; 5 jetons inconnus depuis une adresse = 15 minutes
 *     de blocage ; pot de miel contre les robots ; chaque événement dans le journal de sécurité ;
 *   - fichiers : PDF, JPG, PNG reconnus à leurs premiers octets (HEIC refusé avec un message clair), 15 Mo par fichier, 60 Mo par
 *     dossier, rangés hors du site sous un nom réécrit (data/onboarding/<client>/<id>.<ext>), servis au cabinet seulement.
 *
 * Le questionnaire (sections, champs, obligatoire ou non, par type de dossier) est modifiable dans Paramètres › Onboarding
 * (data/onboarding/questionnaire.json) ; le texte standard est ONB_QUESTIONNAIRE. Le reste (envoi des mails, rangement dans
 * SharePoint, écran du CRM) est dans onboarding_cabinet.php, chargé seulement avec le CRM.
 */
declare(strict_types=1);

const ONB_TYPES = ['SOCIETE' => 'Société', 'EI' => 'Entreprise individuelle', 'PARTICULIER' => 'Particulier'];
const ONB_TYPES_CHAMP = ['texte' => 'Texte', 'email' => 'E-mail', 'telephone' => 'Téléphone', 'date' => 'Date', 'choix' => 'Choix', 'fichier' => 'Fichier',
    'nir' => 'N° de sécurité sociale'];
const ONB_JETON_JOURS = 30;
const ONB_FICHIER_MAX = 15 * 1024 * 1024;
const ONB_DOSSIER_MAX = 60 * 1024 * 1024;
const ONB_FICHIERS_PAR_CHAMP = 5;
const ONB_REQUETES = 60;        // par ONB_FENETRE secondes, par adresse IP et par jeton
const ONB_FENETRE = 600;
const ONB_ESSAIS_INCONNUS = 5;  // jetons inconnus depuis une adresse avant blocage
const ONB_BLOCAGE = 900;
define('ONB_CABINET', CABINET_NOM);  // nom du cabinet affiché au client (réglage « cabinet_nom »)
const ONB_TEXTE_MAX = 300;

/** Le questionnaire standard : 4 pages. La page 1 est celle du cabinet ; les suivantes sont une proposition. */
const ONB_QUESTIONNAIRE = ['sections' => [
    ['id' => 'vous', 'titre' => 'Vous', 'intro' => 'Vos coordonnées et votre état civil, tels qu’ils figurent sur votre pièce d’identité.', 'types' => [], 'champs' => [
        ['id' => 'prenom', 'libelle' => 'Prénom', 'type' => 'texte', 'obligatoire' => true, 'types' => [], 'options' => [], 'aide' => ''],
        ['id' => 'nom', 'libelle' => 'Nom', 'type' => 'texte', 'obligatoire' => true, 'types' => [], 'options' => [], 'aide' => ''],
        ['id' => 'email', 'libelle' => 'Email', 'type' => 'email', 'obligatoire' => true, 'types' => [], 'options' => [], 'aide' => ''],
        ['id' => 'telephone', 'libelle' => 'Numéro de portable', 'type' => 'telephone', 'obligatoire' => true, 'types' => [], 'options' => [], 'aide' => ''],
        ['id' => 'nationalite', 'libelle' => 'Nationalité', 'type' => 'texte', 'obligatoire' => true, 'types' => [], 'options' => [], 'aide' => ''],
        ['id' => 'adresse', 'libelle' => 'Adresse (Personnel)', 'type' => 'texte', 'obligatoire' => true, 'types' => [], 'options' => [], 'aide' => 'Sans le code postal ni la ville'],
        ['id' => 'ville', 'libelle' => 'Ville (Personnel)', 'type' => 'texte', 'obligatoire' => true, 'types' => [], 'options' => [], 'aide' => ''],
        ['id' => 'cp', 'libelle' => 'Code postal (Personnel)', 'type' => 'texte', 'obligatoire' => true, 'types' => [], 'options' => [], 'aide' => ''],
        ['id' => 'date_naissance', 'libelle' => 'Date de naissance', 'type' => 'date', 'obligatoire' => true, 'types' => [], 'options' => [], 'aide' => ''],
        ['id' => 'ville_naissance', 'libelle' => 'Ville de naissance', 'type' => 'texte', 'obligatoire' => true, 'types' => [], 'options' => [], 'aide' => ''],
        ['id' => 'cp_naissance', 'libelle' => 'Code postal de naissance', 'type' => 'texte', 'obligatoire' => true, 'types' => [], 'options' => [], 'aide' => ''],
        ['id' => 'pays_naissance', 'libelle' => 'Pays de naissance', 'type' => 'texte', 'obligatoire' => true, 'types' => [], 'options' => [], 'aide' => ''],
        ['id' => 'situation_matrimoniale', 'libelle' => 'Situation matrimoniale', 'type' => 'choix', 'obligatoire' => true, 'types' => [],
            'options' => ['Célibataire', 'Marié(e)', 'Pacsé(e)', 'Union libre', 'Divorcé(e)', 'Veuf (veuve)'], 'aide' => ''],
        ['id' => 'piece_identite', 'libelle' => 'Copie d’une pièce d’identité/passeport en cours de validité', 'type' => 'fichier', 'obligatoire' => true, 'types' => [], 'options' => [],
            'aide' => 'Recto verso en un fichier PDF.'],
    ]],
    ['id' => 'entreprise', 'titre' => 'Votre entreprise', 'intro' => 'Les documents de votre entreprise. Si un document manque, passez : vous pourrez nous l’envoyer plus tard.', 'types' => ['SOCIETE', 'EI'], 'champs' => [
        ['id' => 'activite', 'libelle' => 'Activité exercée', 'type' => 'texte', 'obligatoire' => true, 'types' => [], 'options' => [], 'aide' => ''],
        ['id' => 'debut_activite', 'libelle' => 'Date de début d’activité', 'type' => 'date', 'obligatoire' => false, 'types' => [], 'options' => [], 'aide' => 'Ou date prévue, si l’entreprise n’est pas encore créée.'],
        ['id' => 'kbis', 'libelle' => 'Extrait Kbis', 'type' => 'fichier', 'obligatoire' => false, 'types' => ['SOCIETE'], 'options' => [], 'aide' => 'De moins de 3 mois. Pas encore immatriculée : passez.'],
        ['id' => 'statuts', 'libelle' => 'Statuts signés', 'type' => 'fichier', 'obligatoire' => false, 'types' => ['SOCIETE'], 'options' => [], 'aide' => ''],
        ['id' => 'avis_sirene', 'libelle' => 'Avis de situation SIRENE (ou extrait RNE)', 'type' => 'fichier', 'obligatoire' => false, 'types' => ['EI'], 'options' => [], 'aide' => 'Téléchargeable sur avis-situation-sirene.insee.fr.'],
        ['id' => 'rib', 'libelle' => 'RIB du compte professionnel', 'type' => 'fichier', 'obligatoire' => true, 'types' => [], 'options' => [], 'aide' => ''],
        ['id' => 'bail', 'libelle' => 'Bail ou titre d’occupation des locaux', 'type' => 'fichier', 'obligatoire' => false, 'types' => ['SOCIETE'], 'options' => [], 'aide' => 'Bail commercial, domiciliation ou attestation de domiciliation chez le dirigeant.'],
        ['id' => 'regime_tva', 'libelle' => 'Régime de TVA', 'type' => 'choix', 'obligatoire' => false, 'types' => [],
            'options' => ['Franchise en base (pas de TVA)', 'Réel simplifié', 'Réel normal', 'Je ne sais pas'], 'aide' => ''],
    ]],
    ['id' => 'comptabilite', 'titre' => 'Comptabilité et social', 'intro' => 'Pour reprendre votre dossier là où il en est. Nous ne vous demandons jamais de mot de passe.', 'types' => ['SOCIETE', 'EI'], 'champs' => [
        ['id' => 'ancien_cabinet', 'libelle' => 'Aviez-vous déjà un expert-comptable ?', 'type' => 'choix', 'obligatoire' => true, 'types' => [],
            'options' => ['Oui', 'Non'], 'aide' => ''],
        ['id' => 'dernier_bilan', 'libelle' => 'Dernier bilan', 'type' => 'fichier', 'obligatoire' => false, 'types' => [], 'options' => [], 'aide' => 'Si l’entreprise a déjà clôturé un exercice.'],
        ['id' => 'derniere_liasse', 'libelle' => 'Dernière liasse fiscale', 'type' => 'fichier', 'obligatoire' => false, 'types' => [], 'options' => [], 'aide' => ''],
        ['id' => 'impots_identifiant', 'libelle' => 'Identifiant de l’espace professionnel impots.gouv', 'type' => 'email', 'obligatoire' => false, 'types' => [], 'options' => [],
            'aide' => 'L’adresse e-mail de connexion seulement, jamais le mot de passe.'],
        ['id' => 'urssaf_numero', 'libelle' => 'Numéro de compte URSSAF', 'type' => 'texte', 'obligatoire' => false, 'types' => [], 'options' => [], 'aide' => ''],
        ['id' => 'salaries', 'libelle' => 'Avez-vous des salariés ?', 'type' => 'choix', 'obligatoire' => true, 'types' => [], 'options' => ['Oui', 'Non', 'Pas encore, mais c’est prévu'], 'aide' => ''],
        ['id' => 'mutuelle', 'libelle' => 'Mutuelle et prévoyance', 'type' => 'texte', 'obligatoire' => false, 'types' => [], 'options' => [], 'aide' => 'Nom des organismes, si des contrats existent.'],
        ['id' => 'banque', 'libelle' => 'Banque professionnelle', 'type' => 'texte', 'obligatoire' => false, 'types' => [], 'options' => [], 'aide' => ''],
    ]],
    ['id' => 'foyer', 'titre' => 'Votre foyer fiscal', 'intro' => 'Pour préparer vos déclarations.', 'types' => ['PARTICULIER'], 'champs' => [
        ['id' => 'nb_personnes', 'libelle' => 'Personnes du foyer', 'type' => 'texte', 'obligatoire' => true, 'types' => [], 'options' => [], 'aide' => 'Conjoint et personnes à charge.'],
        ['id' => 'avis_imposition', 'libelle' => 'Dernier avis d’imposition', 'type' => 'fichier', 'obligatoire' => true, 'types' => [], 'options' => [], 'aide' => ''],
        ['id' => 'derniere_declaration', 'libelle' => 'Dernière déclaration de revenus', 'type' => 'fichier', 'obligatoire' => false, 'types' => [], 'options' => [], 'aide' => ''],
        ['id' => 'revenus_fonciers', 'libelle' => 'Percevez-vous des revenus fonciers (locations) ?', 'type' => 'choix', 'obligatoire' => true, 'types' => [], 'options' => ['Oui', 'Non'], 'aide' => ''],
        ['id' => 'rib_perso', 'libelle' => 'RIB', 'type' => 'fichier', 'obligatoire' => true, 'types' => [], 'options' => [], 'aide' => ''],
    ]],
    ['id' => 'fin', 'titre' => 'Pour finir', 'intro' => '', 'types' => [], 'champs' => [
        ['id' => 'remarques', 'libelle' => 'Autre chose à nous signaler ?', 'type' => 'texte', 'obligatoire' => false, 'types' => [], 'options' => [], 'aide' => ''],
    ]],
]];

/** Modèles des mails automatiques, modifiables dans Paramètres › Onboarding ([sujet, corps]). */
const ONB_MAILS = [
    'invitation' => ['Votre questionnaire d’intégration – {cabinet}',
        "Bonjour {prenom} {nom},\n\nBienvenue chez {cabinet}. Pour finaliser votre intégration, merci de compléter votre questionnaire et d’y joindre les pièces demandées :\n\n{lien}\n\nComptez une dizaine de minutes. Vous pouvez l’interrompre et le reprendre plus tard depuis ce même lien, valable 30 jours.\n\nNous restons à votre disposition.\n\nBien à vous,"],
    'relance' => ['Rappel : votre questionnaire d’intégration – {cabinet}',
        "Bonjour {prenom} {nom},\n\nSauf erreur de notre part, nous n’avons pas encore reçu votre questionnaire d’intégration. Il nous permet d’ouvrir votre dossier et de démarrer notre mission :\n\n{lien}\n\nSi vous rencontrez une difficulté, répondez simplement à ce mail.\n\nBien à vous,"],
    'accuse' => ['Questionnaire bien reçu – {cabinet}',
        "Bonjour {prenom} {nom},\n\nNous avons bien reçu votre questionnaire et vos pièces, merci. Nous revenons vers vous rapidement s’il manque un élément.\n\nBien à vous,\n{cabinet}"],
    'notification' => ['Onboarding reçu : {client}',
        "{prenom} {nom} ({client}) a envoyé son questionnaire d’intégration : {pieces} pièce(s) reçue(s).\n\nÀ ranger dans SharePoint depuis le CRM › Onboarding."],
];
const ONB_VARIABLES = ['{prenom}', '{nom}', '{lien}', '{cabinet}', '{client}', '{pieces}'];

// ---------- Fichiers du module ----------
function onb_racine(): string
{
    return chemin_data('onboarding');
}

function onb_dossier_chemin(string $pid): string
{
    return onb_racine() . "/$pid";
}

function onb_dossier_lire(string $pid): ?array
{
    if (!preg_match('/^[0-9a-f]{32}$/', $pid)) {
        return null;
    }
    $d = lire_json(onb_dossier_chemin($pid) . '/dossier.json', null);
    return is_array($d) ? $d + ['reponses' => [], 'fichiers' => [], 'relances' => [], 'etape' => 0] : null;
}

function onb_dossier_ecrire(string $pid, array $d): void
{
    ecrire_json(onb_dossier_chemin($pid) . '/dossier.json', $d);
}

/** Tous les dossiers d'onboarding : [pid => dossier]. */
function onb_dossiers(): array
{
    $out = [];
    foreach (glob(onb_racine() . '/*/dossier.json') ?: [] as $f) {
        $pid = basename(dirname($f));
        if (($d = onb_dossier_lire($pid)) !== null) {
            $out[$pid] = $d;
        }
    }
    return $out;
}

// ---------- Questionnaire ----------
/** Identifiant de champ ou de section : lettres, chiffres, tiret et souligné. */
function onb_id_propre(string $id, string $libelle = ''): string
{
    $id = strtolower(trim($id));
    if ($id === '') {
        $id = strtolower(preg_replace('/[^A-Za-z0-9]+/', '_', sans_accents($libelle)) ?? '');
    }
    return trim(substr(preg_replace('/[^a-z0-9_-]/', '', $id) ?? '', 0, 40), '_-');
}

/** Questionnaire vérifié et remis d'aplomb (ids uniques, types connus, options d'un choix). Lève ErreurSaisie. */
function onb_questionnaire_valider(array $q): array
{
    $sections = [];
    $ids = [];
    $champs_erreur = [];
    foreach (is_array($q['sections'] ?? null) ? $q['sections'] : [] as $i => $s) {
        if (!is_array($s)) {
            continue;
        }
        $titre = mb_substr(trim((string)($s['titre'] ?? '')), 0, 80);
        if ($titre === '') {
            $champs_erreur["section.$i"] = 'Chaque section a un titre.';
            continue;
        }
        $sid = onb_id_propre((string)($s['id'] ?? ''), $titre) ?: 'section' . ($i + 1);
        while (isset($ids[$sid])) {
            $sid .= '_';
        }
        $ids[$sid] = true;
        $champs = [];
        foreach (is_array($s['champs'] ?? null) ? $s['champs'] : [] as $j => $c) {
            if (!is_array($c)) {
                continue;
            }
            $libelle = mb_substr(trim((string)($c['libelle'] ?? '')), 0, 120);
            if ($libelle === '') {
                $champs_erreur["champ.$i.$j"] = "Section « $titre » : chaque champ a un libellé.";
                continue;
            }
            $type = (string)($c['type'] ?? 'texte');
            if (!isset(ONB_TYPES_CHAMP[$type])) {
                $champs_erreur["champ.$i.$j"] = "« $libelle » : type de champ inconnu.";
                continue;
            }
            $cid = onb_id_propre((string)($c['id'] ?? ''), $libelle) ?: 'champ' . ($j + 1);
            while (isset($ids[$cid])) {
                $cid .= '_';
            }
            $ids[$cid] = true;
            $options = [];
            foreach (is_array($c['options'] ?? null) ? $c['options'] : [] as $o) {
                $o = mb_substr(trim((string)$o), 0, 80);
                if ($o !== '' && !in_array($o, $options, true)) {
                    $options[] = $o;
                }
            }
            if ($type === 'choix' && count($options) < 2) {
                $champs_erreur["champ.$i.$j"] = "« $libelle » : un choix a au moins deux options.";
                continue;
            }
            $champs[] = ['id' => $cid, 'libelle' => $libelle, 'type' => $type, 'obligatoire' => !empty($c['obligatoire']),
                'types' => array_values(array_intersect(array_keys(ONB_TYPES), array_map('strval', is_array($c['types'] ?? null) ? $c['types'] : []))),
                'options' => $type === 'choix' ? $options : [], 'aide' => mb_substr(trim((string)($c['aide'] ?? '')), 0, 200)];
        }
        if (!$champs) {
            $champs_erreur["section.$i"] = "Section « $titre » : au moins un champ.";
            continue;
        }
        $sections[] = ['id' => $sid, 'titre' => $titre, 'intro' => mb_substr(trim((string)($s['intro'] ?? '')), 0, 300),
            'types' => array_values(array_intersect(array_keys(ONB_TYPES), array_map('strval', is_array($s['types'] ?? null) ? $s['types'] : []))),
            'champs' => $champs];
    }
    if ($champs_erreur) {
        throw new ErreurSaisie($champs_erreur);
    }
    if (!$sections) {
        throw new ErreurSaisie(['questionnaire' => 'Au moins une section.']);
    }
    return ['sections' => $sections];
}

/** Le questionnaire du cabinet (Paramètres), sinon le standard. */
function onb_questionnaire(): array
{
    $q = lire_json(onb_racine() . '/questionnaire.json', null);
    if (is_array($q)) {
        try {
            return onb_questionnaire_valider($q);
        } catch (ErreurSaisie $e) {
            error_log('CRM Cabinet, questionnaire d\'onboarding illisible : ' . $e->getMessage());
        }
    }
    return ONB_QUESTIONNAIRE;
}

/** Le questionnaire d'un dossier : celui figé à l'envoi du lien (template du catalogue, onboarding_catalogue.php) s'il existe,
 *  sinon celui de Paramètres ($q). Un dossier envoyé avant la 1.7 n'en a pas et suit Paramètres, comme avant. */
function onb_questionnaire_dossier(?array $d, array $q): array
{
    return is_array($d['questionnaire']['sections'] ?? null) ? $d['questionnaire'] : $q;
}

/** Les sections et champs qui concernent un type de dossier (SOCIETE, EI, PARTICULIER) : vide = tous. */
function onb_questionnaire_pour(array $q, string $type): array
{
    $out = [];
    foreach ($q['sections'] as $s) {
        if ($s['types'] && !in_array($type, $s['types'], true)) {
            continue;
        }
        $s['champs'] = array_values(array_filter($s['champs'], fn($c) => !$c['types'] || in_array($type, $c['types'], true)));
        if ($s['champs']) {
            $out[] = $s;
        }
    }
    return ['sections' => $out];
}

/** [id => champ (+ section)] d'un questionnaire filtré. */
function onb_champs(array $q): array
{
    $out = [];
    foreach ($q['sections'] as $s) {
        foreach ($s['champs'] as $c) {
            $out[$c['id']] = $c + ['section' => $s['titre']];
        }
    }
    return $out;
}

/** Réponses reçues (texte, e-mail, téléphone, date, choix) : seulement les champs connus, nettoyées et bornées. */
function onb_reponses_nettoyer(array $champs, $brut): array
{
    $out = [];
    foreach (is_array($brut) ? $brut : [] as $id => $v) {
        $c = $champs[$id] ?? null;
        if ($c === null || $c['type'] === 'fichier' || !is_scalar($v)) {
            continue;
        }
        $v = trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/', '', (string)$v) ?? '');
        $v = mb_substr($v, 0, ONB_TEXTE_MAX);
        if ($c['type'] === 'nir') {
            $v = onb_nir_normaliser($v);
        }
        if ($c['type'] === 'choix' && $v !== '' && !in_array($v, $c['options'], true)) {
            continue;
        }
        if ($c['type'] === 'date' && $v !== '' && !lire_date($v)) {
            continue;
        }
        $out[$id] = $v;
    }
    return $out;
}

/** Ce qui manque avant l'envoi : [id => message]. */
function onb_reponses_verifier(array $champs, array $reponses, array $fichiers): array
{
    $erreurs = [];
    $recus = [];
    foreach ($fichiers as $f) {
        $recus[$f['champ']] = true;
    }
    foreach ($champs as $id => $c) {
        $v = trim((string)($reponses[$id] ?? ''));
        if ($c['type'] === 'fichier') {
            if ($c['obligatoire'] && empty($recus[$id])) {
                $erreurs[$id] = 'Déposez ce document.';
            }
            continue;
        }
        if ($c['obligatoire'] && $v === '') {
            $erreurs[$id] = 'Ce champ est obligatoire.';
        } elseif ($v !== '' && $c['type'] === 'email' && !(str_contains($v, '@') && str_contains(substr($v, strrpos($v, '@') + 1), '.'))) {
            $erreurs[$id] = 'Adresse e-mail invalide.';
        } elseif ($v !== '' && $c['type'] === 'telephone' && preg_match_all('/\d/', $v) < 9) {
            $erreurs[$id] = 'Numéro de téléphone incomplet.';
        } elseif ($v !== '' && $c['type'] === 'nir' && ($m = onb_nir_erreur($v)) !== '') {
            $erreurs[$id] = $m;
        }
    }
    return $erreurs;
}

/** Numéro de sécurité sociale sans espaces ni séparateurs, en majuscules (2A, 2B). */
function onb_nir_normaliser(string $v): string
{
    return strtoupper(preg_replace('/[\s.\-_\/]+/', '', $v) ?? '');
}

/** '' si le numéro de sécurité sociale est valable : 13 caractères (2A / 2B pour la Corse) + clé = 97 - (numéro mod 97) ; sinon le message. */
function onb_nir_erreur(string $v): string
{
    $v = onb_nir_normaliser($v);
    if (!preg_match('/^([1-478]\d{4}(?:\d{2}|2A|2B)\d{6})(\d{2})$/', $v, $m)) {
        return 'Numéro de sécurité sociale : 15 caractères (13 chiffres et la clé à 2 chiffres).';
    }
    $corps = $m[1];
    $dept = substr($m[1], 5, 2);
    if ($dept === '2A' || $dept === '2B') {
        $corps = substr($m[1], 0, 5) . ($dept === '2A' ? '19' : '18') . substr($m[1], 7);
    }
    $reste = 0;
    foreach (str_split($corps) as $chiffre) {  // 13 chiffres : modulo pas à pas (pas de dépassement d'entier)
        $reste = ($reste * 10 + (int)$chiffre) % 97;
    }
    return 97 - $reste === (int)$m[2] ? '' : 'Numéro de sécurité sociale : la clé ne correspond pas, vérifiez le numéro.';
}

// ---------- Mails (modèles) ----------
function onb_mails(): array
{
    $perso = lire_json(onb_racine() . '/mails.json', []);
    $out = [];
    foreach (ONB_MAILS as $k => $m) {
        $out[$k] = (isset($perso[$k]) && is_array($perso[$k]) && count($perso[$k]) === 2) ? array_values(array_map('strval', $perso[$k])) : $m;
    }
    return $out;
}

function onb_mails_enregistrer(array $m): void
{
    $perso = [];
    foreach ($m as $k => $v) {
        if (isset(ONB_MAILS[$k]) && is_array($v) && count($v) === 2) {
            $v = [mb_substr(trim((string)$v[0]), 0, 200), mb_substr(trim((string)$v[1]), 0, 4000)];
            if ($v !== ONB_MAILS[$k] && $v[0] !== '' && $v[1] !== '') {
                $perso[$k] = $v;
            }
        }
    }
    ecrire_json(onb_racine() . '/mails.json', $perso);
}

function onb_remplir(string $texte, array $vars): string
{
    return strtr($texte, $vars);
}

// ---------- Jeton ----------
function onb_hacher(string $jeton): string
{
    return hash_hmac('sha256', $jeton, cle_secrete());
}

function onb_jetons(): array
{
    return lire_json(onb_racine() . '/jetons.json', []);
}

/** Nouveau jeton pour un client (l'ancien ne marche plus). Retourne le jeton en clair, à mettre dans le mail. Le dossier n'en garde
 *  que l'empreinte (pour vérifier) et une copie chiffrée (pour recopier le lien depuis le CRM tant qu'il vaut). */
function onb_jeton_emettre(string $pid, array &$d, ?string $jeton = null): string
{
    $jeton ??= bin2hex(random_bytes(24));
    $index = array_filter(onb_jetons(), fn($p) => $p !== $pid);
    $index[onb_hacher($jeton)] = $pid;
    ecrire_json(onb_racine() . '/jetons.json', $index);
    $d['jeton'] = ['hash' => onb_hacher($jeton), 'chiffre' => chiffrer($jeton, 'onboarding-lien'), 'cree_le' => aujourdhui(),
        'expire' => plus_jours(aujourdhui(), ONB_JETON_JOURS), 'revoque' => false];
    return $jeton;
}

function onb_jeton_revoquer(string $pid, array &$d): void
{
    ecrire_json(onb_racine() . '/jetons.json', array_filter(onb_jetons(), fn($p) => $p !== $pid));
    if (isset($d['jeton'])) {
        $d['jeton']['revoque'] = true;
        unset($d['jeton']['chiffre']);  // plus rien à recopier
    }
}

/** Interruption : le lien ne marche plus, mais il reste reconnu, pour dire au client « ce lien n'est plus actif » (et non « invalide »). */
function onb_jeton_interrompre(array &$d): void
{
    if (isset($d['jeton'])) {
        $d['jeton']['revoque'] = true;
        unset($d['jeton']['chiffre']);
    }
}

/** Le jeton est celui d'un questionnaire interrompu par le cabinet (pas encore repris). */
function onb_jeton_interrompu(string $jeton): bool
{
    $h = onb_hacher($jeton);
    foreach (onb_jetons() as $hash => $pid) {
        if (hash_equals((string)$hash, $h)) {
            $d = onb_dossier_lire((string)$pid);
            return $d !== null && !empty($d['interrompu']) && hash_equals((string)($d['jeton']['hash'] ?? ''), $h);
        }
    }
    return false;
}

/** Le jeton en clair d'un lien encore valable (pour « Copier le lien » dans le CRM), sinon ''. La vérification, elle, passe
 *  toujours par l'empreinte (onb_dossier_par_jeton). */
function onb_jeton_en_clair(?array $d): string
{
    if (!onb_jeton_valide($d) || !is_string($d['jeton']['chiffre'] ?? null)) {
        return '';
    }
    $clair = dechiffrer($d['jeton']['chiffre'], 'onboarding-lien');
    return $clair !== null && hash_equals($d['jeton']['hash'], onb_hacher($clair)) ? $clair : '';
}

function onb_jeton_valide(?array $d): bool
{
    $j = $d['jeton'] ?? null;
    return is_array($j) && empty($j['revoque']) && ($j['expire'] ?? '') >= aujourdhui();
}

/** Le dossier est toujours client du cabinet (pas remis dans le pipeline) : sinon son questionnaire est interrompu. */
function onb_toujours_client(string $pid): bool
{
    foreach (lire_json(chemin_data('prospects.json'), []) as $p) {
        if (($p['id'] ?? '') === $pid) {
            return ($p['statut'] ?? '') === 'CLIENT';
        }
    }
    return false;
}

/** [pid, dossier] du jeton, ou null : comparaison en temps constant sur chaque entrée de l'index. */
function onb_dossier_par_jeton(string $jeton): ?array
{
    $h = onb_hacher($jeton);
    $pid = null;
    foreach (onb_jetons() as $hash => $p) {
        if (hash_equals((string)$hash, $h)) {
            $pid = (string)$p;
        }
    }
    if ($pid === null) {
        return null;
    }
    $d = onb_dossier_lire($pid);
    if ($d === null || !hash_equals((string)($d['jeton']['hash'] ?? ''), $h) || !onb_jeton_valide($d)) {
        return null;
    }
    return [$pid, $d];
}

// ---------- Fichiers déposés ----------
/** Type réel d'un fichier à ses premiers octets : pdf, jpg, png, heic (refusé), ou null. */
function onb_type_fichier(string $contenu): ?string
{
    if (str_starts_with($contenu, '%PDF')) {
        return 'pdf';
    }
    if (str_starts_with($contenu, "\xFF\xD8\xFF")) {
        return 'jpg';
    }
    if (str_starts_with($contenu, "\x89PNG\r\n\x1a\n")) {
        return 'png';
    }
    if (strlen($contenu) > 12 && substr($contenu, 4, 4) === 'ftyp' && in_array(substr($contenu, 8, 4), ['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1'], true)) {
        return 'heic';
    }
    return null;
}

/** Nom affiché au client et au cabinet (jamais le nom sur le disque) : nettoyé, borné. */
function onb_nom_propre(string $nom): string
{
    $nom = preg_replace('/[\x00-\x1F\\\\\/:*?"<>|]+/', ' ', basename(str_replace('\\', '/', $nom))) ?? '';
    $nom = trim(preg_replace('/\s{2,}/', ' ', $nom) ?? '');
    return mb_substr($nom, 0, 80) ?: 'document';
}

function onb_fichier_chemin(string $pid, array $f): string
{
    return onb_dossier_chemin($pid) . '/' . $f['id'] . '.' . $f['ext'];
}

// ---------- Limitation et journal ----------
function onb_compte(string $cle, int $fenetre): int
{
    $t = time();
    return count(array_filter(lire_json(onb_racine() . '/limites.json', [])[$cle] ?? [], fn($x) => $t - $x < $fenetre));
}

function onb_noter(array $cles): void
{
    sous_verrou(function () use ($cles) {
        $f = onb_racine() . '/limites.json';
        $l = lire_json($f, []);
        $t = time();
        foreach ($l as $k => $ts) {  // ménage : rien de plus vieux que le blocage le plus long
            $l[$k] = array_values(array_filter(is_array($ts) ? $ts : [], fn($x) => $t - $x < ONB_BLOCAGE));
            if (!$l[$k]) {
                unset($l[$k]);
            }
        }
        foreach ($cles as $c) {
            $l[$c][] = $t;
        }
        ecrire_json($f, $l, false);
    });
}

/** Même fichier et même format que journal_securite (securite.php), sans charger le reste du CRM. */
function onb_journal(string $evenement, array $plus = []): void
{
    $ua = $_SERVER['HTTP_USER_AGENT'] ?? '';
    $nav = match (true) {
        str_contains($ua, 'Edg/') => 'Edge', str_contains($ua, 'OPR/') => 'Opera', str_contains($ua, 'Firefox/') => 'Firefox',
        str_contains($ua, 'Chrome/') => 'Chrome', str_contains($ua, 'Safari/') => 'Safari', default => 'Navigateur',
    };
    $os = match (true) {
        str_contains($ua, 'Windows') => 'Windows', str_contains($ua, 'iPhone') || str_contains($ua, 'iPad') => 'iOS',
        str_contains($ua, 'Android') => 'Android', str_contains($ua, 'Mac OS') => 'macOS', str_contains($ua, 'Linux') => 'Linux', default => '',
    };
    $ligne = ['t' => date('c'), 'evt' => $evenement, 'compte' => null, 'ip' => $_SERVER['REMOTE_ADDR'] ?? '', 'nav' => $os ? "$nav · $os" : $nav] + $plus;
    if (!is_dir(DATA)) {
        mkdir(DATA, 0770, true);
    }
    file_put_contents(chemin_data('journal-securite.jsonl'), json_encode($ligne, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n", FILE_APPEND | LOCK_EX);
}

// ---------- Accusé de réception et notification (boîte de la personne qui a envoyé le lien) ----------
/** Après l'envoi par le client : accusé au client et notification au collaborateur, par la boîte Outlook de celui qui a émis le
 *  lien (outlook.php chargé à ce moment seulement). Si la boîte ne répond pas, les mails restent « en attente » : le CRM les
 *  enverra à l'ouverture de la page Onboarding. Retourne le dossier mis à jour. */
function onb_mails_apres_reception(string $pid, array $d, string $identifiant): array
{
    require_once RACINE . '/src/outlook.php';
    $m = onb_mails();
    $vars = onb_variables($d, '');
    try {
        $b = new Boite($identifiant, outlook_client_id());
        if ($b->adresse() === '') {
            throw new ErreurOutlook('Boîte non connectée.');
        }
        if (empty($d['accuse_le']) && ($d['email'] ?? '') !== '') {
            $b->envoyer([$d['email']], onb_remplir($m['accuse'][0], $vars), onb_corps_html(onb_remplir($m['accuse'][1], $vars), $identifiant));
            $d['accuse_le'] = maintenant_minutes();
        }
        if (empty($d['notifie_le'])) {
            $b->envoyer([$b->adresse()], onb_remplir($m['notification'][0], $vars), en_html(onb_remplir($m['notification'][1], $vars)));
            $d['notifie_le'] = maintenant_minutes();
        }
        $d['mails_en_attente'] = false;
    } catch (Throwable $e) {
        error_log('CRM Cabinet, onboarding, mails après réception : ' . $e->getMessage());
        $d['mails_en_attente'] = true;
    }
    return $d;
}

/** Les variables des modèles de mail pour un dossier. */
function onb_variables(array $d, string $lien): array
{
    return ['{prenom}' => (string)(($d['prenom'] ?? '') ?: ($d['reponses']['prenom'] ?? '')), '{nom}' => (string)(($d['nom_contact'] ?? '') ?: ($d['reponses']['nom'] ?? '')),
        '{lien}' => $lien, '{cabinet}' => ONB_CABINET,
        '{client}' => (string)($d['nom'] ?? ''), '{pieces}' => (string)count($d['fichiers'] ?? [])];
}

/** Texte du mail en HTML (outlook.php), suivi de la signature enregistrée de la personne si elle en a une. */
function onb_corps_html(string $texte, string $identifiant): string
{
    $html = en_html($texte);
    $sig = chemin_data('signatures', preg_replace('/[^a-z0-9_-]/', '', $identifiant) . '.html');
    if (is_file($sig)) {
        $html .= '<div style="margin-top:14px">' . (string)file_get_contents($sig) . '</div>';
    }
    return $html;
}

// ---------- Page publique et son API ----------
function onb_entetes_publics(): void
{
    header_remove('X-Powered-By');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: no-referrer');
    header('Cache-Control: no-store');
    header("Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; "
        . "connect-src 'self'; form-action 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
    header('Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()');
    header('Cross-Origin-Opener-Policy: same-origin');
    header('Cross-Origin-Resource-Policy: same-origin');
    if (en_https()) {
        header('Strict-Transport-Security: max-age=63072000; includeSubDomains');
    }
}

/** Page HTML d'un message (lien invalide, bloqué…), sans script. */
function onb_page_message(int $statut, string $titre, string $texte): never
{
    http_response_code($statut);
    header('Content-Type: text/html; charset=utf-8');
    $t = htmlspecialchars($titre, ENT_QUOTES, 'UTF-8');
    $x = htmlspecialchars($texte, ENT_QUOTES, 'UTF-8');
    echo "<!doctype html><html lang=\"fr\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">"
        . "<title>$t · " . ONB_CABINET . "</title><link rel=\"stylesheet\" href=\"/onboarding.css\"></head><body><main class=\"onb\">"
        . "<div class=\"carte message\"><img class=\"logo\" src=\"/logo.svg\" alt=\"\"><h1>$t</h1><p>$x</p></div></main></body></html>";
    exit;
}

/** Vue du dossier pour le client : son prénom, son nom, le questionnaire de son type, son brouillon. Rien d'autre. */
function onb_vue_client(array $d): array
{
    if (!empty($d['recu_le'])) {
        return ['statut' => 'recu', 'prenom' => (string)(($d['prenom'] ?? '') ?: ($d['reponses']['prenom'] ?? '')),
            'nom' => (string)(($d['nom_contact'] ?? '') ?: ($d['reponses']['nom'] ?? '')), 'cabinet' => ONB_CABINET, 'recu_le' => $d['recu_le']];
    }
    $q = onb_questionnaire_pour(onb_questionnaire_dossier($d, onb_questionnaire()), (string)($d['type'] ?? 'SOCIETE'));
    return ['statut' => 'brouillon', 'prenom' => $d['prenom'] ?? '', 'nom' => $d['nom_contact'] ?? '', 'cabinet' => ONB_CABINET,
        'questionnaire' => $q, 'reponses' => (object)$d['reponses'], 'etape' => (int)$d['etape'],
        'fichiers' => array_map(fn($f) => ['id' => $f['id'], 'champ' => $f['champ'], 'nom' => $f['nom'], 'taille' => $f['taille']], $d['fichiers']),
        'expire_le' => $d['jeton']['expire'] ?? ''];
}

/** Toutes les adresses publiques. Ne retourne jamais : répond et s'arrête. Aucune erreur brute ne sort. */
function onboarding_public(string $methode, string $chemin): never
{
    onb_entetes_publics();
    $page = str_starts_with($chemin, '/onboarding/');
    try {
        onb_public_traiter($methode, $chemin);
    } catch (Arret $e) {
        $page ? onb_page_message($e->statut, 'Erreur', (string)($e->corps['erreur'] ?? '')) : json_reponse($e->statut, $e->corps);
    } catch (ErreurSaisie $e) {
        json_reponse(422, ['champs' => $e->champs]);
    } catch (Throwable $e) {
        error_log('CRM Cabinet, onboarding public : ' . $e);
        $page ? onb_page_message(500, 'Erreur du serveur', 'Réessayez dans un instant.') : json_reponse(500, ['erreur' => 'Erreur du serveur.']);
    }
}

function onb_public_traiter(string $methode, string $chemin): never
{
    $page = (bool)preg_match('#^/onboarding/([0-9a-f]{48})$#', $chemin, $m);
    if (!$page && !preg_match('#^/api/onboarding/public/([0-9a-f]{48})(?:/(brouillon|fichier|envoyer))?$#', $chemin, $m)) {
        $page ? onb_page_message(404, 'Page introuvable', '') : json_reponse(404, ['erreur' => 'Introuvable.']);
    }
    $jeton = $m[1];
    $action = $m[2] ?? '';
    $ip = $_SERVER['REMOTE_ADDR'] ?? '?';
    $refus = function (int $statut, string $titre, string $texte) use ($page): never {
        $page ? onb_page_message($statut, $titre, $texte) : json_reponse($statut, ['erreur' => $texte]);
    };
    if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > ($action === 'fichier' ? ONB_FICHIER_MAX + 1024 * 1024 : 512 * 1024)) {
        $refus(413, 'Envoi trop volumineux', 'Fichier trop volumineux : 15 Mo au plus par document.');
    }
    if (onb_compte("inconnu:$ip", ONB_BLOCAGE) >= ONB_ESSAIS_INCONNUS) {
        onb_journal('onboarding_bloque');
        $refus(429, 'Trop d’essais', 'Trop d’essais depuis votre connexion : réessayez dans 15 minutes.');
    }
    if (onb_compte("ip:$ip", ONB_FENETRE) >= ONB_REQUETES || onb_compte('jeton:' . substr(onb_hacher($jeton), 0, 16), ONB_FENETRE) >= ONB_REQUETES) {
        onb_journal('onboarding_limite');
        $refus(429, 'Un instant', 'Trop de demandes en peu de temps : patientez quelques minutes puis rechargez la page.');
    }
    onb_noter(["ip:$ip", 'jeton:' . substr(onb_hacher($jeton), 0, 16)]);
    $trouve = onb_dossier_par_jeton($jeton);
    if ($trouve === null && onb_jeton_interrompu($jeton)) {
        onb_journal('onboarding_lien_interrompu');
        $refus(410, 'Lien inactif', 'Ce lien n’est plus actif. Contactez le cabinet.');
    }
    if ($trouve !== null && !onb_toujours_client($trouve[0])) {  // remis dans le pipeline : interrompu, repart tel quel s'il est re-signé
        onb_journal('onboarding_lien_interrompu');
        $refus(410, 'Lien inactif', 'Ce lien n’est plus actif. Contactez le cabinet.');
    }
    if ($trouve === null) {
        onb_noter(["inconnu:$ip"]);
        onb_journal('onboarding_jeton_inconnu');
        $refus(404, 'Lien invalide ou expiré', 'Ce lien ne fonctionne plus. Demandez un nouveau lien au cabinet : il vous l’enverra par mail.');
    }
    [$pid, $d] = $trouve;
    $prenom = (string)($d['prenom'] ?? '');
    if ($page) {
        if ($methode !== 'GET') {
            $refus(405, 'Méthode non permise', '');
        }
        onb_journal('onboarding_lien_ouvert', ['dossier' => substr($pid, 0, 8)]);
        http_response_code(200);
        header('Content-Type: text/html; charset=utf-8');
        readfile(RACINE . '/src/onboarding.html');
        exit;
    }
    if ($action === '') {
        if ($methode !== 'GET') {
            json_reponse(405, ['erreur' => 'Méthode non permise.']);
        }
        json_reponse(200, onb_vue_client($d));
    }
    if ($methode !== 'POST') {
        json_reponse(405, ['erreur' => 'Méthode non permise.']);
    }
    if (!empty($d['recu_le'])) {
        json_reponse(409, ['erreur' => 'Votre questionnaire a déjà été envoyé : il n’est plus modifiable. Pour le compléter, demandez un nouveau lien au cabinet.']);
    }
    $champs = onb_champs(onb_questionnaire_pour(onb_questionnaire_dossier($d, onb_questionnaire()), (string)($d['type'] ?? 'SOCIETE')));
    $corps = $action === 'fichier' ? $_POST : corps();
    if (trim((string)($corps['site'] ?? '')) !== '') {  // pot de miel : un humain ne voit pas ce champ
        onb_journal('onboarding_robot', ['dossier' => substr($pid, 0, 8)]);
        json_reponse(200, ['ok' => true]);
    }
    switch ($action) {
        case 'brouillon':
            $reponses = onb_reponses_nettoyer($champs, $corps['reponses'] ?? []);
            $etape = max(0, min(50, (int)($corps['etape'] ?? 0)));
            sous_verrou(function () use ($pid, $reponses, $etape) {
                $d = onb_dossier_lire($pid) ?? [];
                if (!empty($d['recu_le'])) {
                    return;
                }
                $d['reponses'] = $reponses + $d['reponses'];
                $d['etape'] = $etape;
                $d['brouillon_le'] = maintenant_minutes();
                onb_dossier_ecrire($pid, $d);
            });
            json_reponse(200, ['ok' => true]);
        case 'fichier':
            $champ = (string)($corps['champ'] ?? '');
            if (($champs[$champ]['type'] ?? '') !== 'fichier') {
                json_reponse(422, ['erreur' => 'Ce document n’est pas attendu.']);
            }
            $f = $_FILES['fichier'] ?? null;
            $code = (int)($f['error'] ?? UPLOAD_ERR_NO_FILE);
            if ($code !== UPLOAD_ERR_OK) {
                json_reponse(in_array($code, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true) ? 413 : 422,
                    ['erreur' => in_array($code, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true) ? 'Fichier trop volumineux : 15 Mo au plus par document.' : 'Aucun fichier reçu.']);
            }
            if ((int)$f['size'] > ONB_FICHIER_MAX) {
                json_reponse(413, ['erreur' => 'Fichier trop volumineux : 15 Mo au plus par document.']);
            }
            $contenu = (string)file_get_contents($f['tmp_name']);
            $type = onb_type_fichier($contenu);
            if ($type === 'heic') {
                onb_journal('onboarding_fichier_refuse', ['dossier' => substr($pid, 0, 8), 'type' => 'heic']);
                json_reponse(422, ['erreur' => 'Photo au format HEIC (iPhone) : non lisible par le cabinet. Dans Réglages › Appareil photo › Formats, choisissez « Le plus compatible », reprenez la photo, ou envoyez un PDF.']);
            }
            if ($type === null || $contenu === '') {
                onb_journal('onboarding_fichier_refuse', ['dossier' => substr($pid, 0, 8), 'type' => 'inconnu']);
                json_reponse(422, ['erreur' => 'Format non accepté : envoyez un PDF, une photo JPG ou PNG.']);
            }
            $entree = sous_verrou(function () use ($pid, $champ, $f, $type, $contenu) {
                $d = onb_dossier_lire($pid) ?? [];
                if (!empty($d['recu_le'])) {
                    return [409, 'Questionnaire déjà envoyé.'];
                }
                if (count(array_filter($d['fichiers'], fn($x) => $x['champ'] === $champ)) >= ONB_FICHIERS_PAR_CHAMP) {
                    return [422, 'Cinq documents au plus pour cette pièce.'];
                }
                if (array_sum(array_column($d['fichiers'], 'taille')) + strlen($contenu) > ONB_DOSSIER_MAX) {
                    return [413, 'Vous avez atteint la taille maximale de 60 Mo pour l’ensemble des documents.'];
                }
                $e = ['id' => uuid_hex(), 'champ' => $champ, 'nom' => onb_nom_propre((string)($f['name'] ?? '')), 'ext' => $type, 'taille' => strlen($contenu),
                    'le' => maintenant_minutes()];
                ecrire_fichier(onb_fichier_chemin($pid, $e), $contenu);
                @chmod(onb_fichier_chemin($pid, $e), 0640);
                $d['fichiers'][] = $e;
                onb_dossier_ecrire($pid, $d);
                return $e;
            });
            if (isset($entree[0]) && is_int($entree[0])) {
                json_reponse($entree[0], ['erreur' => $entree[1]]);
            }
            onb_journal('onboarding_fichier', ['dossier' => substr($pid, 0, 8), 'type' => $type, 'taille' => $entree['taille']]);
            json_reponse(200, ['ok' => true, 'fichier' => ['id' => $entree['id'], 'champ' => $champ, 'nom' => $entree['nom'], 'taille' => $entree['taille']]]);
        case 'envoyer':
            $reponses = onb_reponses_nettoyer($champs, $corps['reponses'] ?? []);
            $resultat = sous_verrou(function () use ($pid, $reponses, $champs) {
                $d = onb_dossier_lire($pid) ?? [];
                if (!empty($d['recu_le'])) {
                    return ['deja' => true];
                }
                $d['reponses'] = $reponses + $d['reponses'];
                $erreurs = onb_reponses_verifier($champs, $d['reponses'], $d['fichiers']);
                if ($erreurs) {
                    onb_dossier_ecrire($pid, $d);  // le brouillon est gardé quand même
                    return ['champs' => $erreurs];
                }
                $d['recu_le'] = maintenant_minutes();
                $d['mails_en_attente'] = true;
                onb_dossier_ecrire($pid, $d);
                return ['dossier' => $d];
            });
            if (isset($resultat['champs'])) {
                json_reponse(422, ['champs' => $resultat['champs']]);
            }
            if (isset($resultat['deja'])) {
                json_reponse(409, ['erreur' => 'Questionnaire déjà envoyé.']);
            }
            onb_journal('onboarding_recu', ['dossier' => substr($pid, 0, 8), 'pieces' => count($resultat['dossier']['fichiers'])]);
            $d = onb_mails_apres_reception($pid, $resultat['dossier'], (string)($resultat['dossier']['envoye_par'] ?? ''));
            sous_verrou(function () use ($pid, $d) {
                $actuel = onb_dossier_lire($pid) ?? [];
                foreach (['accuse_le', 'notifie_le', 'mails_en_attente'] as $k) {
                    if (array_key_exists($k, $d)) {
                        $actuel[$k] = $d[$k];
                    }
                }
                onb_dossier_ecrire($pid, $actuel);
            });
            json_reponse(200, ['ok' => true, 'recu_le' => $d['recu_le']]);
    }
    json_reponse(404, ['erreur' => 'Introuvable.']);
}
