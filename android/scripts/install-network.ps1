# Install Remont Service Home on a TV box over the local network.
# Usage: .\install-network.ps1 -Ip 192.168.0.10 -Apk .\remont-service-home.apk
param(
    [Parameter(Mandatory = $true)][string]$Ip,
    [Parameter(Mandatory = $true)][string]$Apk
)
adb connect "${Ip}:5555"
adb -s "${Ip}:5555" install -r $Apk
Write-Host "If Android asks for a home screen, choose Remont Service Home and Always."
