<?php
/**
 * Onboarding : catalogue des pièces et moteur de règles (spécification interne du cabinet, résumée dans le README).
 *
 * Le catalogue (items : pièces et questions, avec conditions ET / OU / NON sur les variables de qualification) et les seuils datés
 * sont des DONNÉES : modeles/onboarding/catalogue.json et seuils.json, copiés dans data/onboarding/ à la première utilisation et
 * modifiables dans Paramètres › Onboarding (un juriste ajoute une pièce sans développeur). Ce fichier ne contient que le moteur :
 *
 *   - qualification : les variables de la section 2 du document, pré-remplies depuis la fiche (forme, missions, régime, création,
 *     cabinet précédent…) et corrigeables sur la fiche (prospect ou client), gardées dans le prospect (« qualification ») ;
 *   - template : les items du catalogue dont la condition est vraie, par section, les items d'identité répétés pour chaque
 *     personne déclarée (contacts de la fiche) ; le collaborateur ajoute, retire (motif journalisé pour un obligatoire légal),
 *     réordonne, renomme ; une requalification recalcule et montre le différentiel sans écraser ses choix ;
 *   - envoi : le template est converti dans le format du questionnaire existant (sections / champs) et figé dans le dossier avec la
 *     version du catalogue ; le moteur de formulaire existant (onboarding.php, onboarding.js) le rend tel quel ;
 *   - données sensibles : NIR et pièces d'identité seulement si leur condition est vraie, jamais dans les journaux (seuls les
 *     identifiants d'items y figurent) ; durée de conservation paramétrable (5 ans après la fin de la relation), sans purge.
 */
declare(strict_types=1);

const ONB_CONSERVATION_ANNEES = 5;
const ONB_NIVEAUX = ['obligatoire' => 'Obligatoire (texte)', 'recommande' => 'Recommandé', 'facultatif' => 'Facultatif'];
const ONB_TYPES_ITEM = ['fichier' => 'Fichier', 'texte' => 'Texte', 'choix' => 'Choix', 'ouinon' => 'Oui / non', 'date' => 'Date', 'groupe' => 'Groupe de questions'];
const ONB_TYPES_SOUS_CHAMP = ['texte' => 'Texte', 'email' => 'E-mail', 'telephone' => 'Téléphone', 'date' => 'Date', 'choix' => 'Choix', 'ouinon' => 'Oui / non',
    'nir' => 'N° de sécurité sociale (clé contrôlée)', 'fichier' => 'Fichier'];
const ONB_REPETABLES = ['' => 'Non', 'personnes' => 'Chaque personne déclarée', 'dirigeants' => 'Chaque dirigeant', 'associes' => 'Chaque associé (hors dirigeants)'];
/** Phase d'un item : « ouverture » (mettre le dossier sur pied) ou « comptable » (tenir ou reprendre la comptabilité). Les items comptables
 *  restent au catalogue mais n'entrent dans le questionnaire que si Paramètres › Onboarding › « Inclure les pièces comptables » est allumé,
 *  ou si le collaborateur les coche dans la fenêtre « Questionnaire à envoyer ». */
const ONB_PHASES = ['ouverture' => 'Ouverture du dossier', 'comptable' => 'Pièce comptable'];
const ONB_FORMES = ['EI' => 'Entreprise individuelle (y compris micro-entrepreneur)', 'EIRL' => 'EIRL (existante)', 'EURL' => 'EURL', 'SARL' => 'SARL', 'SASU' => 'SASU',
    'SAS' => 'SAS', 'SA' => 'SA', 'SNC' => 'SNC', 'SCI' => 'SCI', 'SCM' => 'SCM', 'SCP' => 'SCP', 'SELARL' => 'SELARL', 'SELAS' => 'SELAS', 'SPFPL' => 'SPFPL',
    'EARL' => 'EARL', 'GAEC' => 'GAEC', 'SCEA' => 'SCEA', 'GFA' => 'GFA', 'ASSOCIATION' => 'Association', 'FONDS_DOTATION' => 'Fonds de dotation',
    'PARTICULIER' => 'Particulier', 'INDIVISION' => 'Indivision', 'SOCIETE_ETRANGERE' => 'Société étrangère'];
const ONB_OUI_NON = ['OUI' => 'Oui', 'NON' => 'Non'];

/** Variables de qualification (section 2 du document) : code => [libellé, options, multi]. */
const ONB_QUALIF_VARIABLES = [
    'forme_juridique' => ['libelle' => 'Forme juridique', 'options' => ONB_FORMES, 'multi' => false],
    'imposition_benefices' => ['libelle' => 'Imposition des bénéfices', 'options' => ['IR' => 'IR', 'IS' => 'IS', 'NON_LUCRATIF' => 'Non lucratif (association)'], 'multi' => false],
    'categories_revenus' => ['libelle' => 'Catégories de revenus', 'options' => ['BIC' => 'BIC', 'BNC' => 'BNC', 'BA' => 'BA', 'RF' => 'Revenus fonciers', 'LM' => 'Location meublée'], 'multi' => true],
    'regime_fiscal' => ['libelle' => 'Régime fiscal', 'options' => ['' => '–', 'MICRO' => 'Micro', 'REEL_SIMPLIFIE' => 'Réel simplifié', 'REEL_NORMAL' => 'Réel normal', 'DECLARATION_CONTROLEE' => 'Déclaration contrôlée (BNC)'], 'multi' => false],
    'regime_tva' => ['libelle' => 'Régime de TVA', 'options' => ['FRANCHISE' => 'Franchise en base', 'REEL_SIMPLIFIE' => 'Réel simplifié', 'REEL_NORMAL' => 'Réel normal', 'NON_ASSUJETTI' => 'Non assujetti ou exonéré'], 'multi' => false],
    'statut_social_dirigeant' => ['libelle' => 'Statut social du dirigeant', 'options' => ['TNS' => 'TNS (SSI, MSA, caisse libérale)', 'ASSIMILE_SALARIE' => 'Assimilé salarié', 'NON_REMUNERE' => 'Non rémunéré'], 'multi' => false],
    'type_entree' => ['libelle' => 'Type d’entrée', 'options' => ['' => '–', 'CREATION' => 'Création', 'CHANGEMENT_EC' => 'Changement d’expert-comptable', 'RACHAT' => 'Rachat d’entreprise', 'SANS_COMPTABLE' => 'Structure existante sans comptable'], 'multi' => false],
    'a_des_salaries' => ['libelle' => 'Salariés', 'options' => ONB_OUI_NON, 'multi' => false],
    'associe_personne_morale' => ['libelle' => 'Associé personne morale', 'options' => ONB_OUI_NON, 'multi' => false],
    'activite_reglementee' => ['libelle' => 'Activité réglementée', 'options' => ['AUCUNE' => 'Aucune', 'LIBERALE_ORDRE' => 'Profession libérale à ordre', 'ARTISANAT' => 'Artisanat', 'AGRICOLE' => 'Agricole', 'MEUBLE_TOURISME' => 'Meublé de tourisme'], 'multi' => false],
    'non_resident' => ['libelle' => 'Non-résident', 'options' => ONB_OUI_NON, 'multi' => false],
    'identification_a_distance' => ['libelle' => 'Identification à distance', 'options' => ONB_OUI_NON, 'multi' => false],
    'missions' => ['libelle' => 'Missions', 'options' => ['TENUE' => 'Tenue', 'BILAN' => 'Bilan', 'SOCIAL' => 'Social', 'JURIDIQUE' => 'Juridique annuel', 'IR_DIRIGEANT' => 'IR du dirigeant / déclaration de revenus', 'TIERS_CONFIANCE' => 'Tiers de confiance', 'IFI' => 'IFI'], 'multi' => true],
    'profession_sante' => ['libelle' => 'Profession de santé', 'options' => ONB_OUI_NON, 'multi' => false],
];
/** Variables déduites de la qualification (utilisables dans les conditions) : code => [libellé, options]. */
const ONB_VARIABLES_DERIVEES = [
    'nature_personne' => ['libelle' => 'Nature (déduite)', 'options' => ['PHYSIQUE' => 'Personne physique', 'MORALE' => 'Personne morale']],
    'entreprise' => ['libelle' => 'Entreprise (ni particulier ni indivision)', 'options' => ONB_OUI_NON],
    'ei' => ['libelle' => 'Entrepreneur individuel (EI, EIRL)', 'options' => ONB_OUI_NON],
    'societe_commerciale' => ['libelle' => 'Société commerciale (EURL, SARL, SASU, SAS, SA, SNC)', 'options' => ONB_OUI_NON],
    'societe_rcs' => ['libelle' => 'Société immatriculée au RCS', 'options' => ONB_OUI_NON],
    'profession_liberale' => ['libelle' => 'Profession libérale', 'options' => ONB_OUI_NON],
    'dirigeant_remunere' => ['libelle' => 'Dirigeant rémunéré', 'options' => ONB_OUI_NON],
];
const ONB_SOCIETES_COMMERCIALES = ['EURL', 'SARL', 'SASU', 'SAS', 'SA', 'SNC'];
const ONB_SOCIETES_RCS = ['EURL', 'SARL', 'SASU', 'SAS', 'SA', 'SNC', 'SCI', 'SCM', 'SCP', 'SELARL', 'SELAS', 'SPFPL', 'EARL', 'GAEC', 'SCEA', 'GFA'];
const ONB_FORMES_PHYSIQUES = ['EI', 'EIRL', 'PARTICULIER', 'INDIVISION'];
/** Mission du CRM -> codes de la variable « missions ». */
const ONB_MISSIONS_CRM = ['Présentation des comptes' => ['TENUE', 'BILAN'], 'Établissement des comptes' => ['TENUE', 'BILAN'], 'BNC (déclaration 2035)' => ['TENUE', 'BILAN'],
    'BIC (déclaration 2031)' => ['TENUE', 'BILAN'], 'LMNP (location meublée)' => ['TENUE', 'BILAN'], 'Comptabilité / Fiscalité' => ['TENUE', 'BILAN'], 'Paie' => ['SOCIAL'],
    'Juridique annuel' => ['JURIDIQUE'], 'Juridique' => ['JURIDIQUE'], 'Déclaration de revenus (IR)' => ['IR_DIRIGEANT'], 'Déclaration de revenus' => ['IR_DIRIGEANT'],
    'Revenus fonciers (2044)' => ['IR_DIRIGEANT'], 'Revenus fonciers' => ['IR_DIRIGEANT'], 'IFI' => ['IFI']];

