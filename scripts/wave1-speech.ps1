param([Parameter(Mandatory = $true)][string]$Scratch)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$speaker = [System.Speech.Synthesis.SpeechSynthesizer]::new()
try {
  $voices = @($speaker.GetInstalledVoices() | Where-Object {
    $_.Enabled -and $_.VoiceInfo.Culture.TwoLetterISOLanguageName -eq 'en'
  } | Sort-Object { $_.VoiceInfo.Name })
  if (!$voices.Count) { throw 'Install an English Windows desktop speech voice.' }
  $format = [System.Speech.AudioFormat.SpeechAudioFormatInfo]::new(22050, 'Sixteen', 'Mono')
  $jobs = Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $Scratch 'jobs.json') | ConvertFrom-Json
  $counts = @{}
  for ($i = 0; $i -lt $jobs.Count; $i++) {
    $job = $jobs[$i]
    $roles = @($job.turns | ForEach-Object { $_[0] } | Select-Object -Unique)
    $frames = @()
    $recording = [IO.File]::Create((Join-Path $Scratch "$i.pcm"))
    try {
      foreach ($turn in $job.turns) {
        $role = [array]::IndexOf($roles, $turn[0])
        $voice = $voices[$role % $voices.Count].VoiceInfo
        $speaker.SelectVoice($voice.Name)
        $speaker.Rate = if ($null -ne $job.rate) { [int]$job.rate } elseif ($role -eq 0) { -1 } else { 0 }
        $part = [IO.MemoryStream]::new()
        try {
          $speaker.SetOutputToAudioStream($part, $format)
          if ($job.phonemes) {
            $text = [Security.SecurityElement]::Escape($turn[1])
            $speaker.SpeakSsml(('<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="{0}"><phoneme alphabet="ipa" ph="{1}">{2}</phoneme></speak>' -f $voice.Culture.Name, $job.phonemes, $text))
          } elseif ($voices.Count -eq 1 -and $role -gt 0) {
            $text = [Security.SecurityElement]::Escape($turn[1])
            $speaker.SpeakSsml(('<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="{0}"><prosody pitch="-12%">{1}</prosody></speak>' -f $voice.Culture.Name, $text))
          } else {
            $speaker.Speak([string]$turn[1])
          }
          $speaker.SetOutputToNull()
          if ($part.Length -lt 8000 -or $part.Length % 2) { throw "Invalid PCM at $($job.url)" }
          $part.Position = 0
          $part.CopyTo($recording)
          # Keep the inter-turn pause in the measured PCM timeline.
          $pause = if ($job.id) { 5292 } else { 0 }
          if ($pause) { $recording.Write([byte[]]::new(2 * $pause), 0, 2 * $pause) }
          $frames += [int]($part.Length / 2 + $pause)
        } finally {
          $part.Dispose()
        }
      }
    } finally {
      $recording.Dispose()
    }
    $counts["$i"] = $frames
  }
  [IO.File]::WriteAllText((Join-Path $Scratch 'frames.json'), (ConvertTo-Json $counts -Depth 4 -Compress))
} finally {
  $speaker.Dispose()
}
