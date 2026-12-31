<?php
/**
 * Onboarding, côté cabinet (chargé avec le CRM, jamais par la page publique) : la page Onboarding du CRM, l'envoi du lien et
 * des relances depuis la boîte Outlook de la personne connectée, « Copier le lien », les réponses reçues, le rangement des pièces
 * dans SharePoint (Dossiers › Autres › Pieces onboarding › <CLIENT>, réglable, dossiers créés s'ils manquent, jamais
 * d'écrasement) avec un PDF récapitulatif, et le report des réponses sur la fiche client (sans écraser ce qui est déjà saisi).
 * Un humain choisit les pièces qui partent dans SharePoint ; les autres restent dans le CRM (rien n'est jamais supprimé) et
 * peuvent être rangées plus tard. Les réglages (questionnaire, mails) sont dans Paramètres › Onboarding. Les mécanismes
 * partagés avec la page publique sont dans onboarding.php.
 */
declare(strict_types=1);

define('SP_ONBOARDING', SP_RACINE . '/' . RACINE_ONBOARDING);  // réglage « dossier_onboarding » (modules.php)
define('SP_ONBOARDING_ARCHIVES', SP_ONBOARDING . '/0. Archives');  // onboardings archivés, par client
const ONB_ARCHIVE = 'Onboarding archivé : désarchivez-le d’abord.';
const ONB_RELANCE_JOURS = 7;    // relance proposée J+7 puis J+14 (deux relances au plus), un humain clique
const ONB_RELANCES_MAX = 2;
const ONB_MOTS_VIDES = ['DE', 'DU', 'DES', 'D', 'L', 'LA', 'LE', 'LES', 'COPIE', 'OU', 'ET', 'VOTRE', 'VOS', 'UN', 'UNE'];

/** Dossier d'onboarding neuf, à partir de la fiche du client. */
function onb_dossier_initialiser(array $p): array
{
    $c = $p['contacts'][0] ?? [];
    return ['client' => $p['id'], 'nom' => $p['denomination'], 'prenom' => trim((string)($c['prenom'] ?? '')), 'nom_contact' => trim((string)($c['nom'] ?? '')),
        'email' => trim((string)($c['email'] ?? '')), 'type' => type_prospect($p), 'reponses' => [], 'fichiers' => [], 'relances' => [], 'etape' => 0,
        'envoye_le' => null, 'envoye_par' => '', 'recu_le' => null, 'range_le' => null, 'rangement' => null, 'rangement_erreur' => ''];
}

/** NON_ENVOYE, ENVOYE, RELANCE, EXPIRE, REVOQUE, INTERROMPU, RECU, RANGE. */
function onb_statut(?array $d): string
{
    if ($d === null || empty($d['envoye_le'])) {
        return 'NON_ENVOYE';
    }
    if (!empty($d['range_le'])) {
        return 'RANGE';
    }
    if (!empty($d['recu_le'])) {
        return 'RECU';
    }
    if (!empty($d['interrompu'])) {
        return 'INTERROMPU';
    }
    if (!empty($d['jeton']['revoque'])) {
        return 'REVOQUE';
    }
    if (!onb_jeton_valide($d)) {
        return 'EXPIRE';
    }
    return $d['relances'] ? 'RELANCE' : 'ENVOYE';
}

/** Adresse publique du questionnaire pour un jeton. */
function onb_lien_public(string $jeton): string
{
    return origine() . '/onboarding/' . $jeton;
}

/** Pièces reçues pas encore déposées dans SharePoint (gardées dans le CRM). */
function onb_pieces_a_ranger(?array $d): array
{
    return array_values(array_filter($d['fichiers'] ?? [], fn($f) => empty($f['range_le'])));
}

/** Questionnaire reçu dont quelque chose attend SharePoint : le premier rangement (PDF des réponses), ou des pièces gardées dans le CRM. */
function onb_a_ranger(?array $d): bool
{
    return $d !== null && !empty($d['recu_le']) && (empty($d['range_le']) || onb_pieces_a_ranger($d) !== []);
}

/** Dernier envoi au client (invitation ou relance), « AAAA-MM-JJ ». */
function onb_dernier_envoi(array $d): string
{
    $dates = array_merge([(string)($d['envoye_le'] ?? '')], array_map('strval', $d['relances'] ?? []));
    return substr((string)max($dates), 0, 10);
}