// ---------- Catalogue et seuils (données) ----------
function onb_modele_chemin(string $nom): string
{
    return RACINE . '/modeles/onboarding/' . $nom;
}

/** Fichier de data/onboarding/, copié du modèle à la première utilisation ; le modèle si le fichier est illisible. */
function onb_donnees_catalogue(string $nom, callable $valider): array
{
    $chemin = onb_racine() . '/' . $nom;
    if (!is_file($chemin) && is_file(onb_modele_chemin($nom))) {
        ecrire_fichier($chemin, (string)file_get_contents(onb_modele_chemin($nom)));
    }
    $v = lire_json($chemin, null);
    if (is_array($v)) {
        try {
            return $valider($v);
        } catch (ErreurSaisie $e) {
            error_log("CRM Cabinet, onboarding, $nom illisible : " . $e->getMessage());
        }
    }
    return $valider(lire_json(onb_modele_chemin($nom), []));
}

function onb_catalogue(): array
{
    // Copie de travail jamais modifiée d'une version livrée antérieure (« remplace » du modèle) : remplacée par le catalogue livré
    $chemin = onb_racine() . '/catalogue.json';
    $copie = is_file($chemin) ? lire_json($chemin, null) : null;
    $modele = lire_json(onb_modele_chemin('catalogue.json'), []);
    if (is_array($copie) && in_array((string)($copie['version'] ?? ''), (array)($modele['remplace'] ?? []), true)) {
        ecrire_fichier($chemin, (string)file_get_contents(onb_modele_chemin('catalogue.json')));
    }
    return onb_donnees_catalogue('catalogue.json', 'onb_catalogue_valider');
}

/** Paramètres › Onboarding › « Inclure les pièces comptables » (éteint par défaut : seuls les items d'ouverture sont proposés). */
function onb_pieces_comptables(): bool
{
    return (string)(lire_json(chemin_data('parametres.json'), [])['OnboardingPiecesComptables'] ?? '0') === '1';
}

function onb_catalogue_standard(): array
{
    return onb_catalogue_valider(lire_json(onb_modele_chemin('catalogue.json'), []));
}

function onb_seuils(): array
{
    return onb_donnees_catalogue('seuils.json', 'onb_seuils_valider');
}

function onb_seuils_standard(): array
{
    return onb_seuils_valider(lire_json(onb_modele_chemin('seuils.json'), []));
}

/** Durée de conservation des pièces d'onboarding après la fin de la relation (années), paramétrable, jamais de purge automatique. */
function onb_conservation_annees(): int
{
    $v = lire_json(chemin_data('parametres.json'), [])['OnboardingConservationAnnees'] ?? null;
    return is_numeric($v) && (int)$v > 0 ? (int)$v : ONB_CONSERVATION_ANNEES;
}

/** Conservation pour un client : [annees, fin_relation (archivage, ou null tant que la relation dure), jusqu_au]. Rien n'est supprimé. */
function onb_conservation(array $p): array
{
    $annees = onb_conservation_annees();
    $fin = null;
    if (function_exists('clients_archives')) {
        $a = clients_archives()[$p['id']] ?? null;
        $fin = is_array($a) ? lire_date($a['le'] ?? null) : null;
    }
    return ['annees' => $annees, 'fin_relation' => $fin, 'jusqu_au' => $fin ? date('Y-m-d', strtotime("$fin 12:00 +$annees years")) : null];
}

/** Condition vérifiée et normalisée (ET / OU / NON / var). Lève ErreurSaisie($cle) si elle est mal formée. */
function onb_condition_valider($c, string $cle = 'condition')
{
    if ($c === true || $c === null || $c === '' || $c === []) {
        return true;
    }
    if (!is_array($c)) {
        throw new ErreurSaisie([$cle => 'Condition illisible.']);
    }
    foreach (['et', 'ou'] as $op) {
        if (array_key_exists($op, $c)) {
            if (!is_array($c[$op])) {
                throw new ErreurSaisie([$cle => "« $op » attend une liste de conditions."]);
            }
            return [$op => array_values(array_map(fn($x) => onb_condition_valider($x, $cle), $c[$op]))];
        }
    }
    if (array_key_exists('non', $c)) {
        return ['non' => onb_condition_valider($c['non'], $cle)];
    }
    $var = (string)($c['var'] ?? '');
    if (!isset(ONB_QUALIF_VARIABLES[$var]) && !isset(ONB_VARIABLES_DERIVEES[$var])) {
        throw new ErreurSaisie([$cle => "Variable inconnue : « $var »."]);
    }
    foreach (['est', 'pas', 'contient'] as $op) {
        if (array_key_exists($op, $c)) {
            return ['var' => $var, $op => mb_substr(trim((string)$c[$op]), 0, 40)];
        }
    }
    if (isset($c['parmi']) && is_array($c['parmi'])) {
        return ['var' => $var, 'parmi' => array_values(array_map(fn($x) => mb_substr(trim((string)$x), 0, 40), $c['parmi']))];
    }
    throw new ErreurSaisie([$cle => "Condition sur « $var » sans opérateur (est, pas, parmi, contient)."]);
}

/** Vrai si la condition est remplie par les variables (qualification + variables déduites). */
function onb_condition($c, array $v): bool
{
    if ($c === true || $c === null || $c === []) {
        return true;
    }
    if (!is_array($c)) {
        return false;
    }
    if (isset($c['et'])) {
        foreach ($c['et'] as $x) {
            if (!onb_condition($x, $v)) {
                return false;
            }
        }
        return true;
    }
    if (isset($c['ou'])) {
        foreach ($c['ou'] as $x) {
            if (onb_condition($x, $v)) {
                return true;
            }
        }
        return false;
    }
    if (array_key_exists('non', $c)) {
        return !onb_condition($c['non'], $v);
    }
    $val = $v[$c['var'] ?? ''] ?? '';
    $liste = array_map('strval', is_array($val) ? $val : [$val]);
    if (array_key_exists('est', $c)) {
        return in_array((string)$c['est'], $liste, true);
    }
    if (array_key_exists('pas', $c)) {
        return !in_array((string)$c['pas'], $liste, true);
    }
    if (array_key_exists('contient', $c)) {
        return in_array((string)$c['contient'], $liste, true);
    }
    if (isset($c['parmi'])) {
        return array_intersect(array_map('strval', $c['parmi']), $liste) !== [];
    }
    return false;
}

/** Libellé d'une variable et d'une de ses valeurs. */
function onb_variable_libelle(string $var): string
{
    return ONB_QUALIF_VARIABLES[$var]['libelle'] ?? ONB_VARIABLES_DERIVEES[$var]['libelle'] ?? $var;
}

