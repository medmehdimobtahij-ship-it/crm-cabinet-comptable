<?php
/**
 * Mode démo (réglage « demo », variable CRM_DEMO=1) : le CRM tourne hors ligne avec des données FICTIVES.
 *
 *   - data-demo/ est rempli au premier lancement : compte « demo » / « demo », clients, prospects à toutes les étapes,
 *     dossiers SharePoint simulés et quelques lettres de mission générées par le vrai moteur de lettres (src/lettres.php) ;
 *   - Microsoft 365 (connexion, Outlook, SharePoint, conversion PDF) et Pennylane ne sont jamais appelés : les routes
 *     concernées répondent par un message clair, et la fonction http() refuse toute sortie réseau par sécurité ;
 *   - le répertoire des entreprises (recherche par nom ou SIREN) est simulé avec quelques sociétés inventées.
 * Toutes les personnes, sociétés, adresses et numéros ci-dessous sont inventés.
 */
declare(strict_types=1);

const DEMO_IDENTIFIANT = 'demo';
const DEMO_NOM = 'Camille Lefèvre';

/** SIREN fictif mais valide (clé de Luhn) : préfixe 000, jamais attribué par l'INSEE. */
function demo_siren(int $n): string
{
    $base = sprintf('000%05d', $n);
    for ($cle = 0; $cle < 10; $cle++) {
        if (siren_valide($base . $cle)) {
            return $base . $cle;
        }
    }
    return '';
}

/** Sociétés inventées du répertoire simulé (même forme que l'API publique recherche-entreprises). */
function demo_registre(): array
{
    $e = fn(int $n, string $nom, string $nature, string $voie, string $cp, string $ville, string $prenom, string $nomd, string $qualite) => [
        'siren' => demo_siren($n), 'nom_complet' => $nom, 'nature_juridique' => $nature, 'etat_administratif' => 'A',
        'date_creation' => '2019-03-01', 'activite_principale' => '62.02A', 'tranche_effectif_salarie' => '03',
        'siege' => ['numero_voie' => '', 'type_voie' => '', 'libelle_voie' => $voie, 'code_postal' => $cp, 'libelle_commune' => $ville,
            'siret' => demo_siren($n) . '00012', 'activite_principale' => '62.02A'],
        'dirigeants' => [['type_dirigeant' => 'personne physique', 'prenoms' => $prenom, 'nom' => $nomd, 'qualite' => $qualite,
            'date_de_naissance' => '1984-05']],
        'finances' => [], 'complements' => []];
    return [
        $e(101, 'ATELIER DUPAIN', '5710', '12 RUE DES EXEMPLES', '75011', 'PARIS', 'Paul', 'DUPAIN', 'Président'),
        $e(102, 'VERGER DES TROIS POMMES', '5499', '4 CHEMIN DU VERGER', '69003', 'LYON', 'Lucie', 'POMMIER', 'Gérant'),
        $e(103, 'STUDIO PIXEL FICTIF', '5720', '8 AVENUE IMAGINAIRE', '33000', 'BORDEAUX', 'Hugo', 'PIXEL', 'Président'),
        $e(104, 'TRANSPORTS FILANTS', '5499', '27 ROUTE DE LA DEMO', '44000', 'NANTES', 'Nadia', 'ROULIER', 'Gérant'),
        $e(105, 'BOULANGERIE DU MOULIN BLEU', '5498', '1 PLACE DU MOULIN', '67000', 'STRASBOURG', 'Marc', 'FARINE', 'Gérant'),
    ];
}

/** Réponse simulée du répertoire pour une adresse de l'API (paramètre q : nom ou SIREN). */
function demo_registre_reponse(string $url): array
{
    parse_str((string)parse_url($url, PHP_URL_QUERY), $q);
    $cherche = mb_strtoupper(sans_accents(trim((string)($q['q'] ?? ''))));
    $res = array_values(array_filter(demo_registre(), fn($e) => $cherche !== ''
        && ($e['siren'] === $cherche || str_contains(sans_accents($e['nom_complet']), $cherche))));
    return ['results' => $res, 'total_results' => count($res)];
}

/** Supprime le contenu d'un dossier de données de démo (jamais un autre dossier). */
function demo_vider(string $dossier): void
{
    if (!is_dir($dossier) || !str_contains(basename($dossier), 'demo')) {
        return;
    }
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dossier, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::CHILD_FIRST);
    foreach ($it as $f) {
        $f->isDir() ? rmdir($f->getPathname()) : unlink($f->getPathname());
    }
}

