<?php
/**
 * Lettres de mission : les modèles du cabinet (modeles/lettres-de-mission) remplis à partir du formulaire du CRM.
 * Sans bibliothèque : un .docx est un zip, le texte est dans word/document.xml. Les modèles publiés ici sont fictifs
 * (outils/generer_modeles.py) ; un cabinet y dépose les siens en gardant les mêmes phrases repères.
 *
 * Dans les modèles, chaque donnée du client est une zone surlignée en jaune entre crochets. Chaque paragraphe qui en
 * contient est reconnu par une phrase qui lui est propre (lettres_regles) ; ses zones sont remplacées dans l'ordre et le
 * surlignage retiré. Valeur null : la zone reste en jaune. Ligne facultative non retenue : le paragraphe est supprimé.
 * La phrase d'assurance s'arrête au décret (le nom de l'assureur n'est pas repris) et le médiateur est retiré ; un tableau
 * Excel incorporé sous l'annexe 2 est enlevé (le CRM met le sien), et la signature (cabinet + client) est refaite en
 * tableau Word sur une dernière page dédiée (page_signature) : la zone de signature électronique tombe toujours au même endroit.
 * Le PDF et le rangement dans SharePoint (Lettres de mission › client) passent par Microsoft : voir sharepoint.php.
 */
declare(strict_types=1);

const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const XML_NS = 'http://www.w3.org/XML/1998/namespace';

// code => [libellé, public, types de dossier, fichier sans partenaire, fichier avec partenaire (services à la personne)]
const MODELES_LETTRE = [
    'PRESENTATION' => ['Présentation des comptes', 'PRO', ['SOCIETE'], 'PRO - 1 - Présentation des comptes.docx', null],
    'ETABLISSEMENT' => ['Établissement des comptes', 'PRO', ['SOCIETE'], 'PRO - 2 - Établissement des comptes.docx', null],
    'TVA' => ['Assistance aux déclarations fiscales (TVA)', 'PRO', ['SOCIETE', 'EI'], 'PRO - 3 - Assistance aux déclarations de TVA.docx', null],
    'BNC' => ['BNC (déclaration 2035)', 'PRO', ['EI'], 'PRO - 4 - BNC (déclaration 2035).docx', null],
    'BIC' => ['BIC (déclaration 2031)', 'PRO', ['EI'], 'PRO - 5 - BIC au réel (entreprise individuelle).docx', null],
    'LMNP' => ['LMNP (location meublée)', 'PRO', ['EI'], 'PRO - 6 - LMNP (location meublée).docx', null],
    'IR' => ['Déclaration de revenus (IR)', 'PERSO', ['PARTICULIER'], 'PERSO - IR (impôt sur le revenu) - sans partenaire.docx',
        'PERSO - IR (impôt sur le revenu) - avec partenaire.docx'],
    'FONCIER' => ['Revenus fonciers (2044)', 'PERSO', ['PARTICULIER'], 'PERSO - Revenus fonciers (2044) - sans partenaire.docx',
        'PERSO - Revenus fonciers (2044) - avec partenaire.docx'],
    'IFI' => ['IFI (impôt sur la fortune immobilière)', 'PERSO', ['PARTICULIER'], 'PERSO - IFI (impôt sur la fortune immobilière) - sans partenaire.docx',
        'PERSO - IFI (impôt sur la fortune immobilière) - avec partenaire.docx'],
];
const AVEC_ANNEXE2 = ['PRESENTATION', 'ETABLISSEMENT', 'TVA', 'BNC', 'BIC'];
const MISSION_VERS_MODELE = [
    'Présentation des comptes' => 'PRESENTATION', 'Établissement des comptes' => 'ETABLISSEMENT',
    'Présentation des comptes (avec assurance)' => 'PRESENTATION', 'Établissement des comptes (sans assurance)' => 'ETABLISSEMENT',
    'Assistance aux déclarations fiscales (TVA)' => 'TVA', 'BNC (déclaration 2035)' => 'BNC', 'BIC au réel' => 'BIC', 'BIC (déclaration 2031)' => 'BIC',
    'LMNP (location meublée)' => 'LMNP', 'Déclaration de revenus (IR)' => 'IR', 'Revenus fonciers (2044)' => 'FONCIER', 'IFI' => 'IFI',
    'LMNP' => 'LMNP', 'BNC' => 'BNC', 'BNC (2035)' => 'BNC', 'Déclaration de revenus' => 'IR', 'Revenus fonciers' => 'FONCIER',
    'Comptabilité / Fiscalité' => 'PRESENTATION',
];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const ZONE = '/\[[^\[\]]{1,120}\]/u';
const HONORAIRES = ['Forfait mensuel de', 'Forfait d’établissement des comptes annuels de', 'Etablissement des comptes annuels de',
    'Dépôt des comptes annuels', 'par déclaration de TVA', 'Création du statut LMNP', 'Forfait d’établissement de la liasse fiscale',
    'liasse fiscale [AAAA] et suivants', 'pour la déclaration de revenus', 'par bien immobilier déclaré', 'Déclaration IFI',
    '[Option] Déclaration rectificative IFI'];
const UNITES = ['mois' => 'par mois', 'trimestre' => 'par trimestre', 'an' => 'par an', 'forfait' => 'forfait',
    'declaration' => 'par déclaration', 'bien' => 'par bien', 'bulletin' => 'par bulletin'];
const FORFAIT_UNITE = ['mois' => 'mensuel', 'trimestre' => 'trimestriel', 'an' => 'annuel'];
const LETTRE_ARCHIVEE = 'Lettre archivée : désarchivez-la d’abord.';

function lettres_dossier(): string
{
    return chemin_data('lettres');
}

function date_longue(?string $iso): string
{
    $d = lire_date($iso) ?? aujourdhui();
    [$a, $m, $j] = array_map('intval', explode('-', $d));
    return ($j > 1 ? (string)$j : '1er') . ' ' . MOIS[$m - 1] . " $a";
}

function date_courte(?string $iso): string
{
    $d = lire_date($iso);
    return $d ? jjmmaaaa($d) : '';
}

function nombre_saisi($v): ?float
{
    $t = str_replace([' ', "\u{202f}", "\u{a0}", ','], ['', '', '', '.'], trim((string)($v ?? '')));
    return ($t !== '' && is_numeric($t)) ? (float)$t : null;
}

/** « 1200 » -> « 1 200 » ; « 99,5 » -> « 99,50 » ; vide -> null (la zone reste à compléter). */
function montant($v): ?string
{
    $x = nombre_saisi($v);
    if ($x === null) {
        return null;
    }
    return abs($x - round($x)) < 0.005 ? number_format(round($x), 0, ',', "\u{202f}") : number_format($x, 2, ',', "\u{202f}");
}

function texte_ou_null($v): ?string
{
    $t = trim((string)($v ?? ''));
    return $t === '' ? null : $t;
}