function onb_valeur_libelle(string $var, string $valeur): string
{
    $options = ONB_QUALIF_VARIABLES[$var]['options'] ?? ONB_VARIABLES_DERIVEES[$var]['options'] ?? [];
    return $options[$valeur] ?? ($valeur === '' ? '–' : $valeur);
}

/** Condition en français lisible (écran du catalogue, README). */
function onb_condition_texte($c): string
{
    if ($c === true || $c === null || $c === []) {
        return 'Tous';
    }
    if (isset($c['et'])) {
        return implode(' ET ', array_map(fn($x) => isset($x['ou']) ? '(' . onb_condition_texte($x) . ')' : onb_condition_texte($x), $c['et']));
    }
    if (isset($c['ou'])) {
        return implode(' OU ', array_map(fn($x) => isset($x['et']) ? '(' . onb_condition_texte($x) . ')' : onb_condition_texte($x), $c['ou']));
    }
    if (array_key_exists('non', $c)) {
        return 'NON (' . onb_condition_texte($c['non']) . ')';
    }
    $var = (string)($c['var'] ?? '');
    $l = onb_variable_libelle($var);
    if (array_key_exists('est', $c)) {
        return "$l = " . onb_valeur_libelle($var, (string)$c['est']);
    }
    if (array_key_exists('pas', $c)) {
        return "$l ≠ " . onb_valeur_libelle($var, (string)$c['pas']);
    }
    if (array_key_exists('contient', $c)) {
        return "$l contient " . onb_valeur_libelle($var, (string)$c['contient']);
    }
    if (isset($c['parmi'])) {
        return "$l parmi " . implode(', ', array_map(fn($x) => onb_valeur_libelle($var, (string)$x), $c['parmi']));
    }
    return '?';
}

/** Catalogue vérifié et remis d'aplomb (ids uniques, sections connues, types, niveaux, conditions). Lève ErreurSaisie. */
function onb_catalogue_valider(array $c): array
{
    $erreurs = [];
    $sections = [];
    foreach (is_array($c['sections'] ?? null) ? $c['sections'] : [] as $i => $s) {
        $titre = mb_substr(trim((string)($s['titre'] ?? '')), 0, 80);
        $sid = onb_id_propre((string)($s['id'] ?? ''), $titre);
        if ($titre === '' || $sid === '' || isset($sections[$sid])) {
            $erreurs["section.$i"] = 'Chaque section a un identifiant unique et un titre.';
            continue;
        }
        $sections[$sid] = ['id' => $sid, 'titre' => $titre, 'intro' => mb_substr(trim((string)($s['intro'] ?? '')), 0, 300)];
    }
    if (!$sections) {
        $erreurs['sections'] = 'Au moins une section.';
    }
    $items = [];
    foreach (is_array($c['items'] ?? null) ? $c['items'] : [] as $i => $it) {
        if (!is_array($it)) {
            continue;
        }
        $id = onb_id_propre((string)($it['id'] ?? ''), (string)($it['libelle'] ?? ''));
        $cle = 'item.' . ($id !== '' ? $id : $i);
        $libelle = mb_substr(trim((string)($it['libelle'] ?? '')), 0, 120);
        if ($id === '' || $libelle === '') {
            $erreurs[$cle] = 'Chaque item a un identifiant et un libellé.';
            continue;
        }
        if (isset($items[$id])) {
            $erreurs[$cle] = "Identifiant « $id » en double.";
            continue;
        }
        $type = (string)($it['type'] ?? 'fichier');
        $niveau = (string)($it['niveau'] ?? 'recommande');
        $section = (string)($it['section'] ?? '');
        if (!isset(ONB_TYPES_ITEM[$type]) || !isset(ONB_NIVEAUX[$niveau]) || !isset($sections[$section])) {
            $erreurs[$cle] = "« $libelle » : type, niveau ou section inconnu.";
            continue;
        }
        try {
            $condition = onb_condition_valider($it['condition'] ?? true, $cle);
        } catch (ErreurSaisie $e) {
            $erreurs[$cle] = "« $libelle » : " . implode(' ', $e->champs);
            continue;
        }
        $options = [];
        foreach (is_array($it['options'] ?? null) ? $it['options'] : [] as $o) {
            $o = mb_substr(trim((string)$o), 0, 80);
            if ($o !== '' && !in_array($o, $options, true)) {
                $options[] = $o;
            }
        }
        if ($type === 'choix' && count($options) < 2) {
            $erreurs[$cle] = "« $libelle » : un choix a au moins deux options.";
            continue;
        }
        $champs = [];
        if ($type === 'groupe') {
            foreach (is_array($it['champs'] ?? null) ? $it['champs'] : [] as $j => $ch) {
                $cl = mb_substr(trim((string)($ch['libelle'] ?? '')), 0, 120);
                $cid = onb_id_propre((string)($ch['id'] ?? ''), $cl);
                $ct = (string)($ch['type'] ?? 'texte');
                if ($cl === '' || $cid === '' || !isset(ONB_TYPES_SOUS_CHAMP[$ct]) || isset($champs[$cid])) {
                    $erreurs[$cle] = "« $libelle » : question " . ($j + 1) . ' incomplète (identifiant unique, libellé, type).';
                    continue 2;
                }
                $co = array_values(array_filter(array_map(fn($o) => mb_substr(trim((string)$o), 0, 80), is_array($ch['options'] ?? null) ? $ch['options'] : []), fn($o) => $o !== ''));
                if ($ct === 'choix' && count($co) < 2) {
                    $erreurs[$cle] = "« $libelle » : la question « $cl » a au moins deux options.";
                    continue 2;
                }
                $champs[$cid] = ['id' => $cid, 'libelle' => $cl, 'type' => $ct, 'options' => $ct === 'choix' ? $co : [], 'aide' => mb_substr(trim((string)($ch['aide'] ?? '')), 0, 200),
                    'obligatoire' => !array_key_exists('obligatoire', $ch) || !empty($ch['obligatoire'])];
            }
            if (!$champs) {
                $erreurs[$cle] = "« $libelle » : un groupe a au moins une question.";
                continue;
            }
        }
        $repetable = (string)($it['repetable'] ?? '');
        $phase = (string)($it['phase'] ?? 'ouverture');
        $items[$id] = ['id' => $id, 'section' => $section, 'phase' => isset(ONB_PHASES[$phase]) ? $phase : 'ouverture', 'libelle' => $libelle, 'aide' => mb_substr(trim((string)($it['aide'] ?? '')), 0, 200), 'type' => $type,
            'niveau' => $niveau, 'obligatoire_client' => array_key_exists('obligatoire_client', $it) ? !empty($it['obligatoire_client']) : $niveau === 'obligatoire',
            'base_legale' => mb_substr(trim((string)($it['base_legale'] ?? '')), 0, 120), 'lien' => mb_substr(trim((string)($it['lien'] ?? '')), 0, 200),
            'condition' => $condition, 'validite' => mb_substr(trim((string)($it['validite'] ?? '')), 0, 60),
            'repetable' => isset(ONB_REPETABLES[$repetable]) ? $repetable : '', 'sensible' => !empty($it['sensible']),
            'options' => $type === 'choix' ? $options : [], 'champs' => array_values($champs)];
    }
    if ($erreurs) {
        throw new ErreurSaisie($erreurs);
    }
    if (!$items) {
        throw new ErreurSaisie(['items' => 'Au moins un item.']);
    }
    $version = trim((string)($c['version'] ?? ''));
    return ['version' => $version !== '' ? mb_substr($version, 0, 40) : date('Y-m-d') . '.1',
        'remplace' => array_values(array_map(fn($v) => mb_substr((string)$v, 0, 40), array_filter((array)($c['remplace'] ?? []), 'is_scalar'))), 'source' => mb_substr(trim((string)($c['source'] ?? '')), 0, 200),
        'sections' => array_values($sections), 'items' => array_values($items)];
}

