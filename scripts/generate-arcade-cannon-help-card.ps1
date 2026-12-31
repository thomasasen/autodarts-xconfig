param(
  [Parameter(Mandatory=$true)][string]$Screenshot,
  [Parameter(Mandatory=$true)][string]$Output
)
# A layout of the actual 1920x1080 R5 fixture capture, not a reconstruction
# of its controls. The shown 192.168.1.50 is the fixture example address.
Add-Type -AssemblyName System.Drawing
$source=[System.Drawing.Image]::FromFile((Resolve-Path -LiteralPath $Screenshot))
if($source.Width -ne 1920 -or $source.Height -ne 1080){throw "Expected actual 1920x1080 Cannon lobby screenshot"}
$bitmap=[System.Drawing.Bitmap]::new(1920,1080,[System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
$g=[System.Drawing.Graphics]::FromImage($bitmap)
$g.SmoothingMode=[System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.TextRenderingHint=[System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
function Color($hex){[System.Drawing.ColorTranslator]::FromHtml($hex)}
function Fill($hex,$x,$y,$w,$h){$b=[System.Drawing.SolidBrush]::new((Color $hex));try{$g.FillRectangle($b,$x,$y,$w,$h)}finally{$b.Dispose()}}
function Text($value,$hex,$size,$bold,$x,$y){$style=if($bold){[System.Drawing.FontStyle]::Bold}else{[System.Drawing.FontStyle]::Regular};$f=[System.Drawing.Font]::new('Segoe UI',$size,$style,[System.Drawing.GraphicsUnit]::Pixel);$b=[System.Drawing.SolidBrush]::new((Color $hex));try{$g.DrawString($value,$f,$b,[single]$x,[single]$y)}finally{$f.Dispose();$b.Dispose()}}
function Circle($n,$x,$y,$radius=25){$b=[System.Drawing.SolidBrush]::new((Color '#FFDB24'));$p=[System.Drawing.Pen]::new((Color '#0C222E'),3);try{$g.FillEllipse($b,$x-$radius,$y-$radius,$radius*2,$radius*2);$g.DrawEllipse($p,$x-$radius,$y-$radius,$radius*2,$radius*2);Text ([string]$n) '#102331' 29 $true ($x-10) ($y-20)}finally{$b.Dispose();$p.Dispose()}}
function Marker($n,$x,$y,$tx,$ty){$p=[System.Drawing.Pen]::new((Color '#FFDB24'),4);try{$g.DrawLine($p,$x,$y,$tx,$ty);$g.DrawEllipse($p,$tx-7,$ty-7,14,14)}finally{$p.Dispose()};Circle $n $x $y 25}
try{
 $g.Clear((Color '#102331'));Fill '#FFDB24' 0 0 1920 12
 Text 'CANNON CLASH / SPIELERERKLÄRUNG' '#19D4E5' 31 $true 66 44
 Text '01 / 02' '#FFDB24' 31 $true 1670 44
 Text 'In drei Schritten zum Spiel' '#FFFFFF' 57 $true 66 103
 Fill '#19D4E5' 60 193 1130 638;Fill '#0C1928' 64 197 1122 630
 # Crop surrounds each of the three numbered sections, preserving the original pixels.
 $src=[System.Drawing.Rectangle]::new(430,307,1060,640)
 $dst=[System.Drawing.Rectangle]::new(103,197,1043,630)
 $g.DrawImage($source,$dst,$src,[System.Drawing.GraphicsUnit]::Pixel)
 # 1: Team roster heading; 2: rules/duration row; 3: actual Board start control.
 Marker 1 124 257 328 257
 Marker 2 124 520 310 520
 Marker 3 1116 695 803 695
 $boxes=@(
  @{Y=197;N=1;Title='Spieler und Teams';Lines=@('2 bis 8 Personen, Mensch oder Bot.','Die beiden Teams müssen gleich','groß sein.')},
  @{Y=410;N=2;Title='Regeln und Dauer';Lines=@('Classic: Sofort-KO oder Fair.','Taktik benötigt Fair. Dauer wählen.','Niveau und Aufnahmedauer: Erweitert.')},
  @{Y=624;N=3;Title='Start auswählen';Lines=@('Private LAN-IP eintragen und','„Am Dartboard starten“ wählen.','Ohne Board ausprobieren oder','3 Darts ohne Wertung üben.')}
 )
 foreach($b in $boxes){Fill '#173444' 1221 $b.Y 638 $(if($b.N -eq 3){214}else{199});Circle $b.N 1276 ($b.Y+55) 30;Text $b.Title '#FFFFFF' 33 $true 1321 ($b.Y+20);$yy=$b.Y+76;foreach($line in $b.Lines){Text $line '#BBD3DF' 25 $false 1321 $yy;$yy+=32}}
 Text 'Beispieladresse 192.168.1.50 · Verbindung wird erst beim Start geprüft.' '#BBD3DF' 25 $false 66 846
 Fill '#19D4E5' 60 917 1800 4
 Text 'MERKE: Drei Darts pro Aufnahme – Punkte beschädigen die gegnerische Burg.' '#FFDB24' 37 $true 67 946
 Text 'Originale aktuelle Kandidaten-Spielansicht · Testfixture · kein physischer Boardtest' '#BBD3DF' 20 $false 67 1038
 $bitmap.Save($Output,[System.Drawing.Imaging.ImageFormat]::Png)
}finally{$g.Dispose();$bitmap.Dispose();$source.Dispose()}