/** [[phrase qui reconnaît le paragraphe, valeurs des zones dans l'ordre | null = supprimer le paragraphe]]. */
function lettres_regles(array $v, string $modele): array
{
    $societe = ($v['type'] ?? '') === 'SOCIETE';
    $civ_long = ['M' => 'Monsieur', 'MME' => 'Madame'][$v['civilite'] ?? ''] ?? null;
    $chere = ['M' => 'Cher Monsieur', 'MME' => 'Chère Madame'][$v['civilite'] ?? ''] ?? null;
    $prenom = trim((string)($v['prenom'] ?? ''));
    if ($prenom !== '' && mb_strtolower($prenom) === $prenom) {  // « abdelouahed » -> « Abdelouahed »
        $prenom = implode('-', array_map('majuscule_initiale', explode('-', $prenom)));
    }
    $qui = texte_ou_null(implode(' ', array_filter([$prenom, mb_strtoupper(trim((string)($v['nom'] ?? '')))])));
    $denomination = texte_ou_null(mb_strtoupper(trim((string)($v['denomination'] ?? ''))));
    $interlocuteur = texte_ou_null(implode(', ', array_filter([trim((string)($v['interlocuteur'] ?? '')), trim((string)($v['fonction'] ?? ''))])));
    $salaries = trim((string)($v['salaries'] ?? ''));
    $salaries = ctype_digit($salaries) ? ((int)$salaries === 0 ? 'Elle n’emploie aucun salarié'
        : 'Elle emploie ' . (int)$salaries . ' salarié' . ((int)$salaries > 1 ? 's' : '')) : null;
    $regime_tva = ['CA3' => 'réel normal (CA3)', 'CA12' => 'réel simplifié (CA12)'][$v['regime_tva'] ?? ''] ?? null;
    $periodicite = ($v['regime_tva'] ?? '') === 'CA3' ? ($v['periodicite'] ?? null) : (($v['regime_tva'] ?? '') === 'CA12' ? 'annuelle' : null);
    $declarations = ['mensuelle' => 'CA3 mensuelles', 'trimestrielle' => 'CA3 trimestrielles', 'annuelle' => 'CA12 annuelle'][$periodicite ?? ''] ?? null;
    $annee = texte_ou_null($v['annee'] ?? '');
    $ouvert = date_courte($v['exercice_ouvert'] ?? null);
    // Ligne d'honoraires sans montant saisi : la ligne entière disparaît de la lettre (pas de « [montant] » laissé en jaune)
    $si_montant = fn(?string $m, array $zones): ?array => $m === null ? null : $zones;
    $m = fn(string $cle): ?string => montant($v[$cle] ?? null);
    $r = [
        ['[FORME] [DÉNOMINATION]', [mb_strtoupper(trim((string)($v['forme'] ?? ''))), $denomination]],
        ['EI [PRÉNOM NOM]', [$societe ? $denomination : ($qui !== null ? mb_strtoupper($qui) : null)]],
        ['A l’attention de', [$civ_long, $qui]],
        ['[Adresse],', [texte_ou_null($v['adresse'] ?? '')]],
        ['[Code postal] [Ville]', [texte_ou_null($v['cp'] ?? ''), texte_ou_null(mb_strtoupper(trim((string)($v['ville'] ?? ''))))]],
        ['Fait à [Ville du cabinet], le', [CABINET_VILLE, date_longue($v['date_lettre'] ?? null)]],
        ['[Chère Madame / Cher Monsieur]', [$chere, $qui]],
        ['Votre société exerce une activité de', [texte_ou_null($v['activite'] ?? '')]],
        ['[Elle n’emploie aucun salarié', [$salaries]],
        ['Votre interlocuteur principal sera', [$interlocuteur]],
        ['Forfait mensuel de', $si_montant($m('forfait_mensuel'), [$m('forfait_mensuel')])],
        ['Forfait d’établissement des comptes annuels de', $si_montant($m('forfait_comptes'), [$m('forfait_comptes')])],
        ['Etablissement des comptes annuels de', $si_montant($m('forfait_etablissement'), [$m('forfait_etablissement')])],
        ['Dépôt des comptes annuels', $si_montant($m('forfait_depot'), [$m('forfait_depot')])],
        ['la moitié des honoraires dus sur une année fiscale complète', minimum_actif($v) ? [montant($v['minimum'] ?? null)] : null],
        ['sur une période de [nombre] mois', !empty($v['premier_exercice'])
            ? [texte_ou_null($v['premier_mois'] ?? ''), montant($v['premier_montant'] ?? null)] : null],
        ["Elle portera sur les comptes de l'exercice comptable", [($v['exercice'] ?? '') === 'CREATION'
            ? 'ouvert depuis la création de la société' : ($ouvert !== '' ? "ouvert le $ouvert" : null)]],
        ['Vous exercez une activité de [activité], sous la forme', [texte_ou_null($v['activite'] ?? ''),
            $societe ? 'd’une société' : 'd’une entreprise individuelle']],
        ['Vous relevez du régime de TVA', [$regime_tva]],
        ['télétransmission de vos déclarations de TVA', [$declarations]],
        ['par déclaration de TVA', $si_montant($m('forfait_tva'), [$m('forfait_tva'), $periodicite])],
        ['déclarations déposées à compter du', [texte_ou_null(date_courte($v['date_debut'] ?? null))]],
        ['Vous exercez une activité libérale de', [texte_ou_null($v['profession'] ?? '')]],
        ['en entreprise individuelle, relevant des bénéfices industriels', [texte_ou_null($v['activite'] ?? ''),
            ['SIMPLIFIE' => 'réel simplifié', 'NORMAL' => 'réel normal'][$v['regime_bic'] ?? ''] ?? null]],
        ['Création du statut LMNP', !empty($v['creation_lmnp']) ? $si_montant($m('forfait_creation_lmnp'), [$m('forfait_creation_lmnp')]) : null],
        ['liasse fiscale [AAAA] et suivants', $si_montant($m('forfait_suivants'), [($annee !== null && ctype_digit($annee)) ? (string)((int)$annee + 1) : null,
            $m('forfait_suivants')])],
        ['Forfait d’établissement de la liasse fiscale', $si_montant($m('forfait_liasse'), [$annee, $m('forfait_liasse')])],
        ['Votre foyer fiscal se compose de', [texte_ou_null($v['composition'] ?? ''), texte_ou_null(implode(', ', $v['revenus'] ?? []))]],
        ['pour l’année fiscale', [$annee]],
        ['pour la déclaration de revenus', $si_montant($m('forfait_ir'), [$m('forfait_ir')])],
        ['par bien immobilier déclaré', $si_montant($m('forfait_bien'), [$m('forfait_bien')])],
        ['[Note interne : taux et plafonds à confirmer avec le partenaire.]', ['']],  // note interne du modèle : jamais dans la lettre
        ['Attestation de passage à domicile', [texte_ou_null($v['adresse_passage'] ?? ''), texte_ou_null(date_courte($v['date_passage'] ?? null))]],
        ['médiateur de la consommation', null],  // plus de médiateur dans la lettre (la phrase d'assurance est coupée à part)
        // Bloc de signature du client (zone de texte Word : la version Python ne le voyait pas, il restait en jaune)
        ['[Gérant / Président]', [qualite_signataire($v)]],
        ['[Prénom NOM]', [$qui]],
    ];
    $ifi = [];
    foreach ($v['ifi'] ?? [] as $l) {
        if (!empty($l['retenue'])) {
            $ifi[(string)($l['annee'] ?? '')] = $l;
        }
    }
    foreach (['2023', '2024', '2025'] as $a) {
        $r[] = ["Déclaration IFI $a (déclaration rectificative)", isset($ifi["R$a"]) ? [montant($ifi["R$a"]['montant'] ?? null)] : null];
    }
    $c = $ifi['COURANTE'] ?? null;
    $r[] = ['Déclaration IFI [AAAA] :', $c ? [texte_ou_null($c['an'] ?? ''), montant($c['montant'] ?? null)] : null];
    $o = $ifi['OPTION'] ?? null;
    $r[] = ['[Option] Déclaration rectificative IFI', $o ? ['', texte_ou_null($o['an'] ?? ''), montant($o['montant'] ?? null)] : null];
    return $r;
}

/** Minimum annuel (exercice court ou reprise) : la case de l'assistant ; lettres d'avant la 1.8.0 : actif si un montant est saisi. */
function minimum_actif(array $v): bool
{
    if (array_key_exists('minimum_actif', $v)) {
        return !empty($v['minimum_actif']);
    }
    return montant($v['minimum'] ?? null) !== null;
}

/** Qualité du signataire d'une société : saisie, reprise du répertoire, sinon déduite de la forme juridique. */
function qualite_signataire(array $v): ?string
{
    $q = trim((string)($v['qualite'] ?? ''));
    if ($q !== '') {
        return preg_match('/^pr[ée]sident/i', $q) ? 'Président' : (preg_match('/^g[ée]rant/i', $q) ? 'Gérant' : $q);
    }
    $forme = mb_strtoupper(trim((string)($v['forme'] ?? '')));
    if (in_array($forme, ['SAS', 'SASU', 'SA', 'SELAS', 'SELASU'], true)) {
        return 'Président';
    }
    return in_array($forme, ['SARL', 'EURL', 'SELARL', 'SELARLU', 'SCI', 'SNC'], true) ? 'Gérant' : null;
}

function taxe_du_modele(string $modele): string
{
    return in_array($modele, ['LMNP', 'IR', 'FONCIER', 'IFI'], true) ? 'TTC' : 'HT';
}

/** « Paie : 25 Euros HT par bulletin (bulletins et DSN), remise de 20 % : 20 Euros HT par bulletin ; » (100 % : « offert »). */
function phrase_prestation(array $l, string $taxe): ?string
{
    $m = montant($l['montant'] ?? null);
    $lib = trim((string)($l['libelle'] ?? ''));
    if ($lib === '' || $m === null) {
        return null;
    }
    $unite = ($l['unite'] ?? '') ?: 'forfait';
    $par = $unite === 'forfait' ? '' : ' ' . (UNITES[$unite] ?? '');
    $t = "$lib : $m Euros $taxe$par";
    if (trim((string)($l['precision'] ?? '')) !== '') {
        $t .= ' (' . trim((string)$l['precision']) . ')';
    }
    $remise = remise_ligne($l);
    if ($remise >= 100) {
        $t .= ', offert';
    } elseif ($remise > 0) {
        $t .= ', remise de ' . nombre_texte($remise) . ' % : ' . montant(montant_remise($l)) . " Euros $taxe$par";
    }
    return "$t ;";
}

/** « 1200 » ; « 99.5 » (nombre tel que l'interface le relit, sans espace ni virgule). */
function nombre_texte(float $x): string
{
    return floor($x) == $x ? (string)(int)$x : (string)$x;
}

// ---------- Le document Word (zip + XML) ----------
final class DocWord
{
    /** @var array<string, DOMDocument> parties XML modifiées (document, en-têtes, pieds de page) */
    public array $parties = [];

    public function __construct(private string $fichier)
    {
        $z = new ZipArchive();
        if ($z->open($fichier) !== true) {
            throw new RuntimeException('Modèle Word illisible.');
        }
        for ($i = 0; $i < $z->numFiles; $i++) {
            $nom = $z->getNameIndex($i);
            if ($nom === 'word/document.xml' || preg_match('#^word/(header|footer)\d*\.xml$#', $nom)) {
                $d = new DOMDocument();
                $d->preserveWhiteSpace = true;
                $d->loadXML($z->getFromName($nom), LIBXML_NONET | LIBXML_PARSEHUGE);
                $this->parties[$nom] = $d;
            }
        }
        $z->close();
    }

    public function document(): DOMDocument
    {
        return $this->parties['word/document.xml'];
    }

    /** Tous les paragraphes : corps (tableaux compris), puis en-têtes et pieds de page. */
    public function paragraphes(): array
    {
        $out = [];
        foreach ($this->parties as $d) {
            foreach ($d->getElementsByTagNameNS(W_NS, 'p') as $p) {
                $out[] = $p;
            }
        }
        return $out;
    }

    public static function runs(DOMElement $p): array
    {
        $out = [];
        foreach ($p->childNodes as $n) {
            if ($n instanceof DOMElement && $n->namespaceURI === W_NS && $n->localName === 'r') {
                $out[] = $n;
            }
        }
        return $out;
    }

    public static function texte_run(DOMElement $r): string
    {
        $t = '';
        foreach ($r->childNodes as $n) {
            if (!$n instanceof DOMElement || $n->namespaceURI !== W_NS) {
                continue;
            }
            $t .= match ($n->localName) { 't' => $n->textContent, 'tab' => "\t", 'br', 'cr' => "\n", default => '' };
        }
        return $t;
    }

    /** Texte du paragraphe (liens compris), sans celui des zones de texte qu'il contient (traitées à part). */
    public static function texte(DOMElement $p): string
    {
        $t = '';
        foreach ($p->getElementsByTagNameNS(W_NS, 'r') as $r) {
            $parent = $r->parentNode;
            while ($parent && !($parent instanceof DOMElement && $parent->localName === 'p' && $parent->namespaceURI === W_NS)) {
                $parent = $parent->parentNode;
            }
            if ($parent === $p) {
                $t .= self::texte_run($r);
            }
        }
        return $t;
    }