/** Ce que la page Onboarding du CRM montre pour un client. */
function onb_vue_cabinet(array $p, ?array $d, array $q): array
{
    $type = $d['type'] ?? type_prospect($p);
    $champs = onb_champs(onb_questionnaire_pour(onb_questionnaire_dossier($d, $q), $type));  // questionnaire figé à l'envoi (catalogue), sinon Paramètres
    $attendues = array_values(array_filter($champs, fn($c) => $c['type'] === 'fichier'));
    $recus = [];
    foreach ($d['fichiers'] ?? [] as $f) {
        $recus[$f['champ']] = true;
    }
    $statut = onb_statut($d);
    $dernier = $d ? onb_dernier_envoi($d) : '';
    $jeton = in_array($statut, ['ENVOYE', 'RELANCE'], true) ? onb_jeton_en_clair($d) : '';  // reçu : le lien ne montre plus que « bien reçu »
    $c = $p['contacts'][0] ?? [];
    return ['pid' => $p['id'], 'nom' => $p['denomination'], 'type' => $type, 'type_libelle' => ONB_TYPES[$type] ?? $type,
        'contact' => trim(($d['prenom'] ?? $c['prenom'] ?? '') . ' ' . ($d['nom_contact'] ?? $c['nom'] ?? '')), 'email' => (string)($d['email'] ?? $c['email'] ?? ''),
        'statut' => $statut, 'envoye_le' => $d['envoye_le'] ?? null, 'envoye_par' => $d['envoye_par'] ?? '', 'relances' => $d['relances'] ?? [],
        'recu_le' => $d['recu_le'] ?? null, 'range_le' => $d['range_le'] ?? null, 'rangement' => $d['rangement'] ?? null,
        'rangement_erreur' => (string)($d['rangement_erreur'] ?? ''), 'mails_en_attente' => !empty($d['mails_en_attente']),
        'expire_le' => $d['jeton']['expire'] ?? '', 'brouillon_le' => $d['brouillon_le'] ?? null,
        'pieces_recues' => count(array_filter($attendues, fn($c) => isset($recus[$c['id']]))), 'pieces_attendues' => count($attendues),
        'fichiers_n' => count($d['fichiers'] ?? []), 'pieces_crm' => count(onb_pieces_a_ranger($d)), 'a_ranger' => onb_a_ranger($d),
        'lien' => $jeton !== '' ? onb_lien_public($jeton) : '', 'signee_le' => $p['signee_le'] ?? '',
        'interrompu' => $d['interrompu'] ?? null, 'archive' => $d['archive'] ?? null, 'archives_sp' => vue_archives_sp($d['sp_archives'] ?? null),
        'a_relancer' => empty($d['archive']) && in_array($statut, ['ENVOYE', 'RELANCE', 'EXPIRE'], true) && count($d['relances'] ?? []) < ONB_RELANCES_MAX
            && $dernier !== '' && jours_entre($dernier, aujourdhui()) >= ONB_RELANCE_JOURS];
}

/** Réponses et pièces, section par section, pour l'écran du CRM et le PDF. */
function onb_sections_recues(array $d, array $q): array
{
    $type = (string)($d['type'] ?? 'SOCIETE');
    $par_champ = [];
    foreach ($d['fichiers'] as $f) {
        $par_champ[$f['champ']][] = ['id' => $f['id'], 'nom' => $f['nom'], 'taille' => $f['taille'], 'le' => $f['le'], 'ext' => $f['ext'],
            'range_le' => $f['range_le'] ?? null, 'sharepoint' => (string)($f['sharepoint'] ?? '')];
    }
    $vus = [];
    $out = [];
    foreach (onb_questionnaire_pour(onb_questionnaire_dossier($d, $q), $type)['sections'] as $s) {
        $lignes = [];
        foreach ($s['champs'] as $c) {
            $vus[$c['id']] = true;
            $lignes[] = ['id' => $c['id'], 'libelle' => $c['libelle'], 'type' => $c['type'], 'obligatoire' => $c['obligatoire'],
                'valeur' => $c['type'] === 'fichier' ? '' : (string)($d['reponses'][$c['id']] ?? ''), 'fichiers' => $par_champ[$c['id']] ?? []];
        }
        $out[] = ['titre' => $s['titre'], 'lignes' => $lignes];
    }
    $autres = [];  // réponses à des champs retirés du questionnaire depuis : gardées, montrées quand même
    foreach ($d['reponses'] as $id => $v) {
        if (!isset($vus[$id]) && $v !== '') {
            $autres[] = ['id' => $id, 'libelle' => $id, 'type' => 'texte', 'obligatoire' => false, 'valeur' => (string)$v, 'fichiers' => []];
        }
    }
    foreach ($par_champ as $id => $fs) {
        if (!isset($vus[$id])) {
            $autres[] = ['id' => $id, 'libelle' => $id, 'type' => 'fichier', 'obligatoire' => false, 'valeur' => '', 'fichiers' => $fs];
        }
    }
    if ($autres) {
        $out[] = ['titre' => 'Autres réponses', 'lignes' => $autres];
    }
    return $out;
}

// ---------- Rangement dans SharePoint ----------
/** « Copie d’une pièce d’identité/passeport… » + « DUPONT Jean » -> « PIECE IDENTITE - DUPONT Jean » (coupé à « ( » ou « / »). */
function onb_nom_piece(string $libelle, string $personne): string
{
    $t = sans_accents_majuscules(str_replace(["'", '’'], ' ', preg_replace('/\s*[(\/].*$/', '', $libelle) ?? $libelle));
    $mots = array_values(array_filter(preg_split('/[^A-Z0-9]+/', $t) ?: [], fn($m) => $m !== '' && !in_array($m, ONB_MOTS_VIDES, true)));
    $base = mb_substr(implode(' ', $mots) ?: 'PIECE', 0, 40);
    return trim($base . ' - ' . preg_replace('/[\\\\\/:*?"<>|]+/', ' ', $personne));
}

