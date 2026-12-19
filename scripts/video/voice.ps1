param([string]$Folder)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$voice = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
    $english = $voice.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.Name -like 'en-*' }
    $name = ($english | Select-Object -First 1).VoiceInfo.Name
    if (!$name) { Write-Output "No local English voice"; exit 0 }
    $voice.SelectVoice($name)
    $format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(22050, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
    $lines = Get-Content -Raw -Encoding UTF8 (Join-Path $Folder 'lines.json') | ConvertFrom-Json
    foreach ($line in $lines) {
        $voice.Rate = $line.rate
        $voice.SetOutputToWaveFile((Join-Path $Folder $line.file), $format)
        $voice.Speak($line.text)
        $voice.SetOutputToNull()
    }
    Write-Output $name
} finally {
    $voice.Dispose()
}