    public static function changer_texte_run(DOMElement $r, string $texte): void
    {
        foreach (iterator_to_array($r->childNodes) as $n) {
            if (!($n instanceof DOMElement && $n->localName === 'rPr')) {
                $r->removeChild($n);
            }
        }
        $d = $r->ownerDocument;
        foreach (preg_split('/(\t|\n)/', $texte, -1, PREG_SPLIT_DELIM_CAPTURE) as $morceau) {
            if ($morceau === "\t") {
                $r->appendChild($d->createElementNS(W_NS, 'w:tab'));
            } elseif ($morceau === "\n") {
                $r->appendChild($d->createElementNS(W_NS, 'w:br'));
            } elseif ($morceau !== '') {
                $t = $d->createElementNS(W_NS, 'w:t');
                $t->setAttributeNS(XML_NS, 'xml:space', 'preserve');
                $t->appendChild($d->createTextNode($morceau));
                $r->appendChild($t);
            }
        }
    }

    public static function sans_surlignage(DOMElement $r): void
    {
        foreach ($r->getElementsByTagNameNS(W_NS, 'highlight') as $h) {
            $h->parentNode->removeChild($h);
            return;
        }
    }

    public function enregistrer(string $sortie): void
    {
        copy($this->fichier, $sortie);
        $z = new ZipArchive();
        $z->open($sortie);
        foreach ($this->parties as $nom => $d) {
            $z->addFromString($nom, $d->saveXML());
        }
        $z->close();
    }
}

/** Remplit le document ; retourne les zones restées à compléter (texte du paragraphe abrégé). */
function lettres_remplir(DocWord $doc, array $v, string $modele): array
{
    $regles = lettres_regles($v, $modele);
    $restantes = [];
    $derniere = null;  // dernière ligne d'honoraires gardée : les prestations complémentaires s'insèrent après
    retirer_mention_assurance($doc);
    foreach ($doc->paragraphes() as $p) {
        if (!$p->parentNode) {
            continue;
        }
        $brut = DocWord::texte($p);
        if (!preg_match(ZONE, $brut)) {
            continue;
        }
        $texte = str_replace(["\u{a0}", "\u{202f}"], ' ', $brut);  // les modèles mettent parfois des espaces insécables
        $regle = null;
        foreach ($regles as $rg) {
            if (str_contains($texte, $rg[0])) {
                $regle = $rg;
                break;
            }
        }
        if ($regle === null) {
            $restantes[] = mb_substr(trim($brut), 0, 90);
            continue;
        }
        if ($regle[1] === null) {  // ligne facultative non retenue
            $p->parentNode->removeChild($p);
            continue;
        }
        if (in_array($regle[0], HONORAIRES, true)) {
            $derniere = $p;
        }
        if ($regle[0] === 'Forfait mensuel de' && in_array($v['unite_tenue'] ?? '', ['trimestre', 'an'], true)) {
            foreach (DocWord::runs($p) as $r) {
                $t = DocWord::texte_run($r);
                if (str_contains($t, 'mensuel')) {
                    DocWord::changer_texte_run($r, preg_replace('/mensuel/', FORFAIT_UNITE[$v['unite_tenue']], $t, 1));
                    break;
                }
            }
        }
        $valeurs = $regle[1];
        $efface = in_array('', $regle[1], true);
        foreach (DocWord::runs($p) as $r) {
            $avant = DocWord::texte_run($r);
            if (!preg_match(ZONE, $avant)) {
                continue;
            }
            $apres = preg_replace_callback(ZONE, function ($m) use (&$valeurs) {
                if (!$valeurs) {
                    return $m[0];
                }
                $val = array_shift($valeurs);
                return $val === null ? $m[0] : $val;
            }, $avant);
            if ($efface) {  // zone effacée (mention interne, « [Option] ») : pas de double espace
                $apres = preg_replace('/ {2,}/', ' ', $apres);
                if (str_starts_with(ltrim($avant), '[')) {
                    $apres = ltrim($apres, ' ');
                }
            }
            DocWord::changer_texte_run($r, $apres);
            if (!preg_match(ZONE, $apres)) {
                DocWord::sans_surlignage($r);
            }
        }
        if (str_starts_with($regle[0], '[Option]')) {
            foreach (DocWord::runs($p) as $r) {
                $t = DocWord::texte_run($r);
                if ($t !== '') {
                    DocWord::changer_texte_run($r, ltrim($t));
                    break;
                }
            }
        }
        if (str_starts_with($regle[0], 'EI [') && ($v['type'] ?? '') === 'SOCIETE') {  // TVA d'une société : « SAS DUPONT »
            foreach (DocWord::runs($p) as $r) {
                $t = DocWord::texte_run($r);
                if (str_starts_with($t, 'EI ')) {
                    DocWord::changer_texte_run($r, ltrim(mb_strtoupper(trim((string)($v['forme'] ?? ''))) . ' ' . substr($t, 3)));
                }
            }
        }
        if (preg_match(ZONE, DocWord::texte($p))) {
            $restantes[] = mb_substr(trim(DocWord::texte($p)), 0, 90);
        }
    }
    $textes = array_values(array_filter(array_map(fn($l) => phrase_prestation($l, taxe_du_modele($modele)), $v['prestations'] ?? [])));
    if ($derniere !== null && $textes) {
        $textes[count($textes) - 1] = substr($textes[count($textes) - 1], 0, -2) . '.';  // la liste finit par un point…
        foreach (array_reverse(DocWord::runs($derniere)) as $r) {  // … et la ligne du modèle d'avant passe au « ; »
            $t = DocWord::texte_run($r);
            if (trim($t) !== '') {
                DocWord::changer_texte_run($r, preg_replace('/\s*\.\s*$/u', ' ;', $t));
                break;
            }
        }
        $apres = $derniere;
        foreach ($textes as $texte) {
            $nouvelle = $derniere->cloneNode(true);  // même mise en forme que les lignes du modèle (puce, retrait)
            $apres->parentNode->insertBefore($nouvelle, $apres->nextSibling);
            $apres = $nouvelle;
            $premier = true;
            foreach ($nouvelle->getElementsByTagNameNS(W_NS, 't') as $t) {
                $t->nodeValue = '';
                if ($premier) {
                    $t->appendChild($t->ownerDocument->createTextNode($texte));
                    $t->setAttributeNS(XML_NS, 'xml:space', 'preserve');
                    $premier = false;
                }
            }
            foreach (iterator_to_array($nouvelle->getElementsByTagNameNS(W_NS, 'highlight')) as $h) {
                $h->parentNode->removeChild($h);
            }
        }
    }
    retirer_titre_orphelin($doc, 'Honoraires de premier exercice');
    return $restantes;
}

/** Texte d'un paragraphe réduit à $texte : le premier morceau de texte le porte (même mise en forme), les autres s'effacent. */
function remplacer_texte_paragraphe(DOMElement $p, string $texte): void
{
    $premier = null;
    foreach (DocWord::runs($p) as $r) {
        if ($premier === null && DocWord::texte_run($r) !== '') {
            $premier = $r;
            DocWord::changer_texte_run($r, $texte);
            DocWord::sans_surlignage($r);
        } elseif ($premier !== null) {
            $p->removeChild($r);
        }
    }
}

/** Responsabilité civile : la phrase s'arrête au décret (ni nom d'assureur, ni « Cette assurance couvre … »). */
function retirer_mention_assurance(DocWord $doc): void
{
    foreach ($doc->paragraphes() as $p) {
        $t = str_replace(["\u{a0}", "\u{202f}"], ' ', DocWord::texte($p));
        if (!str_contains($t, 'Cette assurance couvre') && !str_contains($t, ' souscrit auprès')) {
            continue;
        }
        $coupe = mb_strpos($t, ' souscrit auprès');
        if ($coupe === false) {
            $coupe = mb_strpos($t, 'Cette assurance couvre');
        }
        if ($coupe !== false) {
            remplacer_texte_paragraphe($p, rtrim(mb_substr($t, 0, $coupe), " .\t") . '.');
        }
    }
}

function paragraphe_vide(DOMElement $p): bool
{
    if (trim(DocWord::texte($p)) !== '') {
        return false;
    }
    foreach (['sectPr', 'drawing', 'pict', 'object', 'txbxContent', 'br', 'tab'] as $balise) {
        if ($p->getElementsByTagNameNS(W_NS, $balise)->length) {
            return false;
        }
    }
    return true;
}

/** Paragraphe sans texte qui ne porte qu'un saut de page. */
function paragraphe_saut_de_page(DOMElement $p): bool
{
    if (trim(DocWord::texte($p)) !== '') {
        return false;
    }
    foreach (['sectPr', 'drawing', 'pict', 'object', 'txbxContent'] as $balise) {
        if ($p->getElementsByTagNameNS(W_NS, $balise)->length) {
            return false;
        }
    }
    foreach ($p->getElementsByTagNameNS(W_NS, 'br') as $br) {
        if ($br->getAttributeNS(W_NS, 'type') === 'page') {
            return true;
        }
    }
    return false;
}

/** Sous-titre (« Honoraires de premier exercice … ») dont toutes les lignes ont été retirées : il part avec ses lignes vides. */
function retirer_titre_orphelin(DocWord $doc, string $debut): void
{
    foreach ($doc->paragraphes() as $p) {
        if (!$p->parentNode || !str_starts_with(trim(DocWord::texte($p)), $debut)) {
            continue;
        }
        $vides = [];
        for ($n = $p->nextSibling; $n; $n = $n->nextSibling) {
            if (!$n instanceof DOMElement || $n->localName !== 'p') {
                return;  // tableau ou autre : on ne touche à rien
            }
            if (paragraphe_vide($n)) {
                $vides[] = $n;
                continue;
            }
            if (!preg_match('/^\d+\.\s/u', trim(DocWord::texte($n)))) {
                return;  // une ligne du bloc est restée : le titre a sa raison d'être
            }
            break;
        }
        foreach ($vides as $v) {
            $v->parentNode->removeChild($v);
        }
        $p->parentNode->removeChild($p);
        return;
    }
}

// ---------- Annexe 2 : tableau de répartition des travaux (40 lignes) ----------
const QUI = ['Cabinet', 'Client', 'Non défini'];
const TARIFS = ['Forfait comptable', "à l'acte", 'au temps passé', 'N/A', 'Non définie'];
const COULEURS = ['Cabinet' => ['D9F0D3', '262626'], 'Client' => ['7F7F7F', 'FFFFFF'], 'Non défini' => ['A6A6A6', 'FFFFFF'],
    'Forfait comptable' => ['D9F0D3', '262626'], "à l'acte" => ['FCE4D6', '262626'], 'au temps passé' => ['FCE4D6', '262626'],
    'N/A' => ['7F7F7F', 'FFFFFF'], 'Non définie' => ['A6A6A6', 'FFFFFF']];