/** Seuils datés (valeur, source, date de vérification) : jamais dans le code. Lève ErreurSaisie. */
function onb_seuils_valider(array $s): array
{
    $out = [];
    $erreurs = [];
    foreach (is_array($s['seuils'] ?? null) ? $s['seuils'] : [] as $i => $x) {
        if (!is_array($x)) {
            continue;
        }
        $cle = onb_id_propre((string)($x['cle'] ?? ''), (string)($x['libelle'] ?? ''));
        $libelle = mb_substr(trim((string)($x['libelle'] ?? '')), 0, 120);
        if ($cle === '' || $libelle === '' || isset($out[$cle])) {
            $erreurs["seuil.$i"] = 'Chaque seuil a une clé unique et un libellé.';
            continue;
        }
        $valeur = $x['valeur'] ?? '';
        $valeur = is_numeric($valeur) ? $valeur + 0 : mb_substr(trim((string)$valeur), 0, 40);
        $verifie = trim((string)($x['verifie_le'] ?? ''));
        if ($verifie !== '' && !lire_date($verifie)) {
            $erreurs["seuil.$cle"] = "« $libelle » : date de vérification invalide (AAAA-MM-JJ).";
            continue;
        }
        $out[$cle] = ['cle' => $cle, 'libelle' => $libelle, 'valeur' => $valeur, 'unite' => mb_substr(trim((string)($x['unite'] ?? '')), 0, 40),
            'periode' => mb_substr(trim((string)($x['periode'] ?? '')), 0, 40), 'source' => mb_substr(trim((string)($x['source'] ?? '')), 0, 200), 'verifie_le' => $verifie];
    }
    if ($erreurs) {
        throw new ErreurSaisie($erreurs);
    }
    return ['seuils' => array_values($out)];
}

/** « 203 100 € », « 01/09/2026 », « 3 mois » : la valeur d'un seuil, lisible. */
function onb_seuil_texte(array $s): string
{
    $v = $s['valeur'];
    if ($s['unite'] === 'date' || (is_string($v) && lire_date($v))) {
        return jjmmaaaa(lire_date($v));
    }
    if (is_numeric($v)) {
        $n = number_format((float)$v, 0, ',', ' ');
        return str_starts_with($s['unite'], '€') ? "$n €" : trim("$n {$s['unite']}");
    }
    return (string)$v;
}

/** Remplace {seuil:cle} et {periode:cle} dans un libellé ou une aide. */
function onb_remplir_seuils(string $texte, array $seuils): string
{
    if (!str_contains($texte, '{')) {
        return $texte;
    }
    $par_cle = array_column($seuils['seuils'], null, 'cle');
    return preg_replace_callback('/\{(seuil|periode):([a-z0-9_-]+)\}/', function ($m) use ($par_cle) {
        $s = $par_cle[$m[2]] ?? null;
        return $s === null ? '' : ($m[1] === 'seuil' ? onb_seuil_texte($s) : (string)$s['periode']);
    }, $texte) ?? $texte;
}

/** Version suivante du catalogue : « AAAA-MM-JJ.n ». */
function onb_version_suivante(string $actuelle): string
{
    $jour = date('Y-m-d');
    $n = str_starts_with($actuelle, $jour . '.') ? (int)substr($actuelle, 11) + 1 : 1;
    return "$jour.$n";
}

// ---------- Qualification ----------
/** Forme juridique (code du catalogue) déduite de la fiche : nature, type, forme du registre, forme envisagée. '' si inconnue. */
function onb_forme_depuis_fiche(array $p): string
{
    if (($p['nature'] ?? '') === 'PARTICULIER') {
        return 'PARTICULIER';
    }
    if (type_prospect($p) === 'EI') {
        return 'EI';
    }
    $texte = mb_strtoupper(sans_accents(trim((string)(($p['forme'] ?? '') ?: ($p['forme_envisagee'] ?? '')))));
    if ($texte === '' || $texte === 'AUTRE') {
        return '';
    }
    foreach (['SELARL', 'SELAS', 'SPFPL', 'SASU', 'SAS', 'SARL', 'EURL', 'SCI', 'SCM', 'SCP', 'SNC', 'EARL', 'GAEC', 'SCEA', 'GFA', 'ASSOCIATION', 'SA'] as $code) {
        if (preg_match('/(^|[^A-Z])' . $code . '([^A-Z]|$)/', $texte)) {
            return $code;
        }
    }
    foreach (['ENTREPRENEUR INDIVIDUEL' => 'EI', 'FONDS DE DOTATION' => 'FONDS_DOTATION', 'SOCIETE CIVILE' => 'SCI', 'SOCIETE A RESPONSABILITE LIMITEE' => 'SARL',
        'SOCIETE PAR ACTIONS SIMPLIFIEE' => 'SAS', 'SOCIETE ANONYME' => 'SA', 'INDIVISION' => 'INDIVISION', 'ETRANGER' => 'SOCIETE_ETRANGERE'] as $mot => $code) {
        if (str_contains($texte, $mot)) {
            return $code;
        }
    }
    return '';
}

/** Missions du CRM -> codes de la variable « missions ». */
function onb_missions_codes(array $missions): array
{
    $out = [];
    foreach ($missions as $m) {
        foreach (ONB_MISSIONS_CRM[$m] ?? [] as $code) {
            $out[$code] = true;
        }
    }
    return array_keys($out);
}

/** Valeurs par défaut des variables de qualification, déduites de la fiche (tableau « régime par défaut » du document). */
function onb_qualification_defauts(array $p, ?string $forme = null): array
{
    $forme = $forme !== null && isset(ONB_FORMES[$forme]) ? $forme : onb_forme_depuis_fiche($p);  // forme corrigée sur la fiche : les défauts la suivent
    $regime = (string)($p['regime'] ?? '');
    $missions = $p['missions'] ?? [];
    $texte_missions = implode(' ', $missions);
    $categories = [];
    if (in_array($forme, ['EI', 'EIRL'], true)) {
        $categories = match ($regime) { 'LMNP' => ['LM'], 'BNC' => ['BNC'], 'BIC' => ['BIC'], default => [] };
    } elseif (in_array($forme, ONB_SOCIETES_COMMERCIALES, true)) {
        $categories = ['BIC'];
    } elseif ($forme === 'SCI') {
        $categories = ['RF'];
    } elseif (in_array($forme, ['SCP', 'SCM'], true)) {
        $categories = ['BNC'];
    } elseif (in_array($forme, ['EARL', 'GAEC', 'SCEA', 'GFA'], true)) {
        $categories = ['BA'];
    }
    foreach (['LMNP' => 'LM', 'BNC' => 'BNC', 'BIC' => 'BIC', 'Revenus fonciers' => 'RF'] as $mot => $code) {
        if (str_contains($texte_missions, $mot) && !in_array($code, $categories, true)) {
            $categories[] = $code;
        }
    }
    $imposition = match (true) {
        in_array($forme, ['SARL', 'SAS', 'SASU', 'SA', 'SELARL', 'SELAS', 'SPFPL', 'SOCIETE_ETRANGERE'], true) => 'IS',
        in_array($forme, ['ASSOCIATION', 'FONDS_DOTATION'], true) => 'NON_LUCRATIF',
        $forme === 'SCI' && in_array('LM', $categories, true) => 'IS',  // SCI qui loue en meublé de façon régulière : IS
        default => 'IR',
    };
    $regime_fiscal = match (true) {
        in_array($forme, ['EI', 'EIRL'], true) => $regime === 'MICRO' ? 'MICRO' : ($regime === 'BNC' ? 'DECLARATION_CONTROLEE' : 'REEL_SIMPLIFIE'),
        $forme === 'INDIVISION' && in_array('LM', $categories, true) => 'REEL_SIMPLIFIE',  // indivision en meublé : exclue du micro-BIC
        in_array($forme, ['PARTICULIER', 'INDIVISION', 'ASSOCIATION', 'FONDS_DOTATION', ''], true) => '',
        default => 'REEL_SIMPLIFIE',
    };
    $tva = match (true) {
        in_array($forme, ['PARTICULIER', 'INDIVISION', 'SCI', 'ASSOCIATION', 'FONDS_DOTATION'], true) => 'NON_ASSUJETTI',
        $regime_fiscal === 'MICRO' => 'FRANCHISE',
        default => 'REEL_SIMPLIFIE',
    };
    $statut = match (true) {
        in_array($forme, ['EI', 'EIRL'], true) && $categories === ['LM'] => 'NON_REMUNERE',  // loueur en meublé non professionnel : pas d'affiliation par défaut
        in_array($forme, ['EI', 'EIRL', 'EURL', 'SARL', 'SNC', 'SCP', 'SCM', 'SELARL', 'EARL', 'GAEC', 'SCEA'], true) => 'TNS',
        in_array($forme, ['SAS', 'SASU', 'SA', 'SELAS', 'SPFPL', 'SOCIETE_ETRANGERE'], true) => 'ASSIMILE_SALARIE',
        default => 'NON_REMUNERE',
    };
    $origine = (string)($p['origine'] ?? '');
    $type_entree = match (true) {
        !empty($p['en_creation']) || $origine === 'CREATION' => 'CREATION',
        $origine === 'REPRISE' || trim((string)($p['cabinet_precedent'] ?? '')) !== '' => 'CHANGEMENT_EC',
        $origine === 'EXISTANTE' => 'SANS_COMPTABLE',
        default => '',
    };
    $effectif = (string)($p['registre']['effectif'] ?? '');
    $salaries = $effectif !== '' && !preg_match('/^(pas de salari|0 salari)/iu', $effectif) ? 'OUI' : 'NON';
    $reglementee = match (true) {
        in_array($forme, ['SELARL', 'SELAS', 'SCP', 'SPFPL'], true) => 'LIBERALE_ORDRE',
        in_array($forme, ['EARL', 'GAEC', 'SCEA', 'GFA'], true) => 'AGRICOLE',
        default => 'AUCUNE',
    };
    return ['forme_juridique' => $forme, 'imposition_benefices' => $imposition, 'categories_revenus' => $categories, 'regime_fiscal' => $regime_fiscal,
        'regime_tva' => $tva, 'statut_social_dirigeant' => $statut, 'type_entree' => $type_entree, 'a_des_salaries' => $salaries, 'associe_personne_morale' => 'NON',
        'activite_reglementee' => $reglementee, 'non_resident' => $forme === 'SOCIETE_ETRANGERE' ? 'OUI' : 'NON', 'identification_a_distance' => 'OUI',
        'missions' => onb_missions_codes(is_array($missions) ? $missions : []), 'profession_sante' => 'NON'];
}

