<?php
/**
 * Suivi de la signature électronique des lettres de mission (service de signature de la profession, JeSignExpert), sans API
 * officielle : dans la version du cabinet, une extension de navigateur travaille dans l'onglet où la personne est connectée
 * au service et parle au CRM avec la session de la personne. Cette extension n'est PAS publiée ici (elle dépend de l'interface
 * interne du service) : ce fichier garde seulement le suivi côté CRM. Le CRM ne garde ni identifiant ni jeton du service.
 *
 * Côté CRM, chaque lettre porte un état « jse » :
 *   a_envoyer  demandée depuis Livrables (signataire choisi) ; l'extension la prendra à la prochaine ouverture de l'extranet
 *   preparee   créée dans JeSignExpert par l'extension (PDF déposé, signataire renseigné) : reste le clic « Envoyer » sur l'extranet
 *   envoyee    envoyée au client ; l'extension relit le statut à chaque ouverture de l'extranet
 *   signee     signée : PDF signé (et preuve) gardés dans le CRM, rangés dans SharePoint › Lettres de mission › client,
 *              prospect passé « client » (onboarding) ; refusee / annulee / expiree sinon ; erreur = l'extension n'a pas pu
 *   interrompue mise en pause depuis le CRM (état d'avant gardé dans « avant ») : hors de la file de l'extension, plus suivie ;
 *              « Reprendre » remet l'état d'avant. Un envoi déjà parti chez JeSignExpert s'annule à la main sur l'extranet.
 * L'extension parle au CRM avec la session de la personne (cookie) : rien de plus à installer ni à régler.
 */
declare(strict_types=1);

const JSE_EXTRANET = 'https://extranet.jesignexpert.com/extranet';
const JSE_ETATS = ['a_envoyer', 'preparee', 'envoyee', 'signee', 'refusee', 'annulee', 'expiree', 'erreur', 'interrompue'];
const JSE_INTERRUPTIBLES = ['a_envoyer', 'preparee', 'envoyee', 'erreur'];
const JSE_LIBELLES = ['a_envoyer' => 'À envoyer dans JeSignExpert', 'preparee' => 'Préparée dans JeSignExpert : reste à envoyer',
    'envoyee' => 'En signature', 'signee' => 'Signée', 'refusee' => 'Refusée par le signataire', 'annulee' => 'Annulée',
    'expiree' => 'Expirée (non signée dans les délais)', 'erreur' => 'Envoi impossible', 'interrompue' => 'Signature interrompue'];
// Statuts d'un envoi JeSignExpert (tels que l'extranet les nomme) -> état côté CRM
const JSE_STATUTS = ['draft' => 'preparee', 'inProgress' => 'envoyee', 'finished' => 'signee', 'signed' => 'signee', 'completed' => 'signee',
    'refused' => 'refusee', 'canceled' => 'annulee', 'expired' => 'expiree'];

/** Modifie l'état JeSignExpert d'une lettre sous verrou. $f reçoit l'état courant (ou []) et rend le nouveau. */
function jse_maj(string $id, callable $f): array
{
    return sous_verrou(function () use ($id, $f) {
        $index = lettres_index();
        $trouvee = null;
        foreach ($index as &$e) {
            if ($e['id'] === $id) {
                $e['jse'] = $f(is_array($e['jse'] ?? null) ? $e['jse'] : [], $e);
                $trouvee = $e;
            }
        }
        unset($e);
        if ($trouvee === null) {
            arret(404, 'Lettre introuvable.');
        }
        lettres_ecrire_index($index);
        return $trouvee;
    });
}

/** Comme jse_maj, mais une lettre interrompue le reste : l'événement (venu de l'extension) s'applique à l'état d'avant, gardé. */
function jse_maj_garde(string $id, callable $f): array
{
    return jse_maj($id, function (array $j, array $e) use ($f) {
        if (($j['etat'] ?? '') !== 'interrompue') {
            return $f($j, $e);
        }
        $r = $f(['etat' => $j['avant'] ?? ''] + $j, $e);
        return array_merge($r, ['avant' => $r['etat'] ?? ($j['avant'] ?? ''), 'etat' => 'interrompue']);
    });
}

