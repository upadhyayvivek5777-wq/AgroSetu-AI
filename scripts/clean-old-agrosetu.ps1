# AgroSetu purani window/port khud saaf karo.
# Sirf AgroSetu backend (server.js) ya frontend (vite) wala node band hoga.
# Dusra program port par ho to use band nahi karega, saaf message dega.
$ports = @(5000, 5173)

foreach ($port in $ports) {
  $conns = @(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
  $pids = @($conns | Select-Object -ExpandProperty OwningProcess -Unique | Where-Object { $_ -gt 0 })
  foreach ($procId in $pids) {
    $proc = Get-Process -Id $procId -ErrorAction SilentlyContinue
    if (-not $proc) { continue }
    $wmi = Get-CimInstance Win32_Process -Filter "ProcessId=$procId" -ErrorAction SilentlyContinue
    $cmd = ""
    $parentId = 0
    if ($wmi) { $cmd = [string]$wmi.CommandLine; $parentId = [int]$wmi.ParentProcessId }
    $isAgroSetu = ($proc.ProcessName -eq "node") -and ($cmd -match "server\.js|vite|AgroSetu|frontend|backend")
    if (-not $isAgroSetu) {
      Write-Host "Port $port par dusra program chal raha hai: $($proc.ProcessName) (PID $procId)."
      Write-Host "Use pehle band karo, fir START-AgroSetu.bat dobara chalao."
      exit 2
    }
    Write-Host "Purani AgroSetu window band kar raha hoon (port $port)..."
    Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
    if ($parentId -gt 0) {
      $parent = Get-CimInstance Win32_Process -Filter "ProcessId=$parentId" -ErrorAction SilentlyContinue
      if ($parent -and $parent.Name -eq "cmd.exe" -and ([string]$parent.CommandLine -match "AgroSetu|backend|frontend|npm")) {
        Stop-Process -Id $parentId -Force -ErrorAction SilentlyContinue
      }
    }
  }
}

# Port khaali hone ka wait karo (10 second tak).
for ($i = 0; $i -lt 20; $i++) {
  $busy = @()
  foreach ($port in $ports) {
    $busy += @(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
  }
  if ($busy.Count -eq 0) {
    Write-Host "Purani window saaf ho gayi. Port 5000 aur 5173 khaali hain."
    exit 0
  }
  Start-Sleep -Milliseconds 500
}
Write-Host "Purani window band nahi hui. Saari kaali window band karke dobara chalao."
exit 3
