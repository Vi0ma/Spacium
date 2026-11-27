$ErrorActionPreference='Stop'
$base='C:\Users\ZainabCore\Desktop\spacium\cahier de charges\SPACIUM_Cahier_des_Charges_Avec_Diagrammes'
$word=$null
$document=$null
try {
 $word=New-Object -ComObject Word.Application
 $word.Visible=$false
 $word.DisplayAlerts=0
 $document=$word.Documents.Open($base+'.docx',$false,$false)
 $document.Fields.Update() | Out-Null
 $document.Repaginate()
 $document.Save()
 $document.ExportAsFixedFormat($base+'.pdf',17)
 Write-Output ('Pages : '+$document.ComputeStatistics(2))
} finally {
 if ($null -ne $document) {$document.Close(0);[void][Runtime.InteropServices.Marshal]::ReleaseComObject($document)}
 if ($null -ne $word) {$word.Quit();[void][Runtime.InteropServices.Marshal]::ReleaseComObject($word)}
}