/** « Lettre de mission – Présentation des comptes – ATELIER DUPAIN » : l'objet de l'envoi dans JeSignExpert. */
function jse_reference(array $e): string
{
    return trim('Lettre de mission – ' . ($e['libelle'] ?? '') . ' – ' . ($e['dossier']['nom'] ?? ''), ' –');
}

/** Signataire proposé d'après la lettre : le représentant renseigné dans la lettre. */
function jse_signataire_defaut(array $e): array
{
    $v = $e['valeurs'] ?? [];
    return ['civilite' => (string)($v['civilite'] ?? ''), 'prenom' => trim((string)($v['prenom'] ?? '')), 'nom' => trim((string)($v['nom'] ?? '')),
        'email' => trim((string)($v['email'] ?? '')), 'telephone' => ''];
}

/** Signataire saisi dans Livrables, vérifié. */
function jse_lire_signataire(array $d): array
{
    $s = ['civilite' => (string)($d['civilite'] ?? ''), 'prenom' => trim((string)($d['prenom'] ?? '')), 'nom' => trim((string)($d['nom'] ?? '')),
        'email' => strtolower(trim((string)($d['email'] ?? ''))), 'telephone' => preg_replace('/[^0-9+]/', '', (string)($d['telephone'] ?? ''))];
    $champs = [];
    if ($s['nom'] === '') {
        $champs['nom'] = 'Le nom du signataire est obligatoire.';
    }
    if (!filter_var($s['email'], FILTER_VALIDATE_EMAIL)) {
        $champs['email'] = 'Indiquez l\'e-mail du signataire : c\'est là que JeSignExpert envoie le lien de signature.';
    }
    if ($s['telephone'] !== '' && !preg_match('/^(\+|00)?[0-9]{9,15}$/', $s['telephone'])) {
        $champs['telephone'] = 'Numéro de téléphone illisible (sert au code SMS, facultatif).';
    }
    if ($champs) {
        throw new ErreurSaisie($champs);
    }
    return $s;
}

/** Ce que l'interface et l'extension voient d'une lettre : état, dates, signataire, fichiers signés. */
function jse_vue(array $e): ?array
{
    $j = $e['jse'] ?? null;
    if (!is_array($j) || empty($j['etat'])) {
        return null;
    }
    return ['etat' => $j['etat'], 'libelle' => JSE_LIBELLES[$j['etat']] ?? $j['etat'], 'signataire' => $j['signataire'] ?? null,
        'reference' => $j['reference'] ?? jse_reference($e), 'demande_le' => $j['demande_le'] ?? null, 'demande_par' => $j['demande_par'] ?? null,
        'transaction' => $j['transaction'] ?? null, 'lien' => !empty($j['transaction']) ? JSE_EXTRANET . '/transaction/' . rawurlencode((string)$j['transaction']) : JSE_EXTRANET,
        'envoyee_le' => $j['envoyee_le'] ?? null, 'statut_jse' => $j['statut_jse'] ?? null, 'verifie_le' => $j['verifie_le'] ?? null,
        'signee_le' => $j['signee_le'] ?? null, 'signe' => (bool)lettre_chemin($e['id'], 'signe.pdf'), 'preuve' => (bool)lettre_chemin($e['id'], 'preuve.pdf'),
        'rangement' => $j['rangement'] ?? null, 'rangement_erreur' => $j['rangement_erreur'] ?? '', 'erreur' => $j['erreur'] ?? '',
        'avant' => $j['avant'] ?? null, 'interrompue_le' => $j['interrompue_le'] ?? null, 'interrompue_par' => $j['interrompue_par'] ?? null,
        // interrompue alors que l'envoi existait déjà chez JeSignExpert : à annuler à la main sur l'extranet (l'extension n'annule rien)
        'a_annuler' => $j['etat'] === 'interrompue' && in_array($j['avant'] ?? '', ['preparee', 'envoyee'], true) && !empty($j['transaction'])];
}