function repartition_modele(): array
{
    $C = 'Cabinet'; $F = 'Forfait comptable'; $A = "à l'acte"; $T = 'au temps passé';
    return [
        ['Comptabilité', 'Transmission des justificatifs', 'Client', 'N/A'], ['Comptabilité', 'Conservation des justificatifs', 'Client', 'N/A'],
        ['Comptabilité', 'Inventaire de caisse, état de caisse', 'Client', 'N/A'], ['Comptabilité', 'Inventaire, valorisation, état des stocks', 'Client', 'N/A'],
        ['Comptabilité', 'Tenue des journaux (AC, VT, BQ, OD …)', $C, $F], ['Comptabilité', 'Saisie des écritures d’inventaires', $C, $F],
        ['Comptabilité', 'Edition des états de synthèse (BG, GL …)', $C, $F], ['Comptabilité', 'Edition du fichier FEC', $C, $F],
        ['Comptabilité', 'Préparation de l’annexe légale', $C, $F], ['Fiscalité', 'Établissement de la liasse fiscale', $C, $F],
        ['Fiscalité', 'Déclaration de résultat (liasse fiscale)', $C, $F], ['Fiscalité', 'Déclarations de TVA (CA3, CA3T, CA12)', $C, $F],
        ['Fiscalité', 'Guichet unique de TVA', $C, $F], ['Fiscalité', 'Demande de remboursement de TVA', $C, $A],  // faite par le cabinet, hors forfait
        ['Fiscalité', 'Déclarations IS (2571, 2572, 2573)', $C, $F],
        ['Fiscalité', 'Déclarations CVAE (1329)', $C, $F], ['Fiscalité', 'Déclarations RCM (2777)', $C, $F],
        ['Fiscalité', 'Déclarations IFU (2561)', $C, $F], ['Fiscalité', 'Déclarations CFE', $C, $F],
        ['Fiscalité', 'Déclarations Taxe foncière', 'Non défini', 'Non définie'], ['Fiscalité', 'Déclarations DAS2', $C, $F],
        ['Fiscalité', 'Déclarations Récapitulatif TVA (DEB/DES)', $C, $F], ['Fiscalité', 'Déclarations Enquête statistique EMEBI', 'Non défini', 'Non définie'],
        ['Fiscalité', 'Déclarations TVTS', $C, $F], ['Fiscalité', 'Déclarations de la Taxe sur les salaires', 'Non défini', 'Non définie'],
        ['Gestion TNS', 'Calcul de la provision théorique TNS', $C, $F], ['Gestion TNS', 'Edition du récapitulatif IR (DRITI)', $C, $F],
        ['Juridique', 'Création de la société', $C, $A], ['Juridique', 'Établissement de l’AG d’affection du résultat', $C, $A],
        ['Juridique', 'Dépôt des comptes INPI', $C, $A], ['Juridique', 'Déclaration des bénéficiaires effectifs', $C, $A],
        ['Social', 'Établissement des contrats de travail', 'Client', 'N/A'], ['Social', 'Établissement des bulletins de paie', 'Non défini', $A],
        ['Social', 'Établissement des déclarations sociales (DSN)', 'Non défini', $A], ['Autres missions', 'Prévisionnel ou Business Plan', 'Non défini', $T],
        ['Autres missions', 'Situations comptables', 'Non défini', $T], ['Autres missions', 'Tableau de bord', 'Non défini', $T],
        ['Autres missions', 'Attestations', 'Non défini', $T], ['Autres missions', 'Examen de conformité fiscale', 'Non défini', $T],
        ['Autres missions', 'Refonte des processus administratifs', 'Non défini', $T],
        ['Autres missions', 'Assistance en cas de contrôle fiscal / social', 'Non défini', $T],
    ];
}

/** Tableau du modèle, ajusté au dossier : paie au cabinet si une prestation de paie est prévue ; création seulement en création. */
function repartition_par_defaut(array $v): array
{
    $lignes = repartition_modele();
    $textes = mb_strtolower(implode(' ', array_map(fn($l) => (string)($l['libelle'] ?? ''), $v['prestations'] ?? [])));
    foreach ($lignes as &$l) {
        if ((str_contains($textes, 'paie') || str_contains($textes, 'bulletin'))
            && in_array($l[1], ['Établissement des bulletins de paie', 'Établissement des déclarations sociales (DSN)'], true)) {
            $l[2] = 'Cabinet';
        }
        if (empty($v['en_creation']) && $l[1] === 'Création de la société') {
            $l[2] = 'Non défini';
            $l[3] = 'Non définie';
        }
    }
    unset($l);
    return $lignes;
}

function xml_echap(string $t): string
{
    return htmlspecialchars($t, ENT_XML1 | ENT_QUOTES, 'UTF-8');
}

/** Cellule du tableau : largeur, bordures, fond, texte (Calibri Light), fusion verticale éventuelle. */
function cellule_xml(int $largeur, string $texte, array $bords, ?string $fond = null, string $couleur = '262626', bool $centre = false,
    int $taille = 9, ?string $fusion = null, string $vertical = 'center'): string
{
    $b = '';
    foreach (['top', 'left', 'bottom', 'right'] as $cote) {
        $v = $bords[$cote] ?? null;
        $b .= $v === null ? "<w:$cote w:val=\"nil\"/>" : "<w:$cote w:val=\"single\" w:color=\"{$v[0]}\" w:sz=\"{$v[1]}\" w:space=\"0\"/>";
    }
    $tc = "<w:tcW w:w=\"$largeur\" w:type=\"dxa\"/>" . ($fusion ? "<w:vMerge" . ($fusion === 'debut' ? ' w:val="restart"' : '') . '/>' : '')
        . "<w:tcBorders>$b</w:tcBorders>" . ($fond ? "<w:shd w:val=\"clear\" w:color=\"auto\" w:fill=\"$fond\"/>" : '') . "<w:vAlign w:val=\"$vertical\"/>";
    $run = $texte === '' ? '' : '<w:r><w:rPr><w:rFonts w:ascii="Calibri Light" w:hAnsi="Calibri Light" w:eastAsia="Calibri Light" w:cs="Calibri Light"/>'
        . "<w:color w:val=\"$couleur\"/><w:sz w:val=\"" . ($taille * 2) . '"/></w:rPr><w:t xml:space="preserve">' . xml_echap($texte) . '</w:t></w:r>';
    return "<w:tc><w:tcPr>$tc</w:tcPr><w:p><w:pPr><w:spacing w:before=\"0\" w:after=\"0\" w:line=\"240\" w:lineRule=\"auto\"/>"
        . ($centre ? '<w:jc w:val="center"/>' : '') . "</w:pPr>$run</w:p></w:tc>";
}

/** Ajoute le tableau Type | Missions | Qui s'en charge ? | Tarification à la fin de la lettre (modèles qui ont l'annexe 2). */
function ajouter_annexe2(DocWord $doc, array $lignes): bool
{
    retirer_objets_incorpores($doc);
    $a_annexe = false;
    foreach ($doc->paragraphes() as $p) {
        if (str_starts_with(trim(DocWord::texte($p)), 'Annexe 2')) {
            $a_annexe = true;
            $saut = false;
            foreach ($p->getElementsByTagNameNS(W_NS, 'br') as $br) {
                $saut = $saut || $br->getAttributeNS(W_NS, 'type') === 'page';
            }
            if (!$saut) {  // BNC, BIC : le modèle enchaîne l'annexe 2 sous les colonnes de l'annexe 1 ; elle commence sur sa page
                $d = $p->ownerDocument;
                $ppr = $p->getElementsByTagNameNS(W_NS, 'pPr')->item(0) ?? $p->insertBefore($d->createElementNS(W_NS, 'w:pPr'), $p->firstChild);
                $ppr->insertBefore($d->createElementNS(W_NS, 'w:pageBreakBefore'), $ppr->firstChild);
            }
            break;
        }
    }
    if (!$lignes || !$a_annexe) {
        return false;
    }
    $L = [1474, 3742, 2041, 2041];  // 2,6 / 6,6 / 3,6 / 3,6 cm
    $G = ['BFBFBF', 6]; $GC = ['E3E3E3', 4]; $B = ['FFFFFF', 12];
    $xml = '<w:tbl xmlns:w="' . W_NS . '"><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblLayout w:type="fixed"/>'
        . '<w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="1" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr><w:tblGrid>';
    foreach ($L as $l) {
        $xml .= "<w:gridCol w:w=\"$l\"/>";
    }
    $xml .= '</w:tblGrid><w:tr><w:trPr><w:trHeight w:val="283" w:hRule="atLeast"/></w:trPr>';
    foreach (['Type', 'Missions', 'Qui s’en charge ?', 'Tarification'] as $i => $titre) {
        $xml .= cellule_xml($L[$i], $titre, ['top' => $G, 'bottom' => $G, 'left' => $i === 0 ? $G : null], null, '262626', $i >= 2, 10);
    }
    $xml .= '</w:tr>';
    $groupes = [];
    foreach ($lignes as $l) {
        [$type, $mission, $qui, $tarif] = array_values($l);
        if (!$groupes || $groupes[count($groupes) - 1][0] !== $type) {
            $groupes[] = [$type, []];
        }
        $groupes[count($groupes) - 1][1][] = [$mission, $qui, $tarif];
    }
    foreach ($groupes as [$type, $lg]) {
        $n = count($lg);
        foreach ($lg as $k => [$mission, $qui, $tarif]) {
            $dernier = $k === $n - 1;
            $fusion = $n > 1 ? ($k === 0 ? 'debut' : 'suite') : null;
            $xml .= '<w:tr><w:trPr><w:trHeight w:val="232" w:hRule="atLeast"/></w:trPr>'
                . cellule_xml($L[0], $k === 0 ? $type : '', ['left' => $G, 'bottom' => $G, 'top' => $G], null, '262626', false, 9, $fusion, 'top')
                . cellule_xml($L[1], $mission, ['bottom' => $dernier ? $G : $GC]);
            foreach ([[$L[2], $qui], [$L[3], $tarif]] as [$larg, $val]) {
                [$fond, $coul] = COULEURS[$val] ?? ['FFFFFF', '262626'];
                $xml .= cellule_xml($larg, $val, ['top' => $B, 'bottom' => $dernier ? $G : $B, 'left' => $B, 'right' => $B], $fond, $coul, true);
            }
            $xml .= '</w:tr>';
        }
    }
    $xml .= '</w:tbl>';
    $d = $doc->document();
    $frag = new DOMDocument();
    $frag->loadXML($xml);
    $tbl = $d->importNode($frag->documentElement, true);
    $corps = $d->getElementsByTagNameNS(W_NS, 'body')->item(0);
    $sect = null;
    foreach ($corps->childNodes as $n) {
        if ($n instanceof DOMElement && $n->localName === 'sectPr') {
            $sect = $n;
        }
    }
    $corps->insertBefore($tbl, $sect);
    $corps->insertBefore($d->createElementNS(W_NS, 'w:p'), $sect);  // Word exige un paragraphe après un tableau en fin de section
    return true;
}