/** Remplit data-demo/ au premier lancement (ou à nouveau avec $forcer). Ne fait rien hors du mode démo. */
function demo_initialiser(bool $forcer = false): bool
{
    if (!MODE_DEMO || (!$forcer && is_file(chemin_data('comptes.json')))) {
        return false;
    }
    if ($forcer) {
        demo_vider(DATA);
    }
    sous_verrou(function () {
        $auj = aujourdhui();
        $an = (int)date('Y');
        ecrire_json(chemin_data('comptes.json'), [DEMO_IDENTIFIANT => ['nom' => DEMO_NOM, 'hash' => password_hash('demo', PASSWORD_DEFAULT)]]);
        cle_secrete();
        ecrire_json(chemin_data('parametres.json'), ['Responsables' => DEMO_NOM . "\nThomas Garnier", 'DelaiSansActiviteJours' => '15',
            'RelanceSuivanteJours' => '7']);
        ecrire_json(chemin_data('lettres-cabinet.json'), ['fonction' => 'expert-comptable', 'couverture' => 'la France métropolitaine',
            'mediateur' => 'Médiateur fictif de la consommation (exemple)']);

        // Clients du cabinet (comme s'ils venaient de Pennylane) : tous inventés.
        $c = fn(string $id, string $nom, string $type, string $forme, string $statut, string $contact, string $email, string $tel, string $ville,
            string $cp, string $activite, int $n) => ['id' => $id, 'nom' => $nom, 'type' => $type, 'forme' => $forme, 'statut' => $statut,
            'contact' => $contact, 'email' => $email, 'telephone' => $tel, 'ville' => $ville, 'cp' => $cp, 'adresse' => "$n rue de l'Exemple",
            'activite' => $activite, 'siren' => $type === 'PARTICULIER' ? '' : demo_siren(200 + $n), 'pennylane' => '', 'collaborateur' => DEMO_NOM,
            'source' => 'Pennylane'];
        $clients = [
            $c('PL-9001', 'ATELIER DUPAIN', 'SOCIETE', 'SAS', 'ACTIF', 'Paul Dupain', 'paul.dupain@exemple.test', '06 00 00 00 01', 'Paris', '75011', 'Boulangerie artisanale', 1),
            $c('PL-9002', 'VERGER DES TROIS POMMES', 'SOCIETE', 'SARL', 'ACTIF', 'Lucie Pommier', 'lucie@verger-exemple.test', '06 00 00 00 02', 'Lyon', '69003', 'Production de fruits', 2),
            $c('PL-9003', 'STUDIO PIXEL FICTIF', 'SOCIETE', 'SASU', 'ACTIF', 'Hugo Pixel', 'hugo@studio-pixel.test', '06 00 00 00 03', 'Bordeaux', '33000', 'Conception graphique', 3),
            $c('PL-9004', 'TRANSPORTS FILANTS', 'SOCIETE', 'SARL', 'ONBOARDING', 'Nadia Roulier', 'nadia@transports-filants.test', '06 00 00 00 04', 'Nantes', '44000', 'Transport routier', 4),
            $c('PL-9005', 'DR ÉLODIE EXEMPLE', 'EI', 'Entrepreneur individuel', 'ACTIF', 'Élodie Exemple', 'elodie@cabinet-medical.test', '06 00 00 00 05', 'Lille', '59000', 'Médecin généraliste', 5),
            $c('PL-9006', 'LMNP DURAND', 'LMNP', 'Entrepreneur individuel', 'ACTIF', 'Jean Durand', 'jean.durand@exemple.test', '06 00 00 00 06', 'Rennes', '35000', 'Location meublée', 6),
            $c('PL-9007', 'LES SAVEURS IMAGINAIRES', 'SOCIETE', 'SAS', 'ACTIF', 'Inès Gourmet', 'ines@saveurs-imaginaires.test', '06 00 00 00 07', 'Marseille', '13001', 'Restauration', 7),
            $c('PL-9008', 'ASSOCIATION LES JARDINS DE DEMO', 'ASSOCIATION', 'Association', 'ACTIF', 'Rémi Bêche', 'contact@jardins-demo.test', '', 'Tours', '37000', 'Jardins partagés', 8),
            $c('PL-9009', 'NOVA CONSEIL EXEMPLE', 'SOCIETE', 'SAS', 'ONBOARDING', 'Sarah Nova', 'sarah@nova-exemple.test', '06 00 00 00 09', 'Toulouse', '31000', 'Conseil en organisation', 9),
            $c('PL-9010', 'BOULANGERIE DU MOULIN BLEU', 'SOCIETE', 'EURL', 'ACTIF', 'Marc Farine', 'marc@moulin-bleu.test', '06 00 00 00 10', 'Strasbourg', '67000', 'Boulangerie', 10),
        ];
        ecrire_json(chemin_data('clients.json'), ['maj' => $auj, 'clients' => $clients]);

        // Dossiers SharePoint simulés (liens d'exemple, jamais ouverts en démo)
        $noms = ['ATELIER DUPAIN', 'BOULANGERIE DU MOULIN BLEU', 'DR ELODIE EXEMPLE', 'LES SAVEURS IMAGINAIRES', 'LMNP DURAND', 'STUDIO PIXEL FICTIF',
            'VERGER DES TROIS POMMES'];
        $annees = [];
        foreach ($noms as $i => $n) {
            $annees[$n] = array_map('strval', $i % 3 === 0 ? [$an - 2, $an - 1, $an] : [$an - 1, $an]);
        }
        dossiers_reseau_enregistrer($noms, [($an - 1) . '/ATELIER DUPAIN', "$an/ATELIER DUPAIN", "$an/STUDIO PIXEL FICTIF"],
            ['ATELIER DUPAIN', 'STUDIO PIXEL FICTIF', 'VERGER DES TROIS POMMES'], $annees);

        // Prospects, créés par le vrai registre (mêmes contrôles que l'interface), puis répartis dans le pipeline
        $reg = new Registre();
        $p = function (array $d, string $etape = 'A_QUALIFIER', ?int $relance = null, array $honoraires = []) use ($reg, $auj) {
            $pid = $reg->creer($d)['id'];
            if ($etape !== 'A_QUALIFIER') {
                $reg->deplacer($pid, $etape);
            }
            if ($relance !== null) {
                $reg->planifier_relance($pid, plus_jours($auj, $relance), 'Point d\'avancement');
            }
            if ($honoraires) {
                $reg->enregistrer_honoraires($pid, $honoraires, 'HT', 'saisi dans le CRM');
            }
            return $pid;
        };
        $mois = fn(float $m, string $lib = 'Tenue comptable') => ['libelle' => $lib, 'montant' => $m, 'unite' => 'mois'];
        $an_ = fn(float $m, string $lib) => ['libelle' => $lib, 'montant' => $m, 'unite' => 'an'];
        $contact = fn(string $civ, string $prenom, string $nom, string $email, string $role = 'REPRESENTANT_LEGAL', string $fonction = '') =>
            ['civilite' => $civ, 'prenom' => $prenom, 'nom' => $nom, 'email' => $email, 'telephone' => '06 00 00 01 ' . sprintf('%02d', strlen($nom)),
                'role' => $role, 'fonction' => $fonction];
        $p(['nature' => 'PROFESSIONNEL', 'type_pro' => 'SOCIETE', 'denomination' => 'CAFÉ DES EXEMPLES', 'forme' => 'SAS', 'origine' => 'CREATION',
            'en_creation' => true, 'forme_envisagee' => 'SAS', 'source' => 'SITE_INTERNET', 'responsable' => DEMO_NOM,
            'missions' => ['Présentation des comptes'], 'contacts' => [$contact('M', 'Bruno', 'Arabica', 'bruno@cafe-exemples.test', 'REPRESENTANT_LEGAL', 'Président')]],
            'A_QUALIFIER', 3);
        $p(['nature' => 'PROFESSIONNEL', 'type_pro' => 'SOCIETE', 'denomination' => 'MENUISERIE BOIS FICTIF', 'forme' => 'SARL', 'origine' => 'EXISTANTE',
            'source' => 'RECOMMANDATION', 'responsable' => 'Thomas Garnier', 'missions' => ['Établissement des comptes', 'Assistance aux déclarations fiscales (TVA)'],
            'contacts' => [$contact('M', 'Yves', 'Copeau', 'yves@menuiserie-fictif.test', 'REPRESENTANT_LEGAL', 'Gérant')]], 'A_QUALIFIER', -4);
        $p(['nature' => 'PROFESSIONNEL', 'type_pro' => 'EI', 'regime' => 'BNC', 'denomination' => 'KINÉ EXEMPLE', 'origine' => 'EXISTANTE',
            'source' => 'RESEAU', 'responsable' => DEMO_NOM, 'missions' => ['BNC (déclaration 2035)'],
            'contacts' => [$contact('MME', 'Aline', 'Massage', 'aline@kine-exemple.test', 'REPRESENTANT_LEGAL', 'Kinésithérapeute')]],
            'RDV_DECOUVERTE', 6, [$mois(120, 'Tenue et déclaration 2035')]);
        $p(['nature' => 'PROFESSIONNEL', 'type_pro' => 'SOCIETE', 'denomination' => 'GREEN LOGISTIQUE DEMO', 'forme' => 'SAS', 'origine' => 'REPRISE',
            'cabinet_precedent' => 'CABINET FICTIF & ASSOCIÉS', 'source' => 'CONFRERE', 'responsable' => 'Thomas Garnier',
            'missions' => ['Présentation des comptes'], 'contacts' => [$contact('MME', 'Zoé', 'Vert', 'zoe@green-logistique.test', 'REPRESENTANT_LEGAL', 'Présidente')]],
            'PROPOSITION_ENVOYEE', -2, [$mois(390), $an_(1200, 'Bilan et liasse fiscale')]);
        $p(['nature' => 'PARTICULIER', 'denomination' => 'Foyer Lemoine', 'source' => 'RECOMMANDATION', 'responsable' => DEMO_NOM, 'nb_personnes' => '3',
            'missions' => ['Déclaration de revenus (IR)', 'Revenus fonciers (2044)'],
            'contacts' => [$contact('MME', 'Anne', 'Lemoine', 'anne.lemoine@exemple.test', 'DECLARANT')]], 'PROPOSITION_ENVOYEE', 10,
            [$an_(240, 'Déclaration de revenus')]);
        $p(['nature' => 'PROFESSIONNEL', 'type_pro' => 'SOCIETE', 'denomination' => 'HORIZON SOFTWARE FICTIF', 'forme' => 'SASU', 'origine' => 'CREATION',
            'en_creation' => true, 'forme_envisagee' => 'SASU', 'source' => 'EVENEMENT', 'responsable' => DEMO_NOM,
            'missions' => ['Présentation des comptes', 'Assistance aux déclarations fiscales (TVA)'],
            'contacts' => [$contact('M', 'Karim', 'Code', 'karim@horizon-fictif.test', 'REPRESENTANT_LEGAL', 'Président')]], 'LETTRE_ENVOYEE', 2,
            [$mois(290), $an_(950, 'Bilan et liasse fiscale')]);
        $perdu = $p(['nature' => 'PROFESSIONNEL', 'type_pro' => 'SOCIETE', 'denomination' => 'IMMO PATRIMOINE DEMO', 'forme' => 'SCI', 'origine' => 'EXISTANTE',
            'source' => 'SITE_INTERNET', 'responsable' => 'Thomas Garnier', 'missions' => ['Établissement des comptes'],
            'contacts' => [$contact('M', 'Louis', 'Brique', 'louis@immo-demo.test')]], 'RDV_DECOUVERTE');
        $reg->marquer_perdu($perdu, 'PRIX', 'Budget inférieur au forfait proposé');
        $signe = $p(['nature' => 'PROFESSIONNEL', 'type_pro' => 'SOCIETE', 'denomination' => 'NOVA CONSEIL EXEMPLE', 'forme' => 'SAS', 'origine' => 'EXISTANTE',
            'source' => 'RECOMMANDATION', 'responsable' => DEMO_NOM, 'missions' => ['Présentation des comptes'],
            'contacts' => [$contact('MME', 'Sarah', 'Nova', 'sarah@nova-exemple.test', 'REPRESENTANT_LEGAL', 'Présidente')]], 'LETTRE_ENVOYEE', null, [$mois(350)]);
        $reg->lettre_signee($signe, plus_jours($auj, -5));

        // Dates étalées pour un pipeline réaliste (création il y a quelques jours ou semaines)
        $reg->recharger();
        foreach ($reg->prospects as $i => &$x) {
            $recul = 4 + 6 * $i;
            $x['cree_le'] = plus_jours($auj, -$recul);
            foreach ($x['historique'] as $k => &$h) {
                $h['le'] = plus_jours($auj, -$recul + min($k * 2, $recul - 1)) . substr($h['le'], 10);
            }
            unset($h);
            $x['derniere_activite'] = substr(end($x['historique'])['le'], 0, 10);
        }
        unset($x);
        $reg->enregistrer();

        // Quelques lettres de mission, générées par le vrai moteur à partir des modèles fictifs
        $base = ['interlocuteur' => DEMO_NOM, 'fonction' => 'expert-comptable', 'couverture' => 'la France métropolitaine',
            'mediateur' => 'Médiateur fictif de la consommation (exemple)', 'date_lettre' => $auj];
        lettres_generer($base + ['modele' => 'PRESENTATION', 'type' => 'SOCIETE', 'source' => 'client', 'ref' => 'PL-9001', 'denomination' => 'Atelier Dupain',
            'forme' => 'SAS', 'civilite' => 'M', 'prenom' => 'Paul', 'nom' => 'Dupain', 'adresse' => '12 rue des Exemples', 'cp' => '75011', 'ville' => 'Paris',
            'activite' => 'boulangerie artisanale', 'salaries' => '3', 'exercice_ouvert' => "$an-01-01", 'forfait_mensuel' => '320',
            'forfait_comptes' => '1400', 'forfait_depot' => '90', 'minimum' => '2500', 'qualite' => 'Président'], DEMO_NOM);
        $l_ir = lettres_generer($base + ['modele' => 'IR', 'type' => 'PARTICULIER', 'civilite' => 'MME', 'prenom' => 'Anne', 'nom' => 'Lemoine',
            'adresse' => '5 allée des Tilleuls', 'cp' => '35000', 'ville' => 'Rennes', 'annee' => (string)($an - 1), 'composition' => 'un couple et un enfant',
            'revenus' => ['salaires', 'revenus fonciers'], 'forfait_ir' => '240'], DEMO_NOM);
        $l_bnc = lettres_generer($base + ['modele' => 'BNC', 'type' => 'EI', 'civilite' => 'MME', 'prenom' => 'Aline', 'nom' => 'Massage',
            'adresse' => '3 place de la Santé', 'cp' => '59000', 'ville' => 'Lille', 'profession' => 'masseur-kinésithérapeute', 'annee' => (string)$an,
            'forfait_mensuel' => '120', 'forfait_liasse' => '600'], DEMO_NOM);
        demo_completer($signe, $l_ir['id'], $l_bnc['id']);
    });
    return true;
}