/** Comme sp_deposer, mais un fichier de plus de 4 Mo passe par une session d'envoi Graph (morceaux de 5 Mio). [id, nom]. */
function sp_deposer_gros(Boite $b, array $dossier, array $pris, string $base, string $ext, string $contenu): array
{
    if (strlen($contenu) <= SP_TAILLE_MAX) {
        return sp_deposer($b, $dossier, $pris, $base, $ext, $contenu);
    }
    $pris = array_flip(array_map('mb_strtolower', $pris));
    for ($n = 1; $n < 100; $n++) {
        $nom = $base . ($n > 1 ? " ($n)" : '') . $ext;
        if (isset($pris[mb_strtolower($nom)])) {
            continue;
        }
        $s = $b->appel('POST', "/drives/{$dossier['drive']}/items/{$dossier['id']}:/" . rawurlencode($nom) . ':/createUploadSession', [
            'json' => ['item' => ['@microsoft.graph.conflictBehavior' => 'fail', 'name' => $nom]], 'conflit' => true, 'refus' => SP_REFUS, 'service' => 'SharePoint']);
        if ($s === false || empty($s['uploadUrl'])) {
            continue;  // nom pris entre-temps
        }
        $total = strlen($contenu);
        $morceau = 5 * 1024 * 1024;  // multiple de 320 Kio, comme Microsoft le demande
        $r = '';
        for ($debut = 0; $debut < $total; $debut += $morceau) {
            $bloc = substr($contenu, $debut, $morceau);
            $fin = $debut + strlen($bloc) - 1;
            [$code, $r] = http('PUT', $s['uploadUrl'], ["Content-Range: bytes $debut-$fin/$total"], $bloc, 300);  // adresse pré-autorisée : pas de jeton
            if ($code >= 400) {
                throw new ErreurOutlook("SharePoint a refusé l'envoi de $nom ($code).");
            }
        }
        $item = json_decode($r, true);
        return [(string)($item['id'] ?? ''), $nom];
    }
    throw new ErreurOutlook("Impossible de trouver un nom libre pour $base$ext dans SharePoint.");
}

/** Texte découpé en lignes qui tiennent dans $largeur points. */
function onb_pdf_lignes(PdfSimple $pdf, string $texte, float $largeur, float $taille, bool $gras = false): array
{
    $lignes = [];
    foreach (preg_split('/\r?\n/', $texte) as $paragraphe) {
        $ligne = '';
        foreach (preg_split('/\s+/', trim($paragraphe)) as $mot) {
            $essai = $ligne === '' ? $mot : "$ligne $mot";
            if ($ligne !== '' && $pdf->largeur($essai, $taille, $gras) > $largeur) {
                $lignes[] = $ligne;
                $ligne = $mot;
            } else {
                $ligne = $essai;
            }
        }
        $lignes[] = $ligne;
    }
    return $lignes;
}

/** « Reponses onboarding - CLIENT.pdf » : toutes les réponses, section par section, et la liste des pièces reçues. */
function onb_pdf_reponses(array $p, array $d, array $q): string
{
    $pdf = new PdfSimple();
    $pdf->page();
    $y = 0.0;
    $haut = function () use ($pdf, &$y) {
        $y = 48.0;
    };
    $place = function (float $h) use ($pdf, &$y, $haut) {
        if ($y + $h > PdfSimple::HAUTEUR - 50) {
            $pdf->page();
            $haut();
        }
    };
    $haut();
    $pdf->texte(50, $y, 'Questionnaire d’onboarding : réponses', 15, true);
    $y += 20;
    $contact = trim(($d['prenom'] ?? '') . ' ' . mb_strtoupper((string)($d['nom_contact'] ?? '')));
    $pdf->texte(50, $y, (string)$p['denomination'] . ($contact !== '' ? " · $contact" : '') . ' · ' . (ONB_TYPES[$d['type'] ?? ''] ?? '')
        . ' · reçu le ' . jjmmaaaa(substr((string)($d['recu_le'] ?? ''), 0, 10)) . ' à ' . substr((string)($d['recu_le'] ?? ''), 11, 5), 9.5, false, 'g', [110, 110, 110]);
    $y += 22;
    foreach (onb_sections_recues($d, $q) as $s) {
        $place(40);
        $y += 8;
        $pdf->texte(50, $y, mb_strtoupper($s['titre']), 10, true, 'g', [102, 98, 255]);
        $y += 6;
        $pdf->trait(50, $y, PdfSimple::LARGEUR - 50, $y, [102, 98, 255], 0.8);
        $y += 16;
        foreach ($s['lignes'] as $l) {
            if ($l['type'] === 'fichier') {
                $valeur = $l['fichiers'] ? count($l['fichiers']) . ' fichier(s) reçu(s) : ' . implode(', ', array_column($l['fichiers'], 'nom'))
                    : ($l['obligatoire'] ? 'MANQUANT' : 'non fourni');
            } else {
                $valeur = $l['valeur'] !== '' ? ($l['type'] === 'date' ? jjmmaaaa($l['valeur']) : $l['valeur']) : '–';
            }
            $libelles = onb_pdf_lignes($pdf, $l['libelle'], 190, 9, true);
            $valeurs = onb_pdf_lignes($pdf, $valeur, 290, 9);
            $h = max(count($libelles), count($valeurs)) * 12 + 4;
            $place($h);
            foreach ($libelles as $i => $t) {
                $pdf->texte(50, $y + $i * 12, $t, 9, true, 'g', [60, 60, 60]);
            }
            foreach ($valeurs as $i => $t) {
                $pdf->texte(250, $y + $i * 12, $t, 9, false, 'g', $valeur === 'MANQUANT' ? [194, 52, 58] : [30, 30, 30]);
            }
            $y += $h;
        }
    }
    $n = $pdf->nombre_pages();
    for ($i = 0; $i < $n; $i++) {
        $pdf->sur_page($i);
        $pdf->texte(PdfSimple::LARGEUR - 50, PdfSimple::HAUTEUR - 30, ONB_CABINET . ' · CRM Cabinet · ' . ($i + 1) . "/$n", 8, false, 'd', [150, 150, 150]);
    }
    return $pdf->sortie('Réponses onboarding - ' . $p['denomination']);
}