/** Valeurs saisies, nettoyées : seulement les variables connues et leurs options. */
function onb_qualification_nettoyer($brut): array
{
    $out = [];
    foreach (is_array($brut) ? $brut : [] as $k => $v) {
        $def = ONB_QUALIF_VARIABLES[$k] ?? null;
        if ($def === null) {
            continue;
        }
        if ($def['multi']) {
            $out[$k] = array_values(array_intersect(array_keys($def['options']), array_map('strval', is_array($v) ? $v : [])));
        } elseif (is_scalar($v) && isset($def['options'][(string)$v])) {
            $out[$k] = (string)$v;
        }
    }
    return $out;
}

/** Qualification effective d'un prospect / client : valeurs déduites de la fiche, corrigées par ce qui a été saisi. */
function onb_qualification(array $p): array
{
    $saisie = onb_qualification_nettoyer($p['qualification'] ?? []);
    return array_merge(onb_qualification_defauts($p, $saisie['forme_juridique'] ?? null), $saisie);
}

/** Variables déduites (nature, entreprise, société commerciale…) à partir de la qualification. */
function onb_variables_derivees(array $q): array
{
    $f = (string)($q['forme_juridique'] ?? '');
    $cat = is_array($q['categories_revenus'] ?? null) ? $q['categories_revenus'] : [];
    $ei = in_array($f, ['EI', 'EIRL'], true);
    $liberale = in_array($f, ['SELARL', 'SELAS', 'SCP', 'SCM', 'SPFPL'], true) || ($q['activite_reglementee'] ?? '') === 'LIBERALE_ORDRE' || ($ei && in_array('BNC', $cat, true));
    return ['nature_personne' => $f === '' ? '' : (in_array($f, ONB_FORMES_PHYSIQUES, true) ? 'PHYSIQUE' : 'MORALE'),
        'entreprise' => $f !== '' && !in_array($f, ['PARTICULIER', 'INDIVISION'], true) ? 'OUI' : 'NON', 'ei' => $ei ? 'OUI' : 'NON',
        'societe_commerciale' => in_array($f, ONB_SOCIETES_COMMERCIALES, true) ? 'OUI' : 'NON', 'societe_rcs' => in_array($f, ONB_SOCIETES_RCS, true) ? 'OUI' : 'NON',
        'profession_liberale' => $liberale ? 'OUI' : 'NON', 'dirigeant_remunere' => in_array($q['statut_social_dirigeant'] ?? '', ['TNS', 'ASSIMILE_SALARIE'], true) ? 'OUI' : 'NON'];
}

/** « SAS · IS · assimilé salarié · changement d’expert-comptable · salariés : oui ». */
function onb_qualification_resume(array $q): string
{
    $bouts = [onb_valeur_libelle('forme_juridique', (string)$q['forme_juridique']) ?: 'forme à choisir', onb_valeur_libelle('imposition_benefices', (string)$q['imposition_benefices'])];
    if ($q['categories_revenus']) {
        $bouts[] = implode(', ', array_map(fn($c) => onb_valeur_libelle('categories_revenus', $c), $q['categories_revenus']));
    }
    if ($q['regime_fiscal'] !== '') {
        $bouts[] = onb_valeur_libelle('regime_fiscal', (string)$q['regime_fiscal']);
    }
    $bouts[] = 'TVA : ' . mb_strtolower(onb_valeur_libelle('regime_tva', (string)$q['regime_tva']));
    $bouts[] = 'dirigeant ' . mb_strtolower(onb_valeur_libelle('statut_social_dirigeant', (string)$q['statut_social_dirigeant']));
    if ($q['type_entree'] !== '') {
        $bouts[] = mb_strtolower(onb_valeur_libelle('type_entree', (string)$q['type_entree']));
    }
    $bouts[] = 'salariés : ' . ($q['a_des_salaries'] === 'OUI' ? 'oui' : 'non');
    return implode(' · ', $bouts);
}

/** Ne garde que les variables du document, pour comparer deux qualifications. */
function onb_qualification_cle(array $q): array
{
    $out = [];
    foreach (ONB_QUALIF_VARIABLES as $k => $def) {
        $v = $q[$k] ?? ($def['multi'] ? [] : '');
        if ($def['multi']) {
            $v = array_values((array)$v);
            sort($v);
        }
        $out[$k] = $v;
    }
    return $out;
}

// ---------- Template ----------
/** Personnes physiques déclarées sur la fiche (contacts), dans l'ordre ; au moins une (anonyme). */
function onb_personnes(array $p): array
{
    $out = [];
    foreach ($p['contacts'] ?? [] as $c) {
        $out[] = ['id' => (string)($c['id'] ?? ''), 'prenom' => trim((string)($c['prenom'] ?? '')), 'nom' => trim((string)($c['nom'] ?? '')), 'role' => (string)($c['role'] ?? '')];
    }
    return $out ?: [['id' => '', 'prenom' => '', 'nom' => '', 'role' => '']];
}

/** Dirigeants : les représentants légaux déclarés, sinon la première personne. */
function onb_dirigeants(array $p): array
{
    $personnes = onb_personnes($p);
    $d = array_values(array_filter($personnes, fn($x) => $x['role'] === 'REPRESENTANT_LEGAL'));
    return $d ?: [$personnes[0]];
}

function onb_personne_nom(array $pers): string
{
    return trim($pers['prenom'] . ' ' . mb_strtoupper($pers['nom']));
}

/** Un item du catalogue instancié dans le template (pour une personne donnée s'il est répétable). */
function onb_item_instance(array $item, ?array $pers, int $n, bool $nommer, array $seuils, string $section, bool $comptables = true): array
{
    $suffixe = $n > 0 ? '__' . ($n + 1) : '';
    $qui = $pers !== null && $nommer ? onb_personne_nom($pers) : '';
    $libelle = onb_remplir_seuils($item['libelle'], $seuils);
    if ($qui !== '' && $item['type'] !== 'groupe') {
        $libelle = mb_substr("$qui : $libelle", 0, 120);
    }
    $aide = onb_remplir_seuils($item['aide'], $seuils);
    $v = mb_strtolower($item['validite']);
    if ($v !== '' && !str_contains(mb_strtolower($aide), $v) && !str_contains(mb_strtolower($libelle), $v)) {
        $aide = trim($aide . ' Document ' . $item['validite'] . '.');
    }
    // NIR (groupes répétés par dirigeant ou associé) : la personne est nommée dans chaque question quand il y en a plusieurs
    $prefixe = $qui !== '' && $item['type'] === 'groupe' && in_array($item['repetable'], ['dirigeants', 'associes'], true) ? "$qui : " : '';
    $champs = [];
    foreach ($item['champs'] as $ch) {
        $champs[] = ['id' => $ch['id'] . $suffixe, 'libelle' => mb_substr($prefixe . $ch['libelle'], 0, 120), 'type' => $ch['type'], 'options' => $ch['options'], 'aide' => $ch['aide'], 'obligatoire' => $ch['obligatoire']];
    }
    $comptable = ($item['phase'] ?? 'ouverture') === 'comptable';
    $hors_phase = $comptable && !$comptables;
    return ['id' => $item['id'] . $suffixe, 'item' => $item['id'], 'personne' => $pers['id'] ?? '', 'section' => $section, 'libelle' => $libelle, 'aide' => mb_substr($aide, 0, 200),
        'type' => $item['type'], 'niveau' => $item['niveau'], 'obligatoire' => $item['obligatoire_client'], 'options' => $item['options'], 'champs' => $champs,
        'base_legale' => $item['base_legale'], 'lien' => $item['lien'], 'validite' => $item['validite'], 'sensible' => $item['sensible'],
        'phase' => $comptable ? 'comptable' : 'ouverture', 'hors_phase' => $hors_phase, 'phase_auto' => $comptable,
        'actif' => !$hors_phase, 'manuel' => false, 'hors_regles' => false, 'motif' => ''];
}