/** PDF fictif d'une page (lettre « convertie », lettre « signée », pièce reçue) : en démo, Microsoft 365 ne convertit rien. */
function demo_pdf(string $titre, array $lignes): string
{
    $pdf = new PdfSimple();
    $pdf->page();
    $pdf->rectangle(0, 0, PdfSimple::LARGEUR, 70, [47, 111, 235]);
    $pdf->texte(50, 42, CABINET_NOM, 16, true, 'g', [255, 255, 255]);
    $pdf->texte(50, 110, $titre, 13, true);
    $y = 140;
    foreach ($lignes as $l) {
        $pdf->texte(50, $y, $l, 10);
        $y += 18;
    }
    $pdf->trait(50, 760, PdfSimple::LARGEUR - 50, 760);
    $pdf->texte(50, 780, 'Document de démonstration : données fictives, sans valeur juridique.', 8, false, 'g', [120, 120, 120]);
    return $pdf->sortie($titre);
}

/**
 * Suite de la démo : un an d'historique pour le tableau de bord (clients signés presque chaque mois, quelques dossiers perdus),
 * des questionnaires d'onboarding à différents stades (envoyé avec lien à copier, reçu avec ses pièces, encore à envoyer), la
 * signature électronique des lettres (à envoyer, en signature, signée) et les archives. Tout est fictif ; rien n'appelle un service.
 */