/** Dépose les pièces choisies (renommées lisiblement) dans le dossier des pièces d'onboarding › <CLIENT> (dossiers créés s'ils manquent),
 *  et le PDF des réponses au premier rangement. Retourne {dossier, fichiers (noms déposés cette fois), ranges {id de pièce: nom}}. */
function onb_ranger(Boite $b, array $p, array $d, array $q, array $choisies): array
{
    sp_verifier_compte($b);
    [$racine] = sp_dossier_ou_creer($b, SP_ONBOARDING);
    $nom = nom_dossier_client(['type' => $d['type'], 'denomination' => $p['denomination'], 'prenom' => $d['prenom'], 'nom' => $d['nom_contact']]);
    $client = null;
    $cle = cle_mots(mots($nom));  // dossier du client déjà là, forme juridique et accents mis à part (comme pour les lettres de mission)
    foreach (sp_enfants($b, $racine) ?? [] as $x) {
        if ($x['dossier'] && (mb_strtoupper($x['nom']) === $nom || ($cle !== '' && cle_mots(mots($x['nom'])) === $cle))) {
            $client = ['drive' => $racine['drive'], 'id' => $x['id'], 'nom' => $x['nom']];
            break;
        }
    }
    $client ??= sp_sous_dossier($b, $racine, $nom)[0];
    $pris = array_column(sp_enfants($b, $client) ?? [], 'nom');
    $champs = onb_champs(onb_questionnaire_pour(onb_questionnaire_dossier($d, $q), (string)$d['type']));
    $personne = trim(mb_strtoupper((string)(($d['reponses']['nom'] ?? '') ?: $d['nom_contact'])) . ' ' . (($d['reponses']['prenom'] ?? '') ?: $d['prenom']));
    $fichiers = [];
    $ranges = [];
    foreach ($choisies as $f) {
        $chemin = onb_fichier_chemin((string)$d['client'], $f);
        if (!is_file($chemin)) {
            continue;
        }
        $base = onb_nom_piece((string)($champs[$f['champ']]['libelle'] ?? $f['champ']), $personne !== '' ? $personne : $nom);
        [, $nom_fichier] = sp_deposer_gros($b, $client, $pris, $base, '.' . $f['ext'], (string)file_get_contents($chemin));
        $pris[] = $nom_fichier;
        $fichiers[] = $nom_fichier;
        $ranges[$f['id']] = $nom_fichier;
    }
    if (empty($d['range_le'])) {
        [, $nom_pdf] = sp_deposer($b, $client, $pris, 'Reponses onboarding - ' . sans_accents_majuscules($client['nom']), '.pdf', onb_pdf_reponses($p, $d, $q));
        $fichiers[] = $nom_pdf;
    }
    return ['dossier' => str_replace('/', ' › ', RACINE_ONBOARDING) . ' › ' . $client['nom'], 'fichiers' => $fichiers, 'ranges' => $ranges];
}

/** Fichiers de l'onboarding déjà déposés dans SharePoint : [[nom, dossier d'origine]]. */
function onb_fichiers_sharepoint(?array $d): array
{
    $r = $d['rangement'] ?? null;
    if (!is_array($r) || empty($r['dossier'])) {
        return [];
    }
    $dossier = SP_RACINE . '/' . str_replace(' › ', '/', (string)$r['dossier']);
    return array_map(fn($n) => [(string)$n, $dossier], $r['fichiers'] ?? []);
}

/** Réponses texte reportées sur la fiche (e-mail, téléphone, prénom du contact ; adresse hors société), sans écraser une valeur saisie.
 *  Retourne les champs reportés. À appeler sous verrou. */
function onb_reporter_sur_fiche(Registre $reg, string $pid, array $d): array
{
    $reg->recharger();
    $p = &$reg->trouver($pid);
    if ($p === null) {
        return [];
    }
    $r = $d['reponses'];
    $faits = [];
    if (!empty($p['contacts'])) {
        $c = &$p['contacts'][0];
        foreach (['email' => 'e-mail', 'telephone' => 'téléphone', 'prenom' => 'prénom'] as $k => $libelle) {
            if (trim((string)($c[$k] ?? '')) === '' && trim((string)($r[$k] ?? '')) !== '') {
                $c[$k] = trim((string)$r[$k]);
                $faits[] = $libelle;
            }
        }
        unset($c);
    } elseif (trim((string)($r['nom'] ?? '')) !== '') {
        $p['contacts'][] = ['id' => uuid_hex(), 'role' => 'CONTACT_PRINCIPAL', 'civilite' => '', 'prenom' => trim((string)($r['prenom'] ?? '')),
            'nom' => trim((string)$r['nom']), 'email' => trim((string)($r['email'] ?? '')), 'telephone' => trim((string)($r['telephone'] ?? '')), 'fonction' => ''];
        $faits[] = 'contact';
    }
    if (($d['type'] ?? '') !== 'SOCIETE') {  // pour une société, l'adresse de la fiche est le siège, pas celle du dirigeant
        foreach (['adresse' => 'adresse', 'cp' => 'code postal', 'ville' => 'ville'] as $k => $libelle) {
            if (trim((string)($p[$k] ?? '')) === '' && trim((string)($r[$k] ?? '')) !== '') {
                $p[$k] = trim((string)$r[$k]);
                $faits[] = $libelle;
            }
        }
    }
    if ($faits) {
        $reg->noter($p, 'Fiche complétée depuis le questionnaire d’onboarding : ' . implode(', ', $faits) . '.');
        $reg->enregistrer();
    }
    return $faits;
}

