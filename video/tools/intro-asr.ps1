# Transcribes wav files with Windows' built-in speech recognizer (no download, runs locally).
# For each file: free dictation (to catch mispronunciations) and, when -Expect is given, the
# expected sentence as a fixed grammar (for word timings).  Prints one JSON object per file.
#
#   powershell -File video/tools/intro-asr.ps1 -Dir <folder> -Pattern "a_*.wav" [-Expect "i wonder what to make for dinner"]
param(
  [string]$Dir,
  [string]$Pattern = "*.wav",
  [string]$Expect = ""
)
Add-Type -AssemblyName System.Speech
$culture = New-Object System.Globalization.CultureInfo("en-US")

function Recognize($path, $grammar) {
  $eng = New-Object System.Speech.Recognition.SpeechRecognitionEngine($culture)
  $eng.LoadGrammar($grammar)
  $eng.SetInputToWaveFile($path)
  $eng.InitialSilenceTimeout = [TimeSpan]::FromSeconds(5)
  $eng.EndSilenceTimeout = [TimeSpan]::FromSeconds(1.5)
  $eng.EndSilenceTimeoutAmbiguous = [TimeSpan]::FromSeconds(1.5)
  $words = @(); $texts = @(); $conf = @()
  while ($true) {
    # At the end of the file Recognize() throws instead of returning null.
    $r = $null
    try { $r = $eng.Recognize() } catch { break }
    if ($r -eq $null) { break }
    $texts += $r.Text; $conf += $r.Confidence
    foreach ($w in $r.Words) {
      $a = $r.GetAudioForWordRange($w, $w)
      $words += [pscustomobject]@{ w = $w.Text; t0 = $a.AudioPosition.TotalSeconds; dur = $a.Duration.TotalSeconds; c = [math]::Round($w.Confidence, 3) }
    }
  }
  $eng.Dispose()
  return [pscustomobject]@{ text = ($texts -join " | "); conf = $conf; words = $words }
}

foreach ($f in (Get-ChildItem -Path $Dir -Filter $Pattern | Sort-Object Name | ForEach-Object { $_.FullName })) {
  $tmp = [System.IO.Path]::GetTempFileName() + ".wav"
  & ffmpeg -v error -y -i $f -ar 16000 -ac 1 -c:a pcm_s16le $tmp
  $dict = Recognize $tmp (New-Object System.Speech.Recognition.DictationGrammar)
  $out = [ordered]@{ file = [System.IO.Path]::GetFileName($f); dictation = $dict.text; dict_conf = $dict.conf }
  if ($Expect) {
    $g = New-Object System.Speech.Recognition.Grammar((New-Object System.Speech.Recognition.GrammarBuilder($Expect)))
    $fixed = Recognize $tmp $g
    $out.fixed_conf = $fixed.conf
    $out.words = $fixed.words
  }
  Remove-Item $tmp
  $out | ConvertTo-Json -Compress -Depth 5
}
