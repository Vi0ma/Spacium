$ErrorActionPreference='Stop'
$settings=ConvertFrom-StringData(Get-Content .env -Raw)
$operator=$settings.POSTGRES_USER;if(-not $operator){$operator='spacium'}
$database=$settings.POSTGRES_DB;if(-not $database){$database='spacium'}
$stamp=Get-Date -Format yyyyMMddHHmmss
$dump=".local/backups/post-m51-$stamp.dump"
$zip=".local/backups/post-m51-assets-$stamp.zip"
$verifyDb="spacium_m51_final_$stamp"
if($verifyDb -eq $database){throw 'Unsafe restore target'}
& docker compose exec -T postgres pg_dump -U $operator -d $database -Fc -f /tmp/spacium-post-m51.dump
if($LASTEXITCODE){throw 'Database dump failed'}
& docker compose cp postgres:/tmp/spacium-post-m51.dump $dump
if($LASTEXITCODE){throw 'Backup copy failed'}
& docker compose exec -T postgres createdb -U $operator $verifyDb
if($LASTEXITCODE){throw 'Separate verification database could not be created'}
& docker compose exec -T postgres pg_restore --exit-on-error -U $operator -d $verifyDb /tmp/spacium-post-m51.dump
if($LASTEXITCODE){throw 'Backup restore verification failed'}
Compress-Archive -LiteralPath .local/assets/furniture -DestinationPath $zip
$extract=".local/backups/assets-verify-$stamp"
Expand-Archive -LiteralPath $zip -DestinationPath $extract
$root=(Resolve-Path .local/assets/furniture).Path
$files=@(Get-ChildItem -LiteralPath $root -Recurse -File)
foreach($file in $files){$relative=$file.FullName.Substring($root.Length+1);$restored=Join-Path (Join-Path $extract furniture) $relative;if((Get-FileHash -LiteralPath $file.FullName).Hash -ne (Get-FileHash -LiteralPath $restored).Hash){throw 'Restored asset hash differs'}}
$rls=& docker compose exec -T postgres psql -X -A -t -U $operator -d $verifyDb -c "SELECT count(*) FROM pg_class WHERE relnamespace='public'::regnamespace AND relname IN ('projects','library_items','shape_templates','audit_events','organizations','organization_memberships','furniture_assets') AND relrowsecurity AND relforcerowsecurity"
if($LASTEXITCODE -or ([string]$rls).Trim() -ne '7'){throw 'Restored RLS verification failed'}
@{dump=$dump;dumpSha256=(Get-FileHash -LiteralPath $dump).Hash;assetZip=$zip;assetZipSha256=(Get-FileHash -LiteralPath $zip).Hash;restoredDatabase=$verifyDb;restoredAssetFiles=$files.Count;restoredProtectedTables=7}|ConvertTo-Json|Set-Content .local/m51/final-backup.json
Get-Content .local/m51/final-backup.json