/** Les méthodes de l'API pour l'onboarding (routes dans api.php). */
trait ApiOnboarding
{
    /** Clients en onboarding (statut CLIENT, onboarding EN_COURS) avec l'état de leur questionnaire. */
    private function onb_clients(): array
    {
        $this->reg()->recharger();
        return array_values(array_filter($this->reg()->prospects, fn($p) => ($p['statut'] ?? '') === 'CLIENT' && ($p['onboarding'] ?? '') === 'EN_COURS'));
    }

    private function onb_client_ou_404(string $pid): array
    {
        $p = $this->prospect_ou_404($pid);
        if (($p['statut'] ?? '') !== 'CLIENT') {
            arret(409, 'Ce dossier n’est pas encore client : signez d’abord la lettre de mission.');
        }
        return $p;
    }

    /** [en cours, archivés] : la page Onboarding ne montre que les premiers ; les archivés sont dans Paramètres › Archives. */
    private function onb_listes(): array
    {
        $q = onb_questionnaire();
        $dossiers = onb_dossiers();
        $clients = $archives = [];
        foreach ($this->reg()->prospects as $p) {
            $d = $dossiers[$p['id']] ?? null;
            if (($p['statut'] ?? '') !== 'CLIENT') {
                continue;
            }
            if (!empty($d['archive'])) {
                $archives[] = onb_vue_cabinet($p, $d, $q);  // archivé : à part, quel que soit l'état de l'onboarding
            } elseif (($p['onboarding'] ?? '') === 'EN_COURS') {
                $clients[] = onb_vue_cabinet($p, $d, $q);
            }
        }
        usort($clients, fn($a, $b) => [self::ONB_ORDRE[$a['statut']] ?? 9, $a['nom']] <=> [self::ONB_ORDRE[$b['statut']] ?? 9, $b['nom']]);
        usort($archives, fn($a, $b) => strcmp((string)$b['archive']['le'], (string)$a['archive']['le']));
        return [$clients, $archives];
    }

    private function onb_liste(): array
    {
        [$clients] = $this->onb_listes();
        $dossiers = onb_dossiers();
        $b = $this->boite();
        $mails = count(array_filter($dossiers, fn($d) => !empty($d['recu_le']) && !empty($d['mails_en_attente']) && empty($d['archive'])));
        return ['clients' => $clients, 'a_relancer' => count(array_filter($clients, fn($c) => $c['a_relancer'])),
            'automatique' => $mails > 0 && $b->adresse() !== '' && !$b->personnel(), 'a_ranger' => count(array_filter($clients, fn($c) => $c['a_ranger'])),
            'mails_en_attente' => $mails];
    }

    private const ONB_ORDRE = ['RECU' => 0, 'EXPIRE' => 1, 'RELANCE' => 2, 'ENVOYE' => 3, 'NON_ENVOYE' => 4, 'REVOQUE' => 4, 'INTERROMPU' => 4, 'RANGE' => 5];

    private function onb_detail(string $pid): array
    {
        $p = $this->onb_client_ou_404($pid);
        $d = onb_dossier_lire($pid);
        $q = onb_questionnaire();
        return ['client' => onb_vue_cabinet($p, $d, $q), 'sections' => $d ? onb_sections_recues($d, $q) : []];
    }

    private function onb_parametres(): array
    {
        return ['questionnaire' => onb_questionnaire(), 'mails' => onb_mails(), 'types' => ONB_TYPES, 'types_champ' => ONB_TYPES_CHAMP, 'variables' => ONB_VARIABLES];
    }

    private function onb_standard(): array
    {
        return ['questionnaire' => ONB_QUESTIONNAIRE, 'mails' => ONB_MAILS];
    }

    private function onb_parametres_enregistrer(): array
    {
        $d = corps();
        $q = is_array($d['questionnaire'] ?? null) ? onb_questionnaire_valider($d['questionnaire']) : null;
        sous_verrou(function () use ($d, $q) {
            if ($q !== null) {
                ecrire_json(onb_racine() . '/questionnaire.json', $q);
            }
            if (is_array($d['mails'] ?? null)) {
                onb_mails_enregistrer($d['mails']);
            }
        });
        journal_securite('onboarding_parametres', $this->moi['identifiant']);
        return ['ok' => true] + $this->onb_parametres();
    }