/** Les modèles PRO portent, sous l'annexe 2, une feuille Excel incorporée (image d'un tableau) : la lettre avait deux tableaux. */
function retirer_objets_incorpores(DocWord $doc): int
{
    $n = 0;
    foreach (iterator_to_array($doc->document()->getElementsByTagNameNS(W_NS, 'object')) as $o) {
        $run = $o->parentNode;
        while ($run && !($run instanceof DOMElement && $run->localName === 'r' && $run->namespaceURI === W_NS)) {
            $run = $run->parentNode;
        }
        ($run ?? $o)->parentNode->removeChild($run ?? $o);
        $n++;
    }
    return $n;
}

// ---------- Page de signature (cabinet + client), dernière page de la lettre ----------
const MC_NS = 'http://schemas.openxmlformats.org/markup-compatibility/2006';
const SIGNATURE_COLONNES = [4300, 475, 4300];  // deux cadres de 7,6 cm séparés de 0,8 cm (largeur utile 16 cm)
const SIGNATURE_BORD = ['D9D9D9', 12];          // bordure fine gris clair
const SIGNATURE_FOND = '2F6FEB';                // bandeau de couleur (accent du CRM), texte blanc
const SIGNATURE_HAUTEUR = 1600;                 // zone blanche de signature : 2,8 cm

function dernier_sectpr(DOMElement $corps): ?DOMElement
{
    foreach ($corps->childNodes as $n) {
        if ($n instanceof DOMElement && $n->localName === 'sectPr') {
            return $n;
        }
    }
    return null;
}

/** Texte de chaque ligne des cadres du modèle (zones de texte de la version DrawingML, pas la copie VML de secours), avec la
 *  mise en forme de la ligne : ['cabinet' => [[texte, rPr|null], …], 'client' => …]. */
function cadres_signature(DOMElement $p): array
{
    $cadres = [];
    foreach ($p->getElementsByTagNameNS(W_NS, 'txbxContent') as $tb) {
        $dans_secours = false;
        for ($a = $tb->parentNode; $a; $a = $a->parentNode) {
            if ($a instanceof DOMElement && $a->namespaceURI === MC_NS && $a->localName === 'Fallback') {
                $dans_secours = true;
            }
        }
        if ($dans_secours) {
            continue;
        }
        $lignes = [];
        foreach ($tb->childNodes as $q) {
            if (!$q instanceof DOMElement || $q->localName !== 'p') {
                continue;
            }
            $rpr = null;
            foreach ($q->getElementsByTagNameNS(W_NS, 'pPr') as $ppr) {
                foreach ($ppr->childNodes as $c) {
                    if ($c instanceof DOMElement && $c->localName === 'rPr') {
                        $rpr = $c;
                    }
                }
                break;
            }
            $lignes[] = [trim(DocWord::texte($q)), $rpr];
        }
        $texte = implode("\n", array_column($lignes, 0));
        if (!str_contains($texte, 'Bon pour')) {
            continue;
        }
        $cadres[str_contains(sans_accents_majuscules($texte), sans_accents_majuscules(CABINET_NOM)) ? 'cabinet' : 'client'] ??= $lignes;
    }
    return $cadres;
}

function cellule_signature(DOMDocument $d, int $largeur, array $bords, ?string $fond, array $lignes): DOMElement
{
    $tc = $d->createElementNS(W_NS, 'w:tc');
    $pr = $tc->appendChild($d->createElementNS(W_NS, 'w:tcPr'));
    $w = $pr->appendChild($d->createElementNS(W_NS, 'w:tcW'));
    $w->setAttribute('w:w', (string)$largeur);
    $w->setAttribute('w:type', 'dxa');
    $b = $pr->appendChild($d->createElementNS(W_NS, 'w:tcBorders'));
    foreach (['top', 'left', 'bottom', 'right'] as $cote) {
        $e = $b->appendChild($d->createElementNS(W_NS, "w:$cote"));
        if (in_array($cote, $bords, true)) {
            $e->setAttribute('w:val', 'single');
            $e->setAttribute('w:sz', (string)SIGNATURE_BORD[1]);
            $e->setAttribute('w:space', '0');
            $e->setAttribute('w:color', SIGNATURE_BORD[0]);
        } else {
            $e->setAttribute('w:val', 'nil');
        }
    }
    if ($fond !== null) {
        $s = $pr->appendChild($d->createElementNS(W_NS, 'w:shd'));
        $s->setAttribute('w:val', 'clear');
        $s->setAttribute('w:color', 'auto');
        $s->setAttribute('w:fill', $fond);
    }
    $pr->appendChild($d->createElementNS(W_NS, 'w:vAlign'))->setAttribute('w:val', 'top');
    foreach ($lignes ?: [['', null]] as [$texte, $rpr]) {
        $p = $tc->appendChild($d->createElementNS(W_NS, 'w:p'));
        $ppr = $p->appendChild($d->createElementNS(W_NS, 'w:pPr'));
        $sp = $ppr->appendChild($d->createElementNS(W_NS, 'w:spacing'));
        $sp->setAttribute('w:before', '0');
        $sp->setAttribute('w:after', '0');
        $sp->setAttribute('w:line', '240');
        $sp->setAttribute('w:lineRule', 'auto');
        if ($texte === '') {
            continue;
        }
        $r = $p->appendChild($d->createElementNS(W_NS, 'w:r'));
        $rp = $r->appendChild($rpr ? $rpr->cloneNode(true) : $d->createElementNS(W_NS, 'w:rPr'));
        foreach (iterator_to_array($rp->childNodes) as $c) {  // couleur du texte : toujours blanche sur le bandeau
            if ($c instanceof DOMElement && in_array($c->localName, ['color', 'highlight'], true)) {
                $rp->removeChild($c);
            }
        }
        $rp->appendChild($d->createElementNS(W_NS, 'w:color'))->setAttribute('w:val', 'FFFFFF');
        $t = $r->appendChild($d->createElementNS(W_NS, 'w:t'));
        $t->setAttributeNS(XML_NS, 'xml:space', 'preserve');
        $t->appendChild($d->createTextNode($texte));
    }
    return $tc;
}

/** Lignes d'un cadre sans ligne vide en tête ni en queue, et une seule ligne vide entre deux blocs. */
function lignes_cadre(array $lignes): array
{
    $out = [];
    foreach ($lignes as $l) {
        if ($l[0] === '' && (!$out || $out[count($out) - 1][0] === '')) {
            continue;
        }
        $out[] = $l;
    }
    while ($out && $out[count($out) - 1][0] === '') {
        array_pop($out);
    }
    return $out;
}

/**
 * Déplace la signature à la fin de la lettre, sur une page à part : remerciement, puis un tableau de deux cadres (client à
 * gauche, cabinet à droite : bandeau violet avec « Pour … », nom, qualité, mentions ; zone blanche de signature en dessous).
 * Les zones de texte flottantes du modèle (mal rendues en PDF, et avant les annexes) disparaissent. La nouvelle page est une
 * section « page suivante » à une colonne qui reprend l'en-tête, le pied et les marges de la dernière section du modèle.
 */