/** Le template par défaut : items du catalogue dont la condition est vraie, par section ; identité répétée par personne déclarée. */
function onb_template_generer(array $p, array $q, ?array $cat = null, ?array $seuils = null, ?bool $comptables = null): array
{
    $cat ??= onb_catalogue();
    $seuils ??= onb_seuils();
    $comptables ??= onb_pieces_comptables();
    $vars = $q + onb_variables_derivees($q);
    $personnes = onb_personnes($p);
    $dirigeants = onb_dirigeants($p);
    $plusieurs = count($personnes) > 1;
    $sections = [];
    foreach ($cat['sections'] as $s) {
        $sections[$s['id']] = $s + ['items' => []];
    }
    foreach ($cat['items'] as $item) {
        if (!onb_condition($item['condition'], $vars)) {
            continue;
        }
        if ($item['repetable'] === 'personnes') {
            foreach ($personnes as $n => $pers) {
                $sid = $n > 0 ? $item['section'] . '__' . ($n + 1) : $item['section'];
                if (!isset($sections[$sid])) {  // une page par personne supplémentaire, après celle du client
                    $sections[$sid] = ['id' => $sid, 'titre' => onb_personne_nom($pers) ?: 'Personne ' . ($n + 1), 'intro' => 'État civil et pièce d’identité de cette personne.', 'items' => []];
                }
                $sections[$sid]['items'][] = onb_item_instance($item, $pers, $n, $n > 0, $seuils, $sid, $comptables);
            }
        } elseif ($item['repetable'] === 'associes') {  // associés déclarés qui ne sont pas dirigeants : sur leur page (section__n)
            $ids_dirigeants = array_column($dirigeants, 'id');
            foreach ($personnes as $n => $pers) {
                if ($pers['role'] !== 'ASSOCIE' || in_array($pers['id'], $ids_dirigeants, true)) {
                    continue;
                }
                $sid = $n > 0 ? $item['section'] . '__' . ($n + 1) : $item['section'];
                $sections[$sid] ??= ['id' => $sid, 'titre' => onb_personne_nom($pers) ?: 'Personne ' . ($n + 1), 'intro' => 'État civil et pièce d’identité de cette personne.', 'items' => []];
                $sections[$sid]['items'][] = onb_item_instance($item, $pers, $n, true, $seuils, $sid, $comptables);
            }
        } elseif ($item['repetable'] === 'dirigeants') {
            foreach ($dirigeants as $n => $pers) {
                $sections[$item['section']]['items'][] = onb_item_instance($item, $pers, $n, $plusieurs, $seuils, $item['section'], $comptables);
            }
        } else {
            $sections[$item['section']]['items'][] = onb_item_instance($item, null, 0, false, $seuils, $item['section'], $comptables);
        }
    }
    // Les pages des personnes supplémentaires suivent « Vous »
    $ordre = [];
    foreach ($cat['sections'] as $s) {
        $ordre[] = $s['id'];
        foreach (array_keys($sections) as $sid) {
            if (str_starts_with($sid, $s['id'] . '__')) {
                $ordre[] = $sid;
            }
        }
    }
    $liste = [];
    foreach ($ordre as $sid) {
        if (!empty($sections[$sid]['items'])) {
            $liste[] = $sections[$sid];
        }
    }
    return ['version' => $cat['version'], 'genere_le' => maintenant_minutes(), 'qualification' => onb_qualification_cle($q), 'pieces_comptables' => $comptables,
        'sections' => $liste, 'diff' => null];
}

/** Index [id d'instance => [section, item]] d'un template. */
function onb_template_index(array $t): array
{
    $out = [];
    foreach ($t['sections'] as $s) {
        foreach ($s['items'] as $it) {
            $out[$it['id']] = ['section' => $s['id'], 'item' => $it];
        }
    }
    return $out;
}

/** Requalification : le template édité ($ancien) remis à jour avec ce que les règles donnent maintenant ($neuf), sans écraser les
 *  choix manuels (items retirés, ajoutés, renommés, réordonnés). Retourne [template, différentiel {ajouts, retraits}]. */
function onb_template_actualiser(array $ancien, array $neuf): array
{
    $anciens = onb_template_index($ancien);
    $neufs = onb_template_index($neuf);
    $ajouts = [];
    $retraits = [];
    $sections = [];
    $places = [];
    foreach ($neuf['sections'] as $s) {
        $sections[$s['id']] = ['id' => $s['id'], 'titre' => $s['titre'], 'intro' => $s['intro'], 'items' => []];
    }
    foreach ($ancien['sections'] as $s) {  // ordre et choix de l'ancien template d'abord
        $sections[$s['id']] ??= ['id' => $s['id'], 'titre' => $s['titre'], 'intro' => $s['intro'] ?? '', 'items' => []];
        foreach ($s['items'] as $it) {
            if (isset($neufs[$it['id']])) {
                $it['hors_regles'] = false;
                $n = $neufs[$it['id']]['item'];
                if (!empty($it['phase_auto']) && !$it['manuel'] && !empty($it['hors_phase']) !== !empty($n['hors_phase'])) {
                    // pièce comptable que le collaborateur n'a pas touchée : suit l'interrupteur « Inclure les pièces comptables »
                    $it['hors_phase'] = !empty($n['hors_phase']);
                    $it['actif'] = !$it['hors_phase'];
                    if ($it['actif']) {
                        $ajouts[] = $it['libelle'];
                    } else {
                        $retraits[] = $it['libelle'];
                    }
                }
            } elseif (!$it['manuel']) {
                if (!$it['hors_regles'] && $it['actif']) {
                    $retraits[] = $it['libelle'];
                }
                $it['hors_regles'] = true;
                $it['actif'] = false;
            }
            $sections[$s['id']]['items'][] = $it;
            $places[$it['id']] = true;
        }
    }
    foreach ($neuf['sections'] as $s) {  // puis ce que les règles ajoutent
        foreach ($s['items'] as $it) {
            if (!isset($places[$it['id']])) {
                $sections[$s['id']]['items'][] = $it;
                $ajouts[] = $it['libelle'];
            }
        }
    }
    $ordre = array_merge(array_column($neuf['sections'], 'id'), array_column($ancien['sections'], 'id'));
    $liste = [];
    foreach (array_unique($ordre) as $sid) {
        if (!empty($sections[$sid]['items'])) {
            $liste[] = $sections[$sid];
        }
    }
    $t = $ancien;
    $t['sections'] = $liste;
    $t['version'] = $neuf['version'];
    $t['qualification'] = $neuf['qualification'];
    $t['pieces_comptables'] = $neuf['pieces_comptables'] ?? false;
    $t['requalifie_le'] = maintenant_minutes();
    $t['diff'] = ['ajouts' => $ajouts, 'retraits' => $retraits];
    return [$t, $t['diff']];
}

/** Le template converti dans le format du questionnaire existant (sections / champs), prêt pour onboarding.php. */
function onb_template_questionnaire(array $t): array
{
    $sections = [];
    foreach ($t['sections'] as $s) {
        $champs = [];
        foreach ($s['items'] as $it) {
            if (empty($it['actif'])) {
                continue;
            }
            if ($it['type'] === 'groupe') {
                foreach ($it['champs'] as $ch) {
                    $champs[] = onb_champ_questionnaire($ch['id'], $ch['libelle'], $ch['type'], $ch['obligatoire'], $ch['options'], $ch['aide']);
                }
            } else {
                $champs[] = onb_champ_questionnaire($it['id'], $it['libelle'], $it['type'], !empty($it['obligatoire']), $it['options'], $it['aide']);
            }
        }
        if ($champs) {
            $sections[] = ['id' => $s['id'], 'titre' => $s['titre'], 'intro' => $s['intro'] ?? '', 'types' => [], 'champs' => $champs];
        }
    }
    $fin = null;
    foreach ($sections as $i => $s) {
        if ($s['id'] === 'fin') {
            $fin = $i;
        }
    }
    if ($fin === null) {
        $sections[] = ['id' => 'fin', 'titre' => 'Pour finir', 'intro' => '', 'types' => [], 'champs' => []];
        $fin = count($sections) - 1;
    }
    $sections[$fin]['champs'][] = onb_champ_questionnaire('remarques', 'Autre chose à nous signaler ?', 'texte', false, [], '');  // champ libre du questionnaire existant
    return onb_questionnaire_valider(['sections' => $sections]);
}

