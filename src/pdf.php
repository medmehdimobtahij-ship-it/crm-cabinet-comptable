<?php
/**
 * PDF simple sans bibliothèque (écrit pour ce projet) : pages A4, texte Helvetica / Helvetica-Bold (polices
 * standard, accents et € en WinAnsiEncoding), rectangles pleins et traits. Coordonnées en points depuis le HAUT de la page.
 * Sert au récapitulatif des réponses du questionnaire d'onboarding, rangé dans SharePoint avec les pièces.
 */
declare(strict_types=1);

final class PdfSimple
{
    public const LARGEUR = 595.28;
    public const HAUTEUR = 841.89;
    // Largeurs (millièmes de la taille) des caractères 32 à 126, d'après les métriques Adobe des polices standard
    private const L_NORMAL = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556,
        556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667,
        611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
        556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
    private const L_GRAS = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556,
        556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667,
        611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
        611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];

    private array $pages = [];
    private int $courante = -1;

    public function page(): void
    {
        $this->pages[] = '';
        $this->courante = count($this->pages) - 1;
    }

    public function nombre_pages(): int
    {
        return count($this->pages);
    }

    /** Écrit sur la page $n (0 = première) au lieu de la page courante : pieds de page « 1/3 » une fois tout écrit. */
    public function sur_page(int $n): void
    {
        $this->courante = $n;
    }

    private static function cp1252(string $s): string
    {
        $t = @mb_convert_encoding(str_replace(["\u{a0}", "\u{202f}", '’'], [' ', ' ', "'"], $s), 'Windows-1252', 'UTF-8');
        return is_string($t) ? $t : sans_accents($s);
    }

    public function largeur(string $texte, float $taille, bool $gras = false): float
    {
        $table = $gras ? self::L_GRAS : self::L_NORMAL;
        $total = 0;
        foreach (str_split(self::cp1252($texte)) as $c) {
            $o = ord($c);
            if ($o >= 32 && $o <= 126) {
                $total += $table[$o - 32];
            } else {  // lettres accentuées : largeur de la lettre de base ; € et autres : largeur d'un chiffre
                $base = sans_accents((string)mb_convert_encoding($c, 'UTF-8', 'Windows-1252'));
                $total += ($base !== '' && ord($base[0]) >= 32 && ord($base[0]) <= 126) ? $table[ord($base[0]) - 32] : 556;
            }
        }
        return $total * $taille / 1000;
    }

    private static function couleur(array $rvb): string
    {
        return implode(' ', array_map(fn($v) => sprintf('%.3F', $v / 255), $rvb));
    }

    /** Texte ; $aligne : « g » (x = début), « d » (x = fin), « c » (x = milieu). */
    public function texte(float $x, float $y, string $texte, float $taille = 9, bool $gras = false, string $aligne = 'g', array $rvb = [30, 30, 30]): void
    {
        if ($aligne !== 'g') {
            $l = $this->largeur($texte, $taille, $gras);
            $x -= $aligne === 'd' ? $l : $l / 2;
        }
        $t = strtr(self::cp1252($texte), ['\\' => '\\\\', '(' => '\\(', ')' => '\\)', "\r" => '', "\n" => ' ']);
        $this->pages[$this->courante] .= sprintf("BT %s rg /%s %.2F Tf %.2F %.2F Td (%s) Tj ET\n", self::couleur($rvb), $gras ? 'F2' : 'F1', $taille,
            $x, self::HAUTEUR - $y, $t);
    }

    public function rectangle(float $x, float $y, float $l, float $h, array $rvb): void
    {
        $this->pages[$this->courante] .= sprintf("%s rg %.2F %.2F %.2F %.2F re f\n", self::couleur($rvb), $x, self::HAUTEUR - $y - $h, $l, $h);
    }

    public function trait(float $x1, float $y1, float $x2, float $y2, array $rvb = [200, 200, 200], float $epaisseur = 0.5): void
    {
        $this->pages[$this->courante] .= sprintf("%s RG %.2F w %.2F %.2F m %.2F %.2F l S\n", self::couleur($rvb), $epaisseur, $x1, self::HAUTEUR - $y1,
            $x2, self::HAUTEUR - $y2);
    }

    /** Le fichier PDF. */
    public function sortie(string $titre = ''): string
    {
        $objets = [];
        $objets[1] = '<< /Type /Catalog /Pages 2 0 R >>';
        $objets[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
        $objets[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
        $objets[5] = '<< /Producer (CRM Cabinet)' . ($titre !== '' ? ' /Title (' . strtr(self::cp1252($titre), ['\\' => '\\\\', '(' => '\\(', ')' => '\\)']) . ')' : '')
            . ' /CreationDate (D:' . date('YmdHis') . ') >>';
        $kids = [];
        $n = 6;
        foreach ($this->pages as $contenu) {
            $zlib = function_exists('gzcompress');  // compressé si l'hébergement le permet
            $flux = $zlib ? gzcompress($contenu) : $contenu;
            $objets[$n] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' . self::LARGEUR . ' ' . self::HAUTEUR . '] '
                . '/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' . ($n + 1) . ' 0 R >>';
            $objets[$n + 1] = '<< /Length ' . strlen($flux) . ($zlib ? ' /Filter /FlateDecode' : '') . " >>\nstream\n$flux\nendstream";
            $kids[] = "$n 0 R";
            $n += 2;
        }
        $objets[2] = '<< /Type /Pages /Kids [' . implode(' ', $kids) . '] /Count ' . count($kids) . ' >>';
        ksort($objets);
        $pdf = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
        $positions = [];
        foreach ($objets as $i => $o) {
            $positions[$i] = strlen($pdf);
            $pdf .= "$i 0 obj\n$o\nendobj\n";
        }
        $xref = strlen($pdf);
        $total = max(array_keys($objets)) + 1;
        $pdf .= "xref\n0 $total\n0000000000 65535 f \n";
        for ($i = 1; $i < $total; $i++) {
            $pdf .= sprintf("%010d 00000 n \n", $positions[$i] ?? 0);
        }
        return $pdf . "trailer\n<< /Size $total /Root 1 0 R /Info 5 0 R >>\nstartxref\n$xref\n%%EOF\n";
    }
}