    private function onb_action(string $pid, string $quoi): array
    {
        $p = $this->onb_client_ou_404($pid);
        $d = corps();
        $archive = !empty(onb_dossier_lire($pid)['archive']);
        if ($archive && in_array($quoi, ['envoyer', 'relancer', 'ranger', 'reprendre'], true)) {
            arret(409, ONB_ARCHIVE);
        }
        $vue = fn() => onb_vue_cabinet($this->prospect_ou_404($pid), onb_dossier_lire($pid), onb_questionnaire());
        $moi = $this->moi['identifiant'];
        switch ($quoi) {
            case 'interrompre':  // le lien ne marche plus (« plus actif ») ; brouillon, réponses et pièces restent
                $fait = sous_verrou(function () use ($pid, $moi) {
                    $dossier = onb_dossier_lire($pid);
                    if ($dossier === null || !in_array(onb_statut($dossier), ['ENVOYE', 'RELANCE', 'EXPIRE', 'REVOQUE'], true)) {
                        return false;
                    }
                    onb_jeton_interrompre($dossier);
                    $dossier['interrompu'] = ['le' => maintenant_minutes(), 'par' => $moi];
                    onb_dossier_ecrire($pid, $dossier);
                    return true;
                });
                if (!$fait) {
                    arret(409, onb_statut(onb_dossier_lire($pid)) === 'INTERROMPU' ? 'Déjà interrompu.' : 'Rien à interrompre : aucun lien en cours.');
                }
                $this->reg()->journal($pid, 'Questionnaire d’onboarding interrompu (lien désactivé, réponses gardées).');
                journal_securite('onboarding_interrompu', $moi, ['dossier' => substr($pid, 0, 8)]);
                return ['ok' => true, 'client' => $vue()];
            case 'reprendre':  // nouveau lien (à copier), le client repart de son brouillon
                $fait = sous_verrou(function () use ($pid, $moi) {
                    $dossier = onb_dossier_lire($pid);
                    if ($dossier === null || empty($dossier['interrompu'])) {
                        return false;
                    }
                    $dossier['interruptions'][] = $dossier['interrompu'] + ['repris_le' => maintenant_minutes(), 'repris_par' => $moi];
                    unset($dossier['interrompu']);
                    onb_jeton_emettre($pid, $dossier);
                    onb_dossier_ecrire($pid, $dossier);
                    return true;
                });
                if (!$fait) {
                    arret(409, 'Ce questionnaire n’est pas interrompu.');
                }
                $this->reg()->journal($pid, 'Questionnaire d’onboarding repris : nouveau lien.');
                journal_securite('onboarding_repris', $moi, ['dossier' => substr($pid, 0, 8)]);
                return ['ok' => true, 'client' => $vue()];
            case 'archiver':
            case 'desarchiver':
            case 'archives-sharepoint':
                return $this->onb_archivage($p, $quoi);
            case 'envoyer':
                return $this->onb_envoyer_lien($p, 'invitation', is_string($d['a'] ?? null) ? trim($d['a']) : '');
            case 'relancer':
                $dossier = onb_dossier_lire($pid);
                if ($dossier === null || empty($dossier['envoye_le'])) {
                    arret(409, 'Envoyez d’abord le questionnaire.');
                }
                if (!empty($dossier['recu_le'])) {
                    arret(409, 'Le questionnaire est déjà reçu.');
                }
                return $this->onb_envoyer_lien($p, 'relance', '');
            case 'revoquer':
                sous_verrou(function () use ($pid) {
                    $dossier = onb_dossier_lire($pid);
                    if ($dossier !== null) {
                        onb_jeton_revoquer($pid, $dossier);
                        onb_dossier_ecrire($pid, $dossier);
                    }
                });
                $this->reg()->journal($pid, 'Lien du questionnaire d’onboarding révoqué.');
                journal_securite('onboarding_revoque', $this->moi['identifiant'], ['dossier' => substr($pid, 0, 8)]);
                return ['ok' => true, 'client' => onb_vue_cabinet($this->prospect_ou_404($pid), onb_dossier_lire($pid), onb_questionnaire())];
            case 'ranger':  // fichiers : identifiants des pièces cochées ; absent = toutes celles pas encore rangées
                $ids = is_array($d['fichiers'] ?? null) ? array_values(array_filter($d['fichiers'], 'is_string')) : null;
                [$vue, $erreur, $action] = $this->onb_ranger_dossier($pid, $ids);
                if ($erreur !== '') {
                    return [409, ['erreur' => $erreur, 'action' => $action, 'client' => $vue]];
                }
                return ['ok' => true, 'client' => $vue];
        }
        arret(404, 'Introuvable.');
    }