function onb_champ_questionnaire(string $id, string $libelle, string $type, bool $obligatoire, array $options, string $aide): array
{
    if ($type === 'ouinon') {
        $type = 'choix';
        $options = ['Oui', 'Non'];
    }
    return ['id' => $id, 'libelle' => $libelle, 'type' => isset(ONB_TYPES_CHAMP[$type]) ? $type : 'texte', 'obligatoire' => $obligatoire, 'types' => [], 'options' => $options, 'aide' => $aide];
}

/** Le template actuel d'un client : celui enregistré (remis à jour si la qualification ou le catalogue a changé), sinon généré. */
function onb_template_courant(array $p, ?array $d): array
{
    $q = onb_qualification($p);
    $cat = onb_catalogue();
    $t = is_array($d['template'] ?? null) ? $d['template'] : null;
    if ($t === null) {
        return onb_template_generer($p, $q, $cat);
    }
    if (($t['qualification'] ?? null) != onb_qualification_cle($q) || ($t['version'] ?? '') !== $cat['version'] || !empty($t['pieces_comptables']) !== onb_pieces_comptables()) {
        [$t] = onb_template_actualiser($t, onb_template_generer($p, $q, $cat));
    }
    return $t;
}

/** Template renvoyé par l'écran du CRM, rapproché du template courant : seuls actif, libellé, aide, motif, ordre et ajouts (item du
 *  catalogue ou item libre) sont pris du client. Retourne [template, retraits d'obligatoires nouvellement faits]. Lève ErreurSaisie. */
function onb_template_depuis_ecran(array $courant, $brut, array $cat): array
{
    $index = onb_template_index($courant);
    $par_item = array_column($cat['items'], null, 'id');
    $seuils = onb_seuils();
    $erreurs = [];
    $sections = [];
    $vus = [];
    $retraits = [];
    foreach (is_array($brut['sections'] ?? null) ? $brut['sections'] : [] as $i => $s) {
        $titre = mb_substr(trim((string)($s['titre'] ?? '')), 0, 80);
        $sid = onb_id_propre((string)($s['id'] ?? ''), $titre) ?: 'section' . ($i + 1);
        $items = [];
        foreach (is_array($s['items'] ?? null) ? $s['items'] : [] as $j => $x) {
            if (!is_array($x)) {
                continue;
            }
            $id = onb_id_propre((string)($x['id'] ?? ''), (string)($x['libelle'] ?? ''));
            $libelle = mb_substr(trim((string)($x['libelle'] ?? '')), 0, 120);
            if (isset($index[$id]) && !isset($vus[$id])) {
                $it = $index[$id]['item'];
            } elseif (isset($par_item[(string)($x['item'] ?? '')]) && !isset($vus[$id])) {  // ajouté depuis le catalogue
                $it = onb_item_instance($par_item[(string)$x['item']], null, 0, false, $seuils, $sid);
                $it['id'] = $id !== '' ? $id : $it['id'];
                $it['manuel'] = true;
                $it['phase_auto'] = false;
            } else {  // item libre
                $type = (string)($x['type'] ?? 'fichier');
                if ($libelle === '' || !isset(ONB_TYPES_ITEM[$type]) || $type === 'groupe') {
                    $erreurs["item.$i.$j"] = 'Un item libre a un libellé et un type (fichier, texte, oui/non, date, choix).';
                    continue;
                }
                $id = $id !== '' && !isset($vus[$id]) ? $id : 'libre_' . substr(uuid_hex(), 0, 8);
                $options = array_values(array_filter(array_map(fn($o) => mb_substr(trim((string)$o), 0, 80), is_array($x['options'] ?? null) ? $x['options'] : []), fn($o) => $o !== ''));
                if ($type === 'choix' && count($options) < 2) {
                    $erreurs["item.$i.$j"] = "« $libelle » : un choix a au moins deux options.";
                    continue;
                }
                $it = ['id' => $id, 'item' => '', 'personne' => '', 'section' => $sid, 'libelle' => $libelle, 'aide' => '', 'type' => $type, 'niveau' => 'facultatif',
                    'obligatoire' => false, 'options' => $options, 'champs' => [], 'base_legale' => '', 'lien' => '', 'validite' => '', 'sensible' => false,
                    'actif' => true, 'manuel' => true, 'hors_regles' => false, 'motif' => ''];
            }
            $vus[$it['id']] = true;
            if ($libelle !== '') {
                $it['libelle'] = $libelle;
            }
            if (array_key_exists('aide', $x)) {
                $it['aide'] = mb_substr(trim((string)$x['aide']), 0, 200);
            }
            if (array_key_exists('obligatoire', $x) && $it['niveau'] !== 'obligatoire') {
                $it['obligatoire'] = !empty($x['obligatoire']);
            }
            $actif = array_key_exists('actif', $x) ? !empty($x['actif']) : $it['actif'];
            $motif = mb_substr(trim((string)($x['motif'] ?? '')), 0, 300);
            if (!$actif && $it['niveau'] === 'obligatoire' && !$it['hors_regles']) {
                if (mb_strlen($motif) < 3) {
                    $erreurs[$it['id']] = "« {$it['libelle']} » est obligatoire : indiquez le motif du retrait.";
                    continue;
                }
                if ($it['actif'] || $it['motif'] !== $motif) {
                    $retraits[] = ['id' => $it['id'], 'item' => $it['item'], 'libelle' => $it['libelle'], 'motif' => $motif];
                }
                $it['motif'] = $motif;
            } elseif ($actif) {
                $it['motif'] = '';
            }
            if ($actif !== (bool)$it['actif']) {
                $it['phase_auto'] = false;  // choix du collaborateur : l'interrupteur des pièces comptables ne le change plus
                $it['hors_phase'] = false;
            }
            $it['actif'] = $actif;
            $it['section'] = $sid;
            $items[] = $it;
        }
        if ($items) {
            $sections[] = ['id' => $sid, 'titre' => $titre !== '' ? $titre : $sid, 'intro' => mb_substr(trim((string)($s['intro'] ?? '')), 0, 300), 'items' => $items];
        }
    }
    foreach ($index as $id => $x) {  // ce que l'écran n'a pas renvoyé reste, inactif
        if (!isset($vus[$id])) {
            $it = $x['item'];
            if ($it['niveau'] === 'obligatoire' && $it['actif'] && !$it['hors_regles']) {
                $erreurs[$id] = "« {$it['libelle']} » est obligatoire : indiquez le motif du retrait.";
                continue;
            }
            $it['actif'] = false;
            $trouve = false;
            foreach ($sections as &$s) {
                if ($s['id'] === $x['section']) {
                    $s['items'][] = $it;
                    $trouve = true;
                }
            }
            unset($s);
            if (!$trouve) {
                $sections[] = ['id' => $x['section'], 'titre' => $x['section'], 'intro' => '', 'items' => [$it]];
            }
        }
    }
    if ($erreurs) {
        throw new ErreurSaisie($erreurs);
    }
    if (!$sections) {
        throw new ErreurSaisie(['template' => 'Le questionnaire a au moins un item.']);
    }
    $t = $courant;
    $t['sections'] = $sections;
    $t['diff'] = null;
    $t['modifie_le'] = maintenant_minutes();
    return [$t, $retraits];
}

/** À l'envoi du lien : le template devient le questionnaire du client (figé, avec la version du catalogue) ; un instantané par envoi. */
function onb_catalogue_figer_envoi(array $p, array $d): array
{
    if (!is_array($d['template'] ?? null)) {
        return $d;  // envoi sans passer par le template (API) : le questionnaire de Paramètres s'applique, comme avant
    }
    $t = onb_template_courant($p, $d);
    $d['template'] = $t;
    $d['questionnaire'] = onb_template_questionnaire($t);
    $d['catalogue_version'] = $t['version'];
    $d['template_envoye'] = $t;
    $d['instantanes'][] = ['le' => maintenant_minutes(), 'catalogue_version' => $t['version'], 'template' => $t];
    return $d;
}

/** Nombre d'items actifs, et d'obligatoires, d'un template. */
function onb_template_compte(array $t): array
{
    $n = $obligatoires = 0;
    foreach ($t['sections'] as $s) {
        foreach ($s['items'] as $it) {
            if ($it['actif']) {
                $n++;
                $obligatoires += $it['niveau'] === 'obligatoire' ? 1 : 0;
            }
        }
    }
    return ['items' => $n, 'obligatoires' => $obligatoires];
}

