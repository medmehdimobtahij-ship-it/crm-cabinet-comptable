<?php
/**
 * Restaure une lettre de mission depuis une sauvegarde (copie de data/ ou de data/lettres/), en état « archivée » :
 *   php outils/restaurer_lettre.php <dossier_sauvegarde> <id>
 * L'entrée de l'index est réinsérée et ses fichiers (<id>.docx, .pdf, .signe.pdf, .preuve.pdf) copiés dans data/lettres/.
 * Rien n'est écrasé : une lettre déjà présente (même id) est refusée, un fichier déjà là est laissé tel quel.
 * La lettre apparaît dans Lettres de mission › Archivées ; « Désarchiver » la remet en cours. Ses fichiers SharePoint éventuels
 * sont à ranger dans les archives par le bouton « Déplacer dans SharePoint » (ils n'ont jamais été supprimés).
 * En ligne : CRM_DATA désigne le dossier data/ de l'hébergement (par défaut, data/ à côté de src/).
 */
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    exit;
}
require dirname(__DIR__) . '/src/noyau.php';

const EXTENSIONS_LETTRE = ['docx', 'pdf', 'signe.pdf', 'preuve.pdf'];

function sortir(int $code, string $texte): never
{
    fwrite($code === 0 ? STDOUT : STDERR, $texte . "\n");
    exit($code);
}

[, $sauvegarde, $id] = $argv + [null, '', ''];
if ($sauvegarde === '' || !preg_match('/^[0-9a-f]{32}$/', (string)$id)) {
    sortir(2, 'Usage : php outils/restaurer_lettre.php <dossier_sauvegarde> <id de la lettre (32 caractères)>');
}
$source = is_file("$sauvegarde/lettres/index.json") ? "$sauvegarde/lettres" : (is_file("$sauvegarde/index.json") ? $sauvegarde : null);
if ($source === null) {
    sortir(1, "Pas d'index des lettres dans $sauvegarde (ni lettres/index.json, ni index.json).");
}
$entree = null;
foreach (lire_json("$source/index.json", []) as $e) {
    if (($e['id'] ?? '') === $id) {
        $entree = $e;
    }
}
if ($entree === null) {
    sortir(1, "Lettre $id absente de la sauvegarde.");
}
$dest = chemin_data('lettres');
$resultat = sous_verrou(function () use ($entree, $id, $source, $dest) {
    $index = lire_json("$dest/index.json", []);
    foreach ($index as $e) {
        if (($e['id'] ?? '') === $id) {
            return null;
        }
    }
    if (!is_dir($dest)) {
        mkdir($dest, 0770, true);
    }
    $copies = $gardes = [];
    foreach (EXTENSIONS_LETTRE as $ext) {
        $f = "$source/$id.$ext";
        if (!is_file($f)) {
            continue;
        }
        if (is_file("$dest/$id.$ext")) {
            $gardes[] = "$id.$ext";  // jamais d'écrasement
        } elseif (copy($f, "$dest/$id.$ext")) {
            $copies[] = "$id.$ext";
        }
    }
    $maintenant = maintenant_minutes();
    $a_ranger = array_filter([$entree['classement'] ?? null, $entree['jse']['rangement'] ?? null], fn($c) => is_array($c) && !empty($c['fichiers']));
    unset($entree['archivee']);
    $entree['archivee'] = ['le' => $maintenant, 'par' => 'Restauration', 'avant' => ['jse' => $entree['jse']['etat'] ?? null],
        'restauree' => ['le' => $maintenant, 'depuis' => basename(dirname($source . '/x'))]];
    if ($a_ranger) {
        $entree['sp_archives'] = ['fichiers' => $entree['sp_archives']['fichiers'] ?? [], 'a_faire' => true,
            'erreur' => 'Lettre restaurée : ses fichiers SharePoint sont encore à leur place d’origine.', 'le' => $maintenant];
    }
    $index[] = $entree;
    ecrire_json("$dest/index.json", array_values($index));
    return [$copies, $gardes];
});
if ($resultat === null) {
    sortir(1, "La lettre $id existe déjà dans le CRM : rien n'a été modifié.");
}
[$copies, $gardes] = $resultat;
sortir(0, "Lettre « " . ($entree['libelle'] ?? '') . ' – ' . ($entree['dossier']['nom'] ?? '') . " » restaurée (archivée).\n"
    . '  Fichiers copiés : ' . ($copies ? implode(', ', $copies) : 'aucun') . "\n"
    . ($gardes ? '  Déjà présents, laissés tels quels : ' . implode(', ', $gardes) . "\n" : ''));