function demo_completer(string $signe, string $l_ir, string $l_bnc): void
{
    $auj = aujourdhui();
    $reg = new Registre();
    $mois = fn(float $m, string $lib = 'Tenue comptable') => ['libelle' => $lib, 'montant' => $m, 'unite' => 'mois'];
    $annuel = fn(float $m, string $lib) => ['libelle' => $lib, 'montant' => $m, 'unite' => 'an'];
    $dater = function (string $pid, string $cree, string $fin) use ($reg) {  // historique étalé entre la création et la signature (ou la perte)
        $reg->recharger();
        $p = &$reg->trouver($pid);
        $p['cree_le'] = $cree;
        $n = max(1, count($p['historique']) - 1);
        $duree = max(1, jours_entre($cree, $fin));
        foreach ($p['historique'] as $k => &$h) {
            $h['le'] = plus_jours($cree, (int)floor($duree * $k / $n)) . substr($h['le'], 10);
        }
        unset($h);
        $p['derniere_activite'] = substr(end($p['historique'])['le'], 0, 10);
        unset($p);
        $reg->enregistrer();
    };
    // Un an d'activité : [nom, forme, source, mensuel, annuel, signée il y a n jours, prénom, nom du dirigeant, onboarding terminé]
    $histo = [
        ['PRIMEUR DES QUAIS', 'SARL', 'RECOMMANDATION', 180, 900, 340, 'Hélène', 'Radis', true],
        ['CABINET DENTAIRE DU PARC', 'SELARL', 'RESEAU', 260, 1300, 300, 'Omar', 'Molaire', true],
        ['ALPAGA DESIGN', 'SASU', 'SITE_INTERNET', 150, 800, 265, 'Chloé', 'Laine', true],
        ['GARAGE DES TROIS ROUTES', 'SARL', 'CONFRERE', 320, 1500, 230, 'Victor', 'Piston', true],
        ['ÉPICERIE FINE LUMIÈRE', 'SAS', 'SITE_INTERNET', 210, 1000, 190, 'Léna', 'Safran', true],
        ['ATELIER CÉRAMIQUE EXEMPLE', 'EURL', 'EVENEMENT', 130, 700, 150, 'Jules', 'Argile', true],
        ['DATA PILOTE FICTIF', 'SAS', 'RECOMMANDATION', 390, 1600, 115, 'Inès', 'Octet', true],
        ['PHARMACIE IMAGINAIRE', 'SELAS', 'RESEAU', 450, 2000, 80, 'Paul', 'Gélule', true],
        ['FERME DU VAL DEMO', 'SCEA', 'RECOMMANDATION', 170, 900, 48, 'Rose', 'Champ', false],
        ['STUDIO YOGA EXEMPLE', 'SASU', 'SITE_INTERNET', 140, 750, 20, 'Maya', 'Lotus', false],
        ['ÉLAN TRAVAUX FICTIFS', 'SARL', 'CONFRERE', 280, 1200, 9, 'Hugo', 'Truelle', false],
    ];
    $pids = [];
    foreach ($histo as $k => [$nom, $forme, $source, $m, $a, $il_y_a, $prenom, $nomd, $termine]) {
        $domaine = trim((string)preg_replace('/[^a-z]+/', '-', strtolower(sans_accents($nom))), '-');
        $pid = $reg->creer(['nature' => 'PROFESSIONNEL', 'type_pro' => 'SOCIETE', 'denomination' => $nom, 'forme' => $forme, 'origine' => 'EXISTANTE',
            'source' => $source, 'responsable' => $k % 3 === 1 ? 'Thomas Garnier' : DEMO_NOM, 'missions' => ['Présentation des comptes'],
            'contacts' => [['civilite' => $k % 2 ? 'M' : 'MME', 'prenom' => $prenom, 'nom' => $nomd, 'role' => 'REPRESENTANT_LEGAL', 'fonction' => 'Gérant',
                'email' => strtolower(sans_accents($prenom)) . "@$domaine.test", 'telephone' => '06 00 00 02 ' . sprintf('%02d', $k)]]])['id'];
        $reg->deplacer($pid, 'LETTRE_ENVOYEE');
        $reg->enregistrer_honoraires($pid, [$mois($m), $annuel($a, 'Bilan et liasse fiscale')], 'HT', 'saisi dans le CRM');
        $le = plus_jours($auj, -$il_y_a);
        $reg->lettre_signee($pid, $le);
        if ($termine) {
            $reg->terminer_onboarding($pid);
        }
        $dater($pid, plus_jours($le, -(18 + 7 * ($k % 4))), $le);
        $pids[$nom] = $pid;
    }
    foreach ([['BRASSERIE DU CANAL DEMO', 'PRIX', 'Budget plus serré que prévu', 210], ['CONSEIL ORBITE FICTIF', 'CONCURRENT', 'Autre cabinet retenu', 120],
        ['MAISON DES FLEURS EXEMPLE', 'SANS_REPONSE', '', 45]] as [$nom, $motif, $precision, $il_y_a]) {
        if (!isset(LIBELLES_MOTIF_PERTE[$motif])) {
            $motif = array_key_first(LIBELLES_MOTIF_PERTE);
        }
        $pid = $reg->creer(['nature' => 'PROFESSIONNEL', 'type_pro' => 'SOCIETE', 'denomination' => $nom, 'forme' => 'SAS', 'origine' => 'EXISTANTE',
            'source' => 'SITE_INTERNET', 'responsable' => DEMO_NOM, 'missions' => ['Présentation des comptes'],
            'contacts' => [['civilite' => 'M', 'prenom' => 'Alex', 'nom' => 'Exemple', 'role' => 'REPRESENTANT_LEGAL', 'email' => 'alex@exemple.test']]])['id'];
        $reg->deplacer($pid, 'RDV_DECOUVERTE');
        $reg->enregistrer_honoraires($pid, [$mois(200)], 'HT', 'saisi dans le CRM');
        $reg->marquer_perdu($pid, $motif, $precision);
        $le = plus_jours($auj, -$il_y_a);
        $reg->recharger();
        $p = &$reg->trouver($pid);
        $p['perte']['le'] = $le;
        unset($p);
        $reg->enregistrer();
        $dater($pid, plus_jours($le, -25), $le);
    }

    // Onboarding : questionnaire envoyé (lien à copier), questionnaire reçu avec ses pièces ; les autres sont encore à envoyer
    $envoyer = function (string $pid, int $il_y_a) use ($reg): array {
        $reg->recharger();
        $p = $reg->trouver($pid);
        $d = onb_dossier_initialiser($p);
        $d['template'] = onb_template_courant($p, null);
        $d = onb_catalogue_figer_envoi($p, $d);
        onb_jeton_emettre($pid, $d);
        $d['envoye_le'] = plus_jours(aujourdhui(), -$il_y_a) . 'T09:30';
        $d['envoye_par'] = DEMO_IDENTIFIANT;
        $d['mails_en_attente'] = false;
        onb_dossier_ecrire($pid, $d);
        $reg->journal($pid, 'Questionnaire d’onboarding envoyé à ' . $d['email'] . ' (démo : mail simulé).');
        return [$p, $d];
    };
    $envoyer($signe, 3);
    [$p, $d] = $envoyer($pids['STUDIO YOGA EXEMPLE'], 12);
    $champs = onb_champs(onb_questionnaire_pour(onb_questionnaire_dossier($d, onb_questionnaire()), (string)$d['type']));
    $valeurs = ['email' => 'maya@studio-yoga-exemple.test', 'telephone' => '06 00 00 03 01', 'date' => '1988-06-21'];
    $n = 0;
    foreach ($champs as $id => $ch) {
        $type = (string)($ch['type'] ?? 'texte');
        if ($type === 'fichier') {
            if ($n < 3) {
                $contenu = demo_pdf((string)($ch['libelle'] ?? 'Pièce'), ['Pièce justificative fictive, déposée par le client de démonstration.']);
                $e = ['id' => uuid_hex(), 'champ' => $id, 'nom' => 'piece-' . ($n + 1) . '-exemple.pdf', 'ext' => 'pdf', 'taille' => strlen($contenu),
                    'le' => plus_jours(aujourdhui(), -9) . 'T18:12'];
                ecrire_fichier(onb_fichier_chemin($p['id'], $e), $contenu);
                $d['fichiers'][] = $e;
                $n++;
            }
        } elseif ($type === 'choix') {
            $o = $ch['options'][0] ?? '';
            $d['reponses'][$id] = is_array($o) ? (string)($o['valeur'] ?? $o['libelle'] ?? '') : (string)$o;
        } elseif (!in_array($type, ['nir', 'ouinon'], true)) {
            $d['reponses'][$id] = $valeurs[$type] ?? ($id === 'prenom' ? 'Maya' : ($id === 'nom' ? 'Lotus' : 'Réponse d’exemple'));
        }
    }
    $d['etape'] = 3;
    $d['brouillon_le'] = plus_jours(aujourdhui(), -10) . 'T20:05';
    $d['recu_le'] = plus_jours(aujourdhui(), -9) . 'T18:20';
    $d['accuse_le'] = $d['notifie_le'] = $d['recu_le'];
    onb_dossier_ecrire($p['id'], $d);
    $reg->journal($p['id'], 'Questionnaire d’onboarding reçu (démo).');

    // Lettres de mission : PDF fictif, signature électronique à différents stades, une lettre archivée
    $lettre = function (array $v, string $pid) use ($reg): string {
        $reg->recharger();
        $p = $reg->trouver($pid);
        $c = $p['contacts'][0] ?? [];
        return lettres_generer($v + ['source' => 'prospect', 'ref' => $pid, 'type' => 'SOCIETE', 'denomination' => $p['denomination'],
            'forme' => $p['forme'] ?? '', 'civilite' => $c['civilite'] ?? '', 'prenom' => $c['prenom'] ?? '', 'nom' => $c['nom'] ?? '',
            'email' => $c['email'] ?? '', 'qualite' => $c['fonction'] ?? '', 'interlocuteur' => DEMO_NOM, 'fonction' => 'expert-comptable',
            'date_lettre' => aujourdhui(), 'activite' => 'conseil', 'salaries' => '0', 'exercice_ouvert' => date('Y') . '-01-01',
            'adresse' => '1 rue de l’Exemple', 'cp' => '75000', 'ville' => 'Paris',
            'forfait_mensuel' => '350', 'forfait_comptes' => '1200', 'forfait_depot' => '90', 'minimum_actif' => false], DEMO_NOM)['id'];
    };
    $reg->recharger();
    $horizon = array_values(array_filter($reg->prospects, fn($x) => $x['denomination'] === 'HORIZON SOFTWARE FICTIF'))[0]['id'];
    $l_nova = $lettre(['modele' => 'PRESENTATION'], $signe);
    $l_horizon = $lettre(['modele' => 'TVA', 'regime_tva' => 'CA3', 'periodicite' => 'mensuelle', 'forfait_tva' => '60', 'date_debut' => aujourdhui()], $horizon);
    foreach ([[$l_nova, 'Lettre de mission – NOVA CONSEIL EXEMPLE'], [$l_horizon, 'Lettre de mission – HORIZON SOFTWARE FICTIF'],
        [$l_bnc, 'Lettre de mission – KINÉ EXEMPLE']] as [$id, $titre]) {
        ecrire_fichier(lettres_dossier() . "/$id.pdf", demo_pdf($titre, ['Version PDF de démonstration.',
            'En production, la lettre Word est rangée dans SharePoint puis convertie en PDF par Microsoft 365.']));
    }
    ecrire_fichier(lettres_dossier() . "/$l_nova.signe.pdf", demo_pdf('Lettre de mission signée (démo)', ['Signée électroniquement par Sarah Nova (personne fictive).']));
    $signataire = fn(string $prenom, string $nom, string $email) => ['prenom' => $prenom, 'nom' => $nom, 'email' => $email, 'telephone' => '06 00 00 04 00'];
    $demande = plus_jours(aujourdhui(), -8) . 'T10:00';
    $index = lettres_index();
    foreach ($index as &$e) {
        if ($e['id'] === $l_nova) {
            $e['jse'] = ['etat' => 'signee', 'signataire' => $signataire('Sarah', 'Nova', 'sarah@nova-exemple.test'), 'reference' => jse_reference($e),
                'demande_le' => $demande, 'demande_par' => DEMO_NOM, 'transaction' => 'DEMO-1001', 'envoyee_le' => plus_jours(aujourdhui(), -7) . 'T11:00',
                'signee_le' => plus_jours(aujourdhui(), -5) . 'T16:42',
                'rangement' => ['dossier' => 'NOVA CONSEIL EXEMPLE', 'fichiers' => ['LETTRE DE MISSION - NOVA CONSEIL EXEMPLE - SIGNEE.pdf']]];
        } elseif ($e['id'] === $l_horizon) {
            $e['jse'] = ['etat' => 'envoyee', 'signataire' => $signataire('Karim', 'Code', 'karim@horizon-fictif.test'), 'reference' => jse_reference($e),
                'demande_le' => $demande, 'demande_par' => DEMO_NOM, 'transaction' => 'DEMO-1002', 'envoyee_le' => plus_jours(aujourdhui(), -2) . 'T09:15',
                'statut_jse' => 'inProgress', 'verifie_le' => aujourdhui() . 'T08:00'];
        } elseif ($e['id'] === $l_bnc) {
            $e['jse'] = ['etat' => 'a_envoyer', 'signataire' => $signataire('Aline', 'Massage', 'aline@kine-exemple.test'), 'reference' => jse_reference($e),
                'demande_le' => aujourdhui() . 'T08:30', 'demande_par' => DEMO_NOM];
        } elseif ($e['id'] === $l_ir) {
            $e['archivee'] = ['le' => plus_jours(aujourdhui(), -1) . 'T17:00', 'par' => DEMO_NOM];
        }
    }
    unset($e);
    lettres_ecrire_index($index);

    // Archives : un ancien client (toutes ses informations sont gardées, « Restaurer » le remet dans la liste)
    clients_archives_ecrire(['PL-9008' => ['le' => plus_jours(aujourdhui(), -30) . 'T10:00', 'par' => DEMO_NOM]]);
}
