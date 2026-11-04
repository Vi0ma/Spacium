param([string]$BackupDatabase='spacium_m51_backup_verify')
$ErrorActionPreference='Stop'
$settings=ConvertFrom-StringData(Get-Content .env -Raw)
$operator=$settings.POSTGRES_USER;if(-not $operator){$operator='spacium'}
$liveDb=$settings.POSTGRES_DB;if(-not $liveDb){$liveDb='spacium'}
if($BackupDatabase -eq $liveDb){throw 'Verification source must be a separate restored database'}
$tables=@('projects','library_items','shape_templates','users','organizations','organization_memberships')
$results=@()
foreach($table in $tables){
 $query="SELECT id::text || '|' || md5(row_to_json(t)::text) FROM $table t ORDER BY id"
 $before=@(& docker compose exec -T postgres psql -X -A -t -U $operator -d $BackupDatabase -c $query);if($LASTEXITCODE){throw 'Backup query failed'}
 $after=@(& docker compose exec -T postgres psql -X -A -t -U $operator -d $liveDb -c $query);if($LASTEXITCODE){throw 'Live query failed'}
 $set=[System.Collections.Generic.HashSet[string]]::new();$after|ForEach-Object{[void]$set.Add($_)}
 $changed=@($before|Where-Object{$_ -and -not $set.Contains($_)})
 $results+=@{table=$table;originalRows=@($before|Where-Object{$_}).Count;currentRows=@($after|Where-Object{$_}).Count;missingOrChanged=$changed.Count}
}
$results|ConvertTo-Json|Set-Content .local/m51/original-data-verification.json
$results|Format-Table
if(@($results|Where-Object{$_.missingOrChanged}).Count){throw 'Original data differs; investigate before delivery'}