/** Identifiants des items actifs d'un template (tests, écran). */
function onb_template_ids(array $t): array
{
    $out = [];
    foreach ($t['sections'] as $s) {
        foreach ($s['items'] as $it) {
            if ($it['actif']) {
                $out[] = $it['item'] !== '' ? $it['item'] : $it['id'];
            }
        }
    }
    return array_values(array_unique($out));
}

/** Les méthodes de l'API (routes dans api.php). */
trait ApiOnboardingCatalogue
{
    /** Le catalogue, les seuils et la conservation, pour Paramètres › Onboarding. */
    private function onbc_catalogue(): array
    {
        $cat = onb_catalogue();
        return ['catalogue' => $cat, 'seuils' => onb_seuils()['seuils'], 'conservation_annees' => onb_conservation_annees(), 'pieces_comptables' => onb_pieces_comptables(),
            'phases' => ONB_PHASES, 'variables' => $this->onbc_variables(), 'niveaux' => ONB_NIVEAUX, 'types' => ONB_TYPES_ITEM, 'types_sous_champ' => ONB_TYPES_SOUS_CHAMP, 'repetables' => ONB_REPETABLES,
            'conditions' => array_combine(array_column($cat['items'], 'id'), array_map(fn($it) => onb_condition_texte($it['condition']), $cat['items']))];
    }

    private function onbc_variables(): array
    {
        $out = [];
        foreach (ONB_QUALIF_VARIABLES as $k => $v) {
            $out[] = ['cle' => $k, 'libelle' => $v['libelle'], 'options' => $v['options'], 'multi' => $v['multi'], 'deduite' => false];
        }
        foreach (ONB_VARIABLES_DERIVEES as $k => $v) {
            $out[] = ['cle' => $k, 'libelle' => $v['libelle'], 'options' => $v['options'], 'multi' => false, 'deduite' => true];
        }
        return $out;
    }

    /** Enregistre le catalogue (nouvelle version), les seuils et la durée de conservation ; « standard » remet les modèles livrés. */
    private function onbc_catalogue_enregistrer(): array
    {
        $d = corps();
        $standard = !empty($d['standard']);
        $cat = $standard ? onb_catalogue_standard() : (is_array($d['catalogue'] ?? null) ? onb_catalogue_valider($d['catalogue']) : null);
        $seuils = $standard ? onb_seuils_standard() : (is_array($d['seuils'] ?? null) ? onb_seuils_valider(['seuils' => $d['seuils']]) : null);
        $conservation = array_key_exists('conservation_annees', $d) ? $d['conservation_annees'] : null;
        $comptables = array_key_exists('pieces_comptables', $d) ? !empty($d['pieces_comptables']) : null;
        if ($conservation !== null && (!is_numeric($conservation) || (int)$conservation < 1 || (int)$conservation > 50)) {
            throw new ErreurSaisie(['conservation_annees' => 'Nombre d’années entre 1 et 50.']);
        }
        sous_verrou(function () use ($cat, $seuils, $conservation, $standard, $comptables) {
            if ($cat !== null) {
                $cat['version'] = $standard ? $cat['version'] : onb_version_suivante(onb_catalogue()['version']);
                ecrire_json(onb_racine() . '/catalogue.json', $cat);
            }
            if ($seuils !== null) {
                ecrire_json(onb_racine() . '/seuils.json', $seuils);
            }
            if ($conservation !== null || $comptables !== null) {
                $p = lire_json(chemin_data('parametres.json'), []);
                if ($conservation !== null) {
                    $p['OnboardingConservationAnnees'] = (string)(int)$conservation;
                }
                if ($comptables !== null) {
                    $p['OnboardingPiecesComptables'] = $comptables ? '1' : '0';
                }
                ecrire_json(chemin_data('parametres.json'), $p);
            }
        });
        journal_securite('onboarding_catalogue', $this->moi['identifiant'], ['version' => onb_catalogue()['version']] + ($comptables !== null ? ['pieces_comptables' => $comptables] : []));
        return ['ok' => true] + $this->onbc_catalogue();
    }

    /** Qualification d'un prospect ou client : valeurs effectives, déduites, saisies, référentiel. */
    private function onbc_qualification(string $pid): array
    {
        $p = $this->prospect_ou_404($pid);
        $defauts = onb_qualification_defauts($p, onb_qualification_nettoyer($p['qualification'] ?? [])['forme_juridique'] ?? null);
        $q = onb_qualification($p);
        return ['valeurs' => $q, 'defauts' => $defauts, 'saisie' => (object)onb_qualification_nettoyer($p['qualification'] ?? []), 'derivees' => onb_variables_derivees($q),
            'resume' => onb_qualification_resume($q), 'variables' => array_values(array_filter($this->onbc_variables(), fn($v) => !$v['deduite'])),
            'forme_fiche' => (string)(($p['forme'] ?? '') ?: ($p['forme_envisagee'] ?? '')), 'conservation' => onb_conservation($p)];
    }

    /** Enregistre la qualification saisie : seules les valeurs qui diffèrent de celles déduites sont gardées (le reste suit la fiche). */
    private function onbc_qualification_enregistrer(string $pid): array
    {
        $p = $this->prospect_ou_404($pid);
        $d = corps();
        $saisie = onb_qualification_nettoyer($d['qualification'] ?? []);
        $defauts = ['forme_juridique' => onb_forme_depuis_fiche($p)] + onb_qualification_defauts($p, $saisie['forme_juridique'] ?? null);
        $garde = [];
        foreach ($saisie as $k => $v) {
            $a = $defauts[$k];
            $b = $v;
            if (ONB_QUALIF_VARIABLES[$k]['multi']) {
                sort($b);
                sort($a);
            }
            if ($b !== $a) {
                $garde[$k] = $v;
            }
        }
        if (!empty($d['defauts'])) {
            $garde = [];
        }
        $r = $this->action(fn() => $this->reg()->enregistrer_qualification($pid, $garde));
        return $r + $this->onbc_qualification($pid);
    }

    /** Le template à éditer avant l'envoi : généré, ou enregistré et remis à jour (différentiel) si la qualification a changé. */
    private function onbc_template(string $pid): array
    {
        $p = $this->onb_client_ou_404($pid);
        $d = onb_dossier_lire($pid);
        $t = onb_template_courant($p, $d);
        $q = onb_qualification($p);
        $cat = onb_catalogue();
        return ['template' => $t, 'diff' => $t['diff'] ?? null, 'compte' => onb_template_compte($t), 'qualification' => $q, 'resume' => onb_qualification_resume($q),
            'forme_manquante' => $q['forme_juridique'] === '', 'niveaux' => ONB_NIVEAUX, 'types' => ONB_TYPES_ITEM, 'catalogue_version' => $cat['version'],
            'catalogue' => ['sections' => $cat['sections'], 'items' => array_map(fn($it) => ['id' => $it['id'], 'libelle' => $it['libelle'], 'section' => $it['section'],
                'niveau' => $it['niveau'], 'type' => $it['type'], 'phase' => $it['phase']], $cat['items'])], 'pieces_comptables' => onb_pieces_comptables(), 'phases' => ONB_PHASES,
            'envoye' => !empty($d['envoye_le']), 'conservation' => onb_conservation($p)];
    }

    /** Enregistre le template édité ; un item obligatoire retiré exige un motif, journalisé (journal de sécurité et historique de la fiche). */
    private function onbc_template_enregistrer(string $pid): array
    {
        $p = $this->onb_client_ou_404($pid);
        $brut = corps();
        $cat = onb_catalogue();
        $retraits = sous_verrou(function () use ($pid, $p, $brut, $cat) {
            $d = onb_dossier_lire($pid) ?? onb_dossier_initialiser($p);
            $courant = onb_template_courant($p, $d);
            [$t, $retraits] = onb_template_depuis_ecran($courant, $brut, $cat);
            $t['modifie_par'] = $this->moi['identifiant'];
            $d['template'] = $t;
            onb_dossier_ecrire($pid, $d);
            foreach ($retraits as $r) {
                $this->reg()->journal($pid, "Questionnaire d’onboarding : item obligatoire « {$r['libelle']} » retiré du template, motif : {$r['motif']}.");
            }
            return $retraits;
        });
        foreach ($retraits as $r) {
            journal_securite('onboarding_item_retire', $this->moi['identifiant'], ['dossier' => substr($pid, 0, 8), 'item' => $r['item'] ?: $r['id'], 'motif' => mb_substr($r['motif'], 0, 200)]);
        }
        return ['ok' => true, 'retraits' => count($retraits)] + $this->onbc_template($pid);
    }
}