function page_signature(DocWord $doc): bool
{
    $d = $doc->document();
    $corps = $d->getElementsByTagNameNS(W_NS, 'body')->item(0);
    $sect = dernier_sectpr($corps);
    $signature = $merci = null;
    foreach ($corps->childNodes as $n) {
        if (!$n instanceof DOMElement || $n->localName !== 'p') {
            continue;
        }
        if ($signature === null && $n->getElementsByTagNameNS(W_NS, 'txbxContent')->length && str_contains($n->textContent, 'Bon pour accord')) {
            $signature = $n;
        } elseif ($merci === null && str_starts_with(trim(DocWord::texte($n)), 'Nous vous remercions de la confiance que vous voudrez')) {
            $merci = $n;
        }
    }
    if ($signature === null || $sect === null) {
        return false;
    }
    $cadres = cadres_signature($signature);
    if (!isset($cadres['cabinet'], $cadres['client'])) {
        return false;
    }
    $transparent = fn($n) => !$n instanceof DOMElement || in_array($n->localName, ['bookmarkStart', 'bookmarkEnd', 'proofErr'], true);
    // 1. Le bloc quitte sa place : saut de page qui le précédait, remerciement, cadres, lignes vides qui suivaient
    $apres = $signature->nextSibling;
    $a_retirer = [$signature];
    if ($merci !== null) {
        $a_retirer[] = $merci;
        $avant = $merci->previousSibling;
        while ($avant && !$avant instanceof DOMElement) {
            $avant = $avant->previousSibling;
        }
        if ($avant instanceof DOMElement && $avant->localName === 'p' && trim(DocWord::texte($avant)) === ''
            && !$avant->getElementsByTagNameNS(W_NS, 'sectPr')->length) {
            foreach ($avant->getElementsByTagNameNS(W_NS, 'br') as $br) {
                if ($br->getAttributeNS(W_NS, 'type') === 'page') {
                    $a_retirer[] = $avant;
                    break;
                }
            }
        }
    }
    $merci_copie = $merci?->cloneNode(true);
    foreach ($a_retirer as $n) {
        $n->parentNode->removeChild($n);
    }
    // Après le bloc, le modèle enchaînait lignes vides, saut de page puis saut de section « page suivante » : sans la signature
    // entre les deux, le saut de page ferait une page blanche quand la lettre finit en bas de page. Il ne reste que si la
    // section qui suit est continue, ou s'il n'y a pas de saut de section.
    $saut = null;
    for ($n = $apres; $n; $n = $suivant) {
        $suivant = $n->nextSibling;
        if ($transparent($n)) {
            continue;
        }
        if ($n->localName !== 'p') {
            break;
        }
        if ($n->getElementsByTagNameNS(W_NS, 'sectPr')->length) {
            $type = $n->getElementsByTagNameNS(W_NS, 'type')->item(0);
            if ($saut !== null && $type && $type->getAttributeNS(W_NS, 'val') === 'continuous') {
                $corps->insertBefore($saut, $n);
            }
            break;
        }
        if (paragraphe_vide($n) || paragraphe_saut_de_page($n)) {
            if (paragraphe_saut_de_page($n)) {
                $saut = $n;
            }
            $corps->removeChild($n);
            continue;
        }
        if ($saut !== null) {
            $corps->insertBefore($saut, $n);
        }
        break;
    }
    // 2. Fin du document : plus de lignes vides en queue ; la dernière section du modèle se ferme (sa mise en page est gardée)
    for ($n = $sect->previousSibling; $n; $n = $suivant) {
        $suivant = $n->previousSibling;
        if ($transparent($n)) {
            continue;
        }
        if ($n->localName === 'p' && paragraphe_vide($n)) {
            $corps->removeChild($n);
        } else {
            break;
        }
    }
    $precedent = $sect->previousSibling;
    while ($precedent && $transparent($precedent)) {
        $precedent = $precedent->previousSibling;
    }
    $section_vide = $precedent instanceof DOMElement && $precedent->localName === 'p' && $precedent->getElementsByTagNameNS(W_NS, 'sectPr')->length > 0;
    if (!$section_vide) {
        $p = $corps->insertBefore($d->createElementNS(W_NS, 'w:p'), $sect);
        $p->appendChild($d->createElementNS(W_NS, 'w:pPr'))->appendChild($sect->cloneNode(true));
    }
    // 3. La page de signature : section « page suivante », une colonne, même en-tête, pied et marges
    foreach (iterator_to_array($sect->childNodes) as $c) {
        if ($c instanceof DOMElement && in_array($c->localName, ['type', 'titlePg'], true)) {
            $sect->removeChild($c);
        }
    }
    $type = $d->createElementNS(W_NS, 'w:type');
    $type->setAttribute('w:val', 'nextPage');
    $sect->insertBefore($type, $sect->getElementsByTagNameNS(W_NS, 'pgSz')->item(0) ?? $sect->firstChild);
    foreach ($sect->getElementsByTagNameNS(W_NS, 'cols') as $cols) {
        $cols->removeAttributeNS(W_NS, 'num');
        $cols->removeAttributeNS(W_NS, 'sep');
        $cols->removeAttributeNS(W_NS, 'equalWidth');
        foreach (iterator_to_array($cols->childNodes) as $c) {
            $cols->removeChild($c);
        }
    }
    if ($merci_copie !== null) {
        $corps->insertBefore($merci_copie, $sect);
        $vide = $merci_copie->cloneNode(true);
        foreach (iterator_to_array($vide->childNodes) as $c) {
            if (!($c instanceof DOMElement && $c->localName === 'pPr')) {
                $vide->removeChild($c);
            }
        }
        $corps->insertBefore($vide, $sect);
    }
    $tbl = $corps->insertBefore($d->createElementNS(W_NS, 'w:tbl'), $sect);
    $pr = $tbl->appendChild($d->createElementNS(W_NS, 'w:tblPr'));
    $w = $pr->appendChild($d->createElementNS(W_NS, 'w:tblW'));
    $w->setAttribute('w:w', (string)array_sum(SIGNATURE_COLONNES));
    $w->setAttribute('w:type', 'dxa');
    $pr->appendChild($d->createElementNS(W_NS, 'w:tblLayout'))->setAttribute('w:type', 'fixed');
    $look = $pr->appendChild($d->createElementNS(W_NS, 'w:tblLook'));
    foreach (['w:val' => '0000', 'w:firstRow' => '0', 'w:lastRow' => '0', 'w:firstColumn' => '0', 'w:lastColumn' => '0', 'w:noHBand' => '1', 'w:noVBand' => '1'] as $k => $val) {
        $look->setAttribute($k, $val);
    }
    $grille = $tbl->appendChild($d->createElementNS(W_NS, 'w:tblGrid'));
    foreach (SIGNATURE_COLONNES as $l) {
        $grille->appendChild($d->createElementNS(W_NS, 'w:gridCol'))->setAttribute('w:w', (string)$l);
    }
    [$g, $milieu, $dr] = SIGNATURE_COLONNES;
    $client = lignes_cadre($cadres['client']);
    if ($client && !str_starts_with($client[0][0], 'Pour ')) {  // « Pour SAS ATELIER DUPAIN », « Pour EI … », « Pour Anne MARTIN » : comme le cadre du cabinet
        $client[0][0] = 'Pour ' . $client[0][0];
    }
    $tete = $tbl->appendChild($d->createElementNS(W_NS, 'w:tr'));
    $tete->appendChild($d->createElementNS(W_NS, 'w:trPr'))->appendChild($d->createElementNS(W_NS, 'w:cantSplit'));
    $tete->appendChild(cellule_signature($d, $g, ['top', 'left', 'bottom', 'right'], SIGNATURE_FOND, $client));
    $tete->appendChild(cellule_signature($d, $milieu, [], null, []));
    $tete->appendChild(cellule_signature($d, $dr, ['top', 'left', 'bottom', 'right'], SIGNATURE_FOND, lignes_cadre($cadres['cabinet'])));
    $zone = $tbl->appendChild($d->createElementNS(W_NS, 'w:tr'));
    $trpr = $zone->appendChild($d->createElementNS(W_NS, 'w:trPr'));
    $trpr->appendChild($d->createElementNS(W_NS, 'w:cantSplit'));
    $h = $trpr->appendChild($d->createElementNS(W_NS, 'w:trHeight'));
    $h->setAttribute('w:val', (string)SIGNATURE_HAUTEUR);
    $h->setAttribute('w:hRule', 'exact');
    $zone->appendChild(cellule_signature($d, $g, ['left', 'bottom', 'right'], 'FFFFFF', []));
    $zone->appendChild(cellule_signature($d, $milieu, [], null, []));
    $zone->appendChild(cellule_signature($d, $dr, ['left', 'bottom', 'right'], 'FFFFFF', []));
    $corps->insertBefore($d->createElementNS(W_NS, 'w:p'), $sect);  // Word exige un paragraphe après un tableau en fin de section
    return true;
}

// ---------- Index des lettres, génération ----------
function lettres_index(): array
{
    $index = lire_json(lettres_dossier() . '/index.json', []);
    foreach ($index as &$e) {  // intitulé actuel (sans « avec / sans assurance »)
        if (isset(MODELES_LETTRE[$e['modele'] ?? ''])) {
            $e['libelle'] = MODELES_LETTRE[$e['modele']][0];
        }
    }
    unset($e);
    return $index;
}

function lettres_ecrire_index(array $index): void
{
    ecrire_json(lettres_dossier() . '/index.json', array_values($index));
}

function lettre_trouver(?string $id): ?array
{
    foreach (lettres_index() as $e) {
        if ($e['id'] === $id) {
            return $e;
        }
    }
    return null;
}

function lettre_chemin(?string $id, string $ext = 'docx'): ?string
{
    if (!preg_match('/^[0-9a-f]{32}$/', (string)$id)) {
        return null;
    }
    $p = lettres_dossier() . "/$id.$ext";
    return is_file($p) ? $p : null;
}

function nom_fichier_lettre(array $v, string $modele): string
{
    $qui = ($v['type'] ?? '') === 'SOCIETE' ? (string)($v['denomination'] ?? '')
        : trim(mb_strtoupper((string)($v['nom'] ?? '')) . ' ' . ($v['prenom'] ?? ''));
    $qui = trim($qui) ?: 'CLIENT';
    $propre = trim(preg_replace('/[\\\\\/:*?"<>|]+/', ' ', 'Lettre de mission - ' . MODELES_LETTRE[$modele][0] . " - $qui"));
    return preg_replace('/\s{2,}/', ' ', $propre) . '.docx';
}

/** Nom du dossier du client dans SharePoint › Lettres de mission (« ATELIER DUPAIN », « ANNE LEMOINE », « LMNP DURAND »). */
function nom_dossier_client(array $v): string
{
    if (($v['type'] ?? '') === 'SOCIETE' && trim((string)($v['denomination'] ?? '')) !== '') {
        return sans_accents_majuscules((string)$v['denomination']);
    }
    $personne = trim(trim((string)($v['prenom'] ?? '')) . ' ' . trim((string)($v['nom'] ?? '')));
    if (($v['modele'] ?? '') === 'LMNP') {
        return sans_accents_majuscules('LMNP ' . (trim((string)($v['nom'] ?? '')) ?: $personne));
    }
    return sans_accents_majuscules($personne ?: (string)($v['denomination'] ?? '') ?: 'CLIENT');
}

/** Crée (ou recrée, si $id) la lettre Word. Le PDF vient ensuite de Microsoft (sharepoint.php, POST /api/lettres/<id>/pdf). */
function lettres_generer(array $v, string $auteur, ?string $id = null): array
{
    $modele = $v['modele'] ?? '';
    if (!isset(MODELES_LETTRE[$modele])) {
        throw new ErreurSaisie(['modele' => 'Choisir une lettre de mission.']);
    }
    [$libelle, , , $sans, $avec] = MODELES_LETTRE[$modele];
    $doc = new DocWord(MODELES_DIR . '/' . (!empty($v['partenaire']) && $avec ? $avec : $sans));
    $restantes = lettres_remplir($doc, $v, $modele);
    ajouter_annexe2($doc, is_array($v['repartition'] ?? null) ? $v['repartition'] : repartition_par_defaut($v));
    page_signature($doc);
    $index = lettres_index();
    $ancienne = $id ? lettre_trouver($id) : null;
    $ident = $ancienne['id'] ?? uuid_hex();
    if (!is_dir(lettres_dossier())) {
        mkdir(lettres_dossier(), 0770, true);
    }
    lettre_mettre_de_cote($ident);  // l'ancienne version (Word, PDF) est gardée à part ; le PDF est refait par Microsoft (POST /api/lettres/<id>/pdf)
    $doc->enregistrer(lettres_dossier() . "/$ident.docx");
    $entree = ['id' => $ident, 'modele' => $modele, 'libelle' => $libelle, 'partenaire' => !empty($v['partenaire']) && $avec, 'fichier' => nom_fichier_lettre($v, $modele),
        'dossier' => ['source' => $v['source'] ?? '', 'ref' => $v['ref'] ?? '',
            'nom' => trim((string)(($v['denomination'] ?? '') ?: trim(($v['prenom'] ?? '') . ' ' . ($v['nom'] ?? ''))))],
        'dossier_onedrive' => nom_dossier_client($v),
        'valeurs' => $v, 'restantes' => $restantes, 'pdf' => false, 'classement' => null, 'le' => maintenant_minutes(), 'par' => $auteur,
        'cree_le' => $ancienne['cree_le'] ?? maintenant_minutes()] + lettre_suivi_sharepoint($ancienne);
    $index = array_values(array_filter($index, fn($e) => $e['id'] !== $ident));
    $index[] = $entree;
    lettres_ecrire_index($index);
    return $entree;
}