    /** Nouveau lien envoyé au client (invitation ou relance) depuis la boîte de la personne connectée ; l'ancien lien ne marche plus. */
    private function onb_envoyer_lien(array $p, string $modele, string $a): array
    {
        $pid = $p['id'];
        $dossier = onb_dossier_lire($pid) ?? onb_dossier_initialiser($p);
        $base = onb_dossier_initialiser($p);  // nom, contact et type suivent la fiche ; l'adresse d'envoi peut être changée à l'envoi
        foreach (['nom', 'prenom', 'nom_contact', 'type'] as $k) {
            $dossier[$k] = $base[$k];
        }
        $a = $a !== '' ? $a : (string)(($dossier['email'] ?? '') ?: $base['email']);
        if (!email_valide($a)) {
            throw new ErreurSaisie(['a' => 'Renseignez l’adresse e-mail du contact (fiche du client), ou saisissez-la ici.']);
        }
        $jeton = bin2hex(random_bytes(24));
        $lien = onb_lien_public($jeton);
        $m = onb_mails()[$modele];
        $dossier['email'] = $a;
        $vars = onb_variables($dossier, $lien);
        try {
            if (!MODE_DEMO) {  // démo : aucun mail ne part ; le lien est créé et se copie depuis la fiche (« Copier le lien »)
                $this->boite()->envoyer([$a], onb_remplir($m[0], $vars), onb_corps_html(onb_remplir($m[1], $vars), $this->moi['identifiant']));
            }
        } catch (ErreurOutlook $e) {
            return $this->erreur_outlook($e);
        }
        $maintenant = maintenant_minutes();
        sous_verrou(function () use ($pid, $dossier, $jeton, $a, $modele, $maintenant) {
            $d = onb_dossier_lire($pid) ?? $dossier;
            foreach (['nom', 'prenom', 'nom_contact', 'type'] as $k) {
                $d[$k] = $dossier[$k];
            }
            $d['email'] = $a;
            $d['envoye_par'] = $this->moi['identifiant'];
            if (!empty($d['interrompu'])) {  // un nouveau lien envoyé reprend aussi un questionnaire interrompu
                $d['interruptions'][] = $d['interrompu'] + ['repris_le' => $maintenant, 'repris_par' => $this->moi['identifiant']];
                unset($d['interrompu']);
            }
            onb_jeton_emettre($pid, $d, $jeton);
            if ($modele === 'invitation') {
                $d = onb_catalogue_figer_envoi($this->prospect_ou_404($pid), $d);  // template du catalogue (s'il a été préparé) -> questionnaire figé, version gardée
                $d['envoye_le'] = $maintenant;
                $d['relances'] = [];
                $d['recu_le'] = null;  // nouveau lien : le client peut compléter ou corriger, ses réponses et pièces restent
                $d['range_le'] = null;
                $d['rangement'] = null;
                $d['rangement_erreur'] = '';
                $d['mails_en_attente'] = false;
                $d['accuse_le'] = null;
                $d['notifie_le'] = null;
            } else {
                $d['relances'][] = $maintenant;
            }
            onb_dossier_ecrire($pid, $d);
            $this->reg()->journal($pid, ($modele === 'invitation' ? 'Questionnaire d’onboarding envoyé à ' : 'Questionnaire d’onboarding : relance envoyée à ') . $a . (MODE_DEMO ? ' (démo : mail simulé, lien à copier)' : '') . '.');
        });
        journal_securite('onboarding_' . $modele, $this->moi['identifiant'], ['dossier' => substr($pid, 0, 8)]);
        return ['ok' => true, 'client' => onb_vue_cabinet($this->prospect_ou_404($pid), onb_dossier_lire($pid), onb_questionnaire())];
    }

    /**
     * Archiver un onboarding : il quitte la liste (filtre « Archivés »), rien n'est effacé ; un lien en cours est interrompu ; les fichiers
     * déjà rangés dans SharePoint vont dans le dossier des pièces d'onboarding › 0. Archives › client. Désarchiver les remet à leur place (le lien,
     * lui, reste interrompu : « Reprendre » en donne un nouveau). « archives-sharepoint » relance le déplacement resté à faire.
     */
    private function onb_archivage(array $p, string $quoi): array
    {
        $pid = $p['id'];
        $moi = $this->moi['identifiant'];
        if ($quoi !== 'archives-sharepoint') {
            $change = sous_verrou(function () use ($p, $pid, $quoi, $moi) {
                $d = onb_dossier_lire($pid) ?? onb_dossier_initialiser($p);
                if (($quoi === 'archiver') === !empty($d['archive'])) {
                    return false;  // déjà dans cet état
                }
                if ($quoi === 'archiver') {
                    $statut = onb_statut($d);
                    if (in_array($statut, ['ENVOYE', 'RELANCE'], true)) {
                        onb_jeton_interrompre($d);
                        $d['interrompu'] = ['le' => maintenant_minutes(), 'par' => $moi, 'archivage' => true];
                    }
                    $d['archive'] = ['le' => maintenant_minutes(), 'par' => $moi, 'statut_avant' => $statut];
                } else {
                    $d['archivages'][] = $d['archive'] + ['desarchive_le' => maintenant_minutes(), 'desarchive_par' => $moi];
                    unset($d['archive']);
                }
                onb_dossier_ecrire($pid, $d);
                return true;
            });
            if ($change) {
                $this->reg()->journal($pid, $quoi === 'archiver' ? 'Onboarding archivé.' : 'Onboarding désarchivé.');
                journal_securite('onboarding_' . $quoi, $moi, ['dossier' => substr($pid, 0, 8)]);
            }
        }
        $d = onb_dossier_lire($pid) ?? onb_dossier_initialiser($p);
        $suivi = sp_archives_synchroniser($this->boite(), $d['sp_archives'] ?? [], onb_fichiers_sharepoint($d), !empty($d['archive']), SP_ONBOARDING_ARCHIVES);
        if ($suivi['fichiers'] || isset($d['sp_archives'])) {
            sous_verrou(function () use ($pid, $suivi) {
                $d = onb_dossier_lire($pid);
                if ($d === null) {
                    return;
                }
                $r = $suivi['renommes'];
                if ($r && is_array($d['rangement'] ?? null)) {
                    $d['rangement']['fichiers'] = array_map(fn($n) => $r[$n] ?? $n, $d['rangement']['fichiers'] ?? []);
                    foreach ($d['fichiers'] as &$f) {
                        if (isset($f['sharepoint'], $r[$f['sharepoint']])) {
                            $f['sharepoint'] = $r[$f['sharepoint']];
                        }
                    }
                    unset($f);
                }
                $d['sp_archives'] = ['fichiers' => $suivi['fichiers'], 'a_faire' => $suivi['a_faire'], 'erreur' => $suivi['erreur'], 'le' => maintenant_minutes()];
                onb_dossier_ecrire($pid, $d);
            });
        }
        return ['ok' => true, 'client' => onb_vue_cabinet($this->prospect_ou_404($pid), onb_dossier_lire($pid), onb_questionnaire()), 'action' => $suivi['action']];
    }