/** Nombre de pages d'un PDF (lecture approximative, sans bibliothèque) : sert à placer la signature sur la dernière page. */
function jse_pages_pdf(string $pdf): int
{
    $n = 0;
    if (preg_match_all('/\/Type\s*\/Pages\b[^>]*?\/Count\s+(\d+)/s', $pdf, $m)) {
        $n = max(array_map('intval', $m[1]));
    }
    if ($n === 0 && preg_match_all('/\/Type\s*\/Page\b(?!s)/', $pdf, $m)) {
        $n = count($m[0]);
    }
    return $n;
}

/**
 * Les documents rendus par JeSignExpert (« Télécharger tous les fichiers ») : un PDF seul, ou un zip avec le document signé
 * et sa preuve. Retourne ['signe' => contenu PDF, 'preuve' => contenu PDF ou null, 'noms' => fichiers vus].
 */
function jse_extraire_signes(string $contenu): array
{
    if (str_starts_with($contenu, '%PDF')) {
        return ['signe' => $contenu, 'preuve' => null, 'noms' => ['document.pdf']];
    }
    if (!str_starts_with($contenu, "PK")) {
        arret(422, 'Le fichier reçu de JeSignExpert n\'est ni un PDF ni une archive zip.');
    }
    $tmp = tempnam(sys_get_temp_dir(), 'jse');
    file_put_contents($tmp, $contenu);
    $zip = new ZipArchive();
    if ($zip->open($tmp) !== true) {
        @unlink($tmp);
        arret(422, 'Archive zip de JeSignExpert illisible.');
    }
    $signe = $preuve = null;
    $noms = [];
    $pdfs = [];
    for ($i = 0; $i < $zip->numFiles; $i++) {
        $nom = (string)$zip->getNameIndex($i);
        $noms[] = $nom;
        if (!preg_match('/\.pdf$/i', $nom)) {
            continue;
        }
        $c = (string)$zip->getFromIndex($i);
        if (!str_starts_with($c, '%PDF')) {
            continue;
        }
        if (preg_match('/preuve|proof|justificatif|attestation|audit|dossier.?de.?preuve/i', basename($nom))) {
            $preuve ??= $c;
        } else {
            $pdfs[] = [$nom, $c];
        }
    }
    $zip->close();
    @unlink($tmp);
    if ($pdfs) {  // plusieurs documents : le plus gros est la lettre (la preuve reste à part)
        usort($pdfs, fn($a, $b) => strlen($b[1]) <=> strlen($a[1]));
        $signe = $pdfs[0][1];
    }
    if ($signe === null) {
        arret(422, 'Aucun PDF signé dans les fichiers reçus de JeSignExpert (' . implode(', ', $noms) . ').');
    }
    return ['signe' => $signe, 'preuve' => $preuve, 'noms' => $noms];
}

/** Range la lettre signée (et la preuve) dans SharePoint › Lettres de mission › client, sans jamais écraser. */
function jse_ranger(Boite $b, array $e): array
{
    $signe = lettre_chemin($e['id'], 'signe.pdf');
    if (!$signe) {
        arret(409, 'Pas de PDF signé pour cette lettre.');
    }
    sp_verifier_compte($b);
    $client = sp_dossier_client($b, (string)(($e['dossier_onedrive'] ?? '') ?: nom_dossier_client($e['valeurs'] ?? [])));
    $pris = array_column(sp_enfants($b, $client) ?? [], 'nom');
    $base = 'LETTRE DE MISSION - ' . sans_accents_majuscules($client['nom']) . ' - ' . sans_accents_majuscules((string)$e['libelle']);
    [, $nom_signe] = sp_deposer($b, $client, $pris, "$base - SIGNEE", '.pdf', (string)file_get_contents($signe));
    $fichiers = [$nom_signe];
    if ($preuve = lettre_chemin($e['id'], 'preuve.pdf')) {
        [, $nom_preuve] = sp_deposer($b, $client, array_merge($pris, [$nom_signe]), "$base - PREUVE DE SIGNATURE", '.pdf', (string)file_get_contents($preuve));
        $fichiers[] = $nom_preuve;
    }
    return ['dossier' => $client['nom'], 'fichiers' => $fichiers];
}