// ---------- Lettre confraternelle (reprise du dossier d'un confrère) ----------
/** Texte de la lettre confraternelle, générique : le cabinet l'ajuste dans Word au besoin. */
function texte_confraternelle(array $p, string $signataire): array
{
    $a = $p['ancien'] ?? [];
    $expert = trim(implode(' ', array_filter([LIBELLES_CIVILITE[$a['civilite'] ?? ''] ?? '', $a['prenom'] ?? '', mb_strtoupper((string)($a['nom'] ?? ''))],
        fn($x) => $x !== '' && $x !== '–')));
    $appel = match ($a['civilite'] ?? '') { 'MME' => 'Chère Consœur', 'M' => 'Cher Confrère', default => 'Chère Consœur, Cher Confrère' };
    $client = trim(($p['forme'] ?? '') . ' ' . $p['denomination']);
    $missions = array_map(fn($m) => mb_strtolower(preg_replace('/\s*\(.*\)$/', '', $m)), $p['missions'] ?? []);
    return [
        'destinataire' => array_values(array_filter([($p['cabinet_precedent'] ?? '') ?: ($a['cabinet'] ?? ''), $expert ? "A l’attention de $expert" : '',
            $a['adresse'] ?? '', trim(($a['cp'] ?? '') . ' ' . ($a['ville'] ?? ''))])),
        'date' => 'Fait à ' . CABINET_VILLE . ', le ' . date_longue(aujourdhui()),
        'objet' => "Objet : reprise du dossier $client" . (($p['siren'] ?? '') ? " (SIREN {$p['siren']})" : ''),
        'corps' => [
            "$appel,",
            "$client nous a fait part de son souhait de confier à notre cabinet " . ($missions ? 'les missions suivantes : ' . implode(', ', $missions)
                : 'son accompagnement comptable et fiscal') . ', que vous assuriez jusqu’à présent.',
            'Conformément aux règles de confraternité de notre profession, nous tenions à vous en informer avant d’accepter cette mission. '
                . 'Nous vous serions reconnaissants de bien vouloir nous faire savoir si vous avez connaissance d’éléments qui s’opposeraient '
                . 'à notre intervention, et si des honoraires vous restent dus par ce client.',
            'Afin d’assurer la continuité du dossier, nous vous remercions par avance de bien vouloir nous transmettre, avec l’accord de notre client '
                . 'commun, les éléments nécessaires à la reprise : derniers comptes annuels et liasse fiscale, balance et grand livre, fichier des '
                . 'écritures comptables (FEC) du dernier exercice, déclarations fiscales en cours, ainsi que tout document utile au suivi du dossier.',
            'Nous restons à votre disposition pour organiser cette transition dans les meilleures conditions.',
            "Nous vous prions d’agréer, $appel, l’expression de nos sentiments confraternels.",
        ],
        'signature' => ['Pour ' . mb_strtoupper(CABINET_NOM), $signataire],
    ];
}

/** Lettre Word sur le papier du cabinet (en-tête repris du modèle de lettre de mission), avec le texte de texte_confraternelle(). */
function confraternelle_docx(array $t, string $sortie): void
{
    $doc = new DocWord(MODELES_DIR . '/' . MODELES_LETTRE['PRESENTATION'][3]);
    $d = $doc->document();
    $corps = $d->getElementsByTagNameNS(W_NS, 'body')->item(0);
    $enfants = array_values(array_filter(iterator_to_array($corps->childNodes), fn($n) => $n instanceof DOMElement));
    $modele = function (string $debut) use ($enfants): DOMElement {
        foreach ($enfants as $n) {
            if ($n->localName === 'p' && str_starts_with(ltrim(DocWord::texte($n), "\t"), $debut)) {
                return $n->cloneNode(true);
            }
        }
        throw new RuntimeException("Modèle de lettre inattendu ($debut).");
    };
    $droite = $modele('A l');      // bloc destinataire, décalé à droite par des tabulations
    $texte = $modele('Vous avez manifesté');
    $vide = $enfants[2]->cloneNode(true);
    foreach (array_slice($enfants, 10) as $n) {  // on garde l'en-tête du cabinet (début du modèle) et la mise en page finale
        if ($n->localName !== 'sectPr') {
            $corps->removeChild($n);
        }
    }
    $fin = $corps->lastChild;
    $ajouter = function (DOMElement $m, string $ligne, bool $gras = false) use ($corps, $fin, $d): void {
        $p = $m->cloneNode(true);
        $runs = DocWord::runs($p);
        foreach ($p->childNodes as $n) {  // signets, corrections : seul le premier morceau de texte reste
            if ($n instanceof DOMElement && $n->localName !== 'pPr' && $n !== ($runs[0] ?? null)) {
                $suppr[] = $n;
            }
        }
        foreach ($suppr ?? [] as $n) {
            $p->removeChild($n);
        }
        $r = $runs[0] ?? $p->appendChild($d->createElementNS(W_NS, 'w:r'));
        DocWord::changer_texte_run($r, $ligne);
        DocWord::sans_surlignage($r);
        if ($gras) {
            $rpr = $r->getElementsByTagNameNS(W_NS, 'rPr')->item(0) ?? $r->insertBefore($d->createElementNS(W_NS, 'w:rPr'), $r->firstChild);
            $rpr->appendChild($d->createElementNS(W_NS, 'w:b'));
        }
        $corps->insertBefore($p, $fin);
    };
    foreach ($t['destinataire'] as $i => $l) {
        $ajouter($droite, str_repeat("\t", 6) . $l, $i === 0);
    }
    $ajouter($vide, '');
    $ajouter($droite, str_repeat("\t", 6) . $t['date']);
    $ajouter($vide, '');
    $ajouter($texte, $t['objet'], true);
    $ajouter($vide, '');
    foreach ($t['corps'] as $l) {
        $ajouter($texte, $l);
        $ajouter($vide, '');
    }
    $ajouter($vide, '');
    foreach ($t['signature'] as $i => $l) {
        $ajouter($droite, str_repeat("\t", 6) . $l, $i === 1);
    }
    $doc->enregistrer($sortie);
}

/** Crée (ou recrée) la lettre confraternelle du prospect : rangée avec les lettres (Livrables), PDF par Microsoft ensuite. */
function confraternelle_generer(array $p, string $auteur): array
{
    $index = lettres_index();
    $ancienne = lettre_trouver($p['confraternelle']['lettre'] ?? null);
    $ident = $ancienne['id'] ?? uuid_hex();
    if (!is_dir(lettres_dossier())) {
        mkdir(lettres_dossier(), 0770, true);
    }
    lettre_mettre_de_cote($ident);
    confraternelle_docx(texte_confraternelle($p, $auteur), lettres_dossier() . "/$ident.docx");
    $v = prefill_prospect($p);
    $nom = trim(preg_replace('/[\\\\\/:*?"<>|]+/', ' ', "Lettre confraternelle - {$p['denomination']}"));
    $entree = ['id' => $ident, 'modele' => 'CONFRATERNELLE', 'libelle' => 'Lettre confraternelle', 'partenaire' => false, 'fichier' => "$nom.docx",
        'dossier' => ['source' => 'prospect', 'ref' => $p['id'], 'nom' => $p['denomination']], 'dossier_onedrive' => nom_dossier_client($v),
        'valeurs' => ['email' => $p['ancien']['email'] ?? ''], 'restantes' => [], 'pdf' => false, 'classement' => null,
        'le' => maintenant_minutes(), 'par' => $auteur, 'cree_le' => $ancienne['cree_le'] ?? maintenant_minutes()] + lettre_suivi_sharepoint($ancienne);
    $index = array_values(array_filter($index, fn($e) => $e['id'] !== $ident));
    $index[] = $entree;
    lettres_ecrire_index($index);
    return $entree;
}

// ---------- Archivage (rien n'est jamais supprimé, ni dans le CRM ni dans SharePoint) ----------
/** Avant de refaire une lettre : l'ancienne version (Word, PDF) va dans data/lettres/anciens/, rien n'est effacé. */
function lettre_mettre_de_cote(string $ident): void
{
    $quand = date('Ymd-His');
    foreach (['docx', 'pdf'] as $ext) {
        if ($p = lettre_chemin($ident, $ext)) {
            $dest = lettres_dossier() . "/anciens/$ident-$quand.$ext";
            if (!is_dir(dirname($dest))) {
                mkdir(dirname($dest), 0770, true);
            }
            if (!is_file($dest)) {
                rename($p, $dest);
            }
        }
    }
}

/** Lettre refaite : les fichiers déjà déposés dans SharePoint par l'ancienne version restent suivis (pour l'archivage). */
function lettre_suivi_sharepoint(?array $ancienne): array
{
    if (!$ancienne) {
        return [];
    }
    $anciens = $ancienne['classements'] ?? [];
    foreach ([$ancienne['classement'] ?? null, $ancienne['jse']['rangement'] ?? null] as $c) {
        if (is_array($c) && !empty($c['fichiers'])) {
            $anciens[] = $c;
        }
    }
    return array_filter(['classements' => $anciens, 'sp_archives' => $ancienne['sp_archives'] ?? null]);
}