    /** Range dans SharePoint les pièces choisies ($ids, null = toutes celles pas encore rangées) et, la première fois, le PDF des
     *  réponses, puis complète la fiche. Les pièces non choisies restent dans le CRM, rangeables plus tard. [vue, erreur, action]. */
    private function onb_ranger_dossier(string $pid, ?array $ids = null): array
    {
        $p = $this->prospect_ou_404($pid);
        $q = onb_questionnaire();
        $d = onb_dossier_lire($pid);
        if ($d === null || empty($d['recu_le'])) {
            arret(409, 'Rien à ranger : le questionnaire n’est pas encore reçu.');
        }
        $choisies = array_values(array_filter(onb_pieces_a_ranger($d), fn($f) => $ids === null || in_array($f['id'], $ids, true)));
        if (!empty($d['range_le']) && $choisies === []) {
            return [onb_vue_cabinet($p, $d, $q), '', null];  // déjà rangé, rien de plus à déposer
        }
        try {
            $rangement = onb_ranger($this->boite(), $p, $d, $q, $choisies);
        } catch (ErreurOutlook $e) {
            sous_verrou(function () use ($pid, $e) {
                $d = onb_dossier_lire($pid) ?? [];
                $d['rangement_erreur'] = $e->getMessage();
                onb_dossier_ecrire($pid, $d);
            });
            return [onb_vue_cabinet($p, onb_dossier_lire($pid), $q), $e->getMessage(), $e->action];
        }
        $faits = sous_verrou(function () use ($pid, $rangement) {
            $d = onb_dossier_lire($pid) ?? [];
            $premier = empty($d['range_le']);
            $maintenant = maintenant_minutes();
            foreach ($d['fichiers'] as &$f) {
                if (isset($rangement['ranges'][$f['id']])) {
                    $f['range_le'] = $maintenant;
                    $f['sharepoint'] = $rangement['ranges'][$f['id']];
                }
            }
            unset($f);
            $d['range_le'] = $maintenant;
            $d['range_par'] = $this->moi['identifiant'];
            $d['rangement'] = ['dossier' => $rangement['dossier'], 'fichiers' => array_merge($d['rangement']['fichiers'] ?? [], $rangement['fichiers'])];
            $d['rangement_erreur'] = '';
            onb_dossier_ecrire($pid, $d);
            $faits = onb_reporter_sur_fiche($this->reg(), $pid, $d);
            $n = count($rangement['ranges']);
            $gardees = count(onb_pieces_a_ranger($d));
            $this->reg()->journal($pid, $premier
                ? "Questionnaire d’onboarding rangé dans SharePoint ({$rangement['dossier']}) : $n pièce(s) et le PDF des réponses"
                    . ($gardees ? ", $gardees pièce(s) gardée(s) dans le CRM." : '.')
                : "Onboarding : $n pièce(s) de plus rangée(s) dans SharePoint ({$rangement['dossier']})" . ($gardees ? ", $gardees gardée(s) dans le CRM." : '.'));
            return $faits;
        });
        journal_securite('onboarding_range', $this->moi['identifiant'], ['dossier' => substr($pid, 0, 8), 'fichiers' => count($rangement['fichiers'])]);
        return [onb_vue_cabinet($this->prospect_ou_404($pid), onb_dossier_lire($pid), $q) + ['fiche' => $faits], '', null];
    }

    /** À l'ouverture de la page Onboarding : les mails restés en attente partent avec la boîte de la personne. Le rangement dans
     *  SharePoint, lui, n'est jamais automatique : un humain choisit les pièces (« Ranger dans SharePoint »). */
    private function onb_automatique(): array
    {
        $b = $this->boite();
        if ($b->adresse() === '' || $b->personnel()) {
            return ['ok' => true, 'mails' => 0, 'erreur' => 'Boîte du cabinet non connectée.'];
        }
        $mails = 0;
        foreach (onb_dossiers() as $pid => $d) {
            if (empty($d['recu_le']) || empty($d['mails_en_attente']) || !empty($d['archive']) || !onb_toujours_client((string)$pid)) {
                continue;
            }
            $apres = onb_mails_apres_reception($pid, $d, $this->moi['identifiant']);
            sous_verrou(function () use ($pid, $apres) {
                $actuel = onb_dossier_lire($pid) ?? [];
                foreach (['accuse_le', 'notifie_le', 'mails_en_attente'] as $k) {
                    $actuel[$k] = $apres[$k] ?? null;
                }
                onb_dossier_ecrire($pid, $actuel);
            });
            $mails += empty($apres['mails_en_attente']) ? 1 : 0;
        }
        return ['ok' => true, 'mails' => $mails, 'erreur' => ''];
    }

    /** Une pièce reçue, pour le cabinet seulement (voir dans le navigateur ou télécharger). */
    private function onb_fichier(string $pid, string $fid): never
    {
        $this->onb_client_ou_404($pid);
        $d = onb_dossier_lire($pid) ?? arret(404, 'Dossier introuvable.');
        foreach ($d['fichiers'] as $f) {
            if ($f['id'] === $fid && is_file(onb_fichier_chemin($pid, $f))) {
                $type = ['pdf' => 'application/pdf', 'jpg' => 'image/jpeg', 'png' => 'image/png'][$f['ext']] ?? 'application/octet-stream';
                $nom = preg_replace('/\.[A-Za-z0-9]+$/', '', $f['nom']) . '.' . $f['ext'];
                envoyer_fichier(onb_fichier_chemin($pid, $f), $nom, $type, ($_GET['voir'] ?? '') !== '1', false,
                    "sandbox; default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; object-src 'self'");
            }
        }
        arret(404, 'Fichier introuvable.');
    }
}