/** Fichiers de la lettre déposés dans SharePoint : [[nom, dossier d'origine]] (classement du PDF, lettre signée rangée, anciennes versions). */
function lettre_fichiers_sharepoint(array $e): array
{
    $out = [];
    foreach (array_merge($e['classements'] ?? [], [$e['classement'] ?? null, $e['jse']['rangement'] ?? null]) as $c) {
        if (!is_array($c) || empty($c['dossier'])) {
            continue;
        }
        $dossier = SP_LETTRES . '/' . str_replace(' › ', '/', (string)$c['dossier']);
        foreach ($c['fichiers'] ?? [] as $nom) {
            $out[] = [(string)$nom, $dossier];
        }
    }
    return $out;
}

/** Ce que l'interface voit des fichiers SharePoint d'une lettre ou d'un onboarding archivé : où ils sont, ce qui reste à faire. */
function vue_archives_sp(?array $s): ?array
{
    if (!is_array($s)) {
        return null;
    }
    $f = $s['fichiers'] ?? [];
    $archives = array_values(array_filter($f, fn($x) => $x['ou'] === 'archives'));
    return ['a_faire' => !empty($s['a_faire']), 'erreur' => (string)($s['erreur'] ?? ''), 'archives' => count($archives),
        'dossier' => $archives[0]['archives'] ?? '', 'introuvables' => array_values(array_map(fn($x) => $x['nom'], array_filter($f, fn($x) => $x['ou'] === 'introuvable')))];
}

/** Modifie une lettre de l'index (à appeler sous verrou) ; $f reçoit la lettre et la rend modifiée. */
function lettre_modifier(string $id, callable $f): array
{
    $index = lettres_index();
    $trouvee = null;
    foreach ($index as &$e) {
        if ($e['id'] === $id) {
            $e = $f($e);
            $trouvee = $e;
        }
    }
    unset($e);
    if ($trouvee === null) {
        arret(404, 'Lettre introuvable.');
    }
    lettres_ecrire_index($index);
    return $trouvee;
}

/** Noms des fichiers remis en place sous un autre nom (« (2) ») : reportés dans le classement de la lettre. */
function lettre_renommer_classements(array $e, array $renommes): array
{
    if (!$renommes) {
        return $e;
    }
    $suivre = fn($c) => is_array($c) ? ['fichiers' => array_map(fn($n) => $renommes[$n] ?? $n, $c['fichiers'] ?? [])] + $c : $c;
    $e['classement'] = $suivre($e['classement'] ?? null);
    if (is_array($e['jse'] ?? null) && isset($e['jse']['rangement'])) {
        $e['jse']['rangement'] = $suivre($e['jse']['rangement']);
    }
    $e['classements'] = array_map($suivre, $e['classements'] ?? []);
    return $e;
}

// ---------- Pré-remplissage : tout ce que le CRM sait déjà du dossier ----------
/** Les interlocuteurs d'une fiche, pour la lettre : civilité, nom, e-mail, téléphone, rôle (libellé), fonction. */
function contacts_lettre(array $p): array
{
    $out = [];
    foreach ($p['contacts'] ?? [] as $c) {
        if (!is_array($c) || trim((string)(($c['nom'] ?? '') . ($c['prenom'] ?? ''))) === '') {
            continue;
        }
        $out[] = ['id' => (string)($c['id'] ?? ''), 'civilite' => (string)($c['civilite'] ?? ''), 'prenom' => (string)($c['prenom'] ?? ''),
            'nom' => (string)($c['nom'] ?? ''), 'email' => (string)($c['email'] ?? ''), 'telephone' => (string)(($c['telephone'] ?? '') ?: ($c['mobile'] ?? '')),
            'role' => (string)($c['role'] ?? ''), 'libelle_role' => LIBELLES_ROLE[$c['role'] ?? ''] ?? '', 'fonction' => (string)($c['fonction'] ?? '')];
    }
    return $out;
}

/** L'interlocuteur proposé pour la lettre et la signature : le représentant légal, sinon le déclarant, sinon le premier. */
function contact_par_defaut(array $contacts): ?array
{
    foreach (['REPRESENTANT_LEGAL', 'DECLARANT'] as $role) {
        foreach ($contacts as $c) {
            if (($c['role'] ?? '') === $role) {
                return $c;
            }
        }
    }
    return $contacts[0] ?? null;
}

function prefill_prospect(array $p): array
{
    $contacts = contacts_lettre($p);
    $contact = contact_par_defaut($contacts) ?? [];
    $t = type_prospect($p);
    $v = ['source' => 'prospect', 'ref' => $p['id'], 'type' => $t, 'denomination' => $t === 'SOCIETE' ? ($p['denomination'] ?? '') : '',
        'forme' => ($p['forme'] ?? '') ?: ($p['forme_envisagee'] ?? ''), 'siren' => $p['siren'] ?? '', 'civilite' => $contact['civilite'] ?? '',
        'prenom' => $contact['prenom'] ?? '', 'nom' => $contact['nom'] ?? '', 'email' => $contact['email'] ?? '',
        'contacts' => $contacts, 'contact_id' => $contact['id'] ?? '',
        'responsable' => $p['responsable'] ?? '', 'nb_personnes' => $p['nb_personnes'] ?? '', 'nb_biens' => $p['nb_biens'] ?? '',
        'partenaire' => !empty($p['partenaire']), 'regime' => $p['regime'] ?? '', 'en_creation' => !empty($p['en_creation']), 'modeles_suggeres' => []];
    foreach (['adresse', 'cp', 'ville'] as $k) {  // siège repris du registre à la création
        if (($p[$k] ?? '') !== '') {
            $v[$k] = $p[$k];
        }
    }
    if (($contact['fonction'] ?? '') !== '') {
        $v['qualite'] = $contact['fonction'];
    }

    if ($t === 'PARTICULIER' && $v['prenom'] === '' && $v['nom'] === '') {
        $v['nom'] = $p['denomination'] ?? '';
    }
    foreach ($p['missions'] ?? [] as $m) {
        $code = MISSION_VERS_MODELE[$m] ?? null;
        if ($code && !in_array($code, $v['modeles_suggeres'], true) && in_array($v['type'], MODELES_LETTRE[$code][2], true)) {
            $v['modeles_suggeres'][] = $code;
        }
    }
    if (($p['regime'] ?? '') === 'LMNP' && !in_array('LMNP', $v['modeles_suggeres'], true)) {
        $v['modeles_suggeres'][] = 'LMNP';
    }
    // Gain potentiel saisi : la première ligne récurrente (sans remise de préférence) devient le forfait tenue et fiscal, avec sa
    // périodicité ; toutes les autres lignes arrivent telles quelles dans les prestations (libellé, montant, unité, remise).
    $lignes = array_values(array_filter($p['honoraires']['lignes'] ?? [], fn($l) => (float)($l['montant'] ?? 0) > 0));
    $recurrente = fn($l) => in_array($l['unite'] ?? '', ['mois', 'trimestre', 'an'], true);
    $principale = null;
    foreach ([fn($l) => $recurrente($l) && remise_ligne($l) == 0.0, $recurrente] as $critere) {
        foreach ($lignes as $i => $l) {
            if ($principale === null && $critere($l)) {
                $principale = $i;
            }
        }
    }
    $v['prestations'] = [];
    foreach ($lignes as $i => $l) {
        $ligne = ['libelle' => trim((string)($l['libelle'] ?? '')), 'precision' => '', 'montant' => nombre_texte((float)$l['montant']),
            'unite' => ($l['unite'] ?? '') ?: 'forfait', 'remise' => remise_ligne($l)];
        if ($i === $principale) {
            $v['forfait_mensuel'] = nombre_texte(montant_remise($l));
            $v['unite_tenue'] = $l['unite'];
            $v['ligne_forfait'] = $ligne;  // pour les lettres sans forfait tenue et fiscal : l'interface la remet en prestation
        } else {
            $v['prestations'][] = $ligne;
        }
    }
    return $v;
}

function prefill_client(array $c): array
{
    $parts = explode(' ', (string)($c['contact'] ?? ''), 2);
    $t = ['SOCIETE' => 'SOCIETE', 'EI' => 'EI', 'LMNP' => 'EI', 'PARTICULIER' => 'PARTICULIER'][$c['type'] ?? ''] ?? 'SOCIETE';
    return ['source' => 'client', 'ref' => $c['id'], 'type' => $t, 'denomination' => $t === 'SOCIETE' ? ($c['nom'] ?? '') : '',
        'forme' => $c['forme'] ?? '', 'siren' => $c['siren'] ?? '', 'civilite' => '', 'prenom' => $parts[0] ?? '', 'nom' => $parts[1] ?? '',
        'email' => $c['email'] ?? '', 'adresse' => mb_convert_case((string)($c['adresse'] ?? ''), MB_CASE_TITLE), 'cp' => $c['cp'] ?? '',
        'ville' => $c['ville'] ?? '', 'activite' => mb_strtolower((string)($c['activite'] ?? '')), 'responsable' => $c['collaborateur'] ?? '',
        'qualite' => $c['qualite'] ?? '', 'regime' => ($c['type'] ?? '') === 'LMNP' ? 'LMNP' : '',
        'modeles_suggeres' => ($c['type'] ?? '') === 'LMNP' ? ['LMNP'] : []];
}

/** Adresse du siège, forme et dirigeant, depuis le répertoire officiel (SIREN). */
function prefill_repertoire(string $siren): array
{
    $e = entreprises_fiche($siren);
    if (!$e) {
        return [];
    }
    $s = $e['siege'] ?? [];
    $voie = implode(' ', array_filter([$s['numero_voie'] ?? '', $s['indice_repetition'] ?? '', $s['type_voie'] ?? '', $s['libelle_voie'] ?? '']));
    $d = $e['dirigeants'][0] ?? [];
    return ['adresse' => mb_convert_case($voie, MB_CASE_TITLE), 'cp' => $s['code_postal'] ?? '', 'ville' => $s['libelle_commune'] ?? '',
        'forme' => FORMES_JURIDIQUES[(string)($e['nature_juridique'] ?? '')] ?? '', 'qualite' => $d['qualite'] ?? '',
        'dirigeant_prenom' => mb_convert_case(explode(' ', (string)($d['prenoms'] ?? ''))[0], MB_CASE_TITLE), 'dirigeant_nom' => $d['nom'] ?? ''];
}
