$ErrorActionPreference = 'Stop'

$sourceUrl = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/CSV'
$outputPath = Join-Path (Split-Path $PSScriptRoot -Parent) 'elements-data.js'
$namesPath = Join-Path $PSScriptRoot 'element-names-pt.txt'
$portugueseNames = @(Get-Content -LiteralPath $namesPath -Encoding UTF8 | Where-Object { $_.Trim() })
if ($portugueseNames.Count -ne 118) {
  throw "A lista em português contém $($portugueseNames.Count) nomes; eram esperados 118."
}

$categoryKeys = @{
  'Nonmetal' = 'nonmetal'
  'Noble gas' = 'noble-gas'
  'Alkali metal' = 'alkali-metal'
  'Alkaline earth metal' = 'alkaline-earth-metal'
  'Metalloid' = 'metalloid'
  'Halogen' = 'halogen'
  'Transition metal' = 'transition-metal'
  'Post-transition metal' = 'post-transition-metal'
  'Lanthanide' = 'lanthanide'
  'Actinide' = 'actinide'
}

$sourceRows = (Invoke-WebRequest -Uri $sourceUrl -UseBasicParsing).Content | ConvertFrom-Csv
if ($sourceRows.Count -ne 118) {
  throw "A fonte retornou $($sourceRows.Count) elementos; eram esperados 118."
}

$elements = for ($index = 0; $index -lt $sourceRows.Count; $index += 1) {
  $row = $sourceRows[$index]
  [ordered]@{
    atomicNumber = [int]$row.AtomicNumber
    symbol = $row.Symbol
    name = [string]$portugueseNames[$index]
    englishName = $row.Name
    atomicMass = $row.AtomicMass
    category = $categoryKeys[$row.GroupBlock]
    electronConfiguration = $row.ElectronConfiguration
    electronegativity = $row.Electronegativity
    atomicRadius = $row.AtomicRadius
    ionizationEnergy = $row.IonizationEnergy
    electronAffinity = $row.ElectronAffinity
    oxidationStates = $row.OxidationStates
    standardState = $row.StandardState
    meltingPoint = $row.MeltingPoint
    boilingPoint = $row.BoilingPoint
    density = $row.Density
    yearDiscovered = $row.YearDiscovered
  }
}

$json = $elements | ConvertTo-Json -Compress -Depth 3
$generated = "// Gerado de $sourceUrl em $(Get-Date -Format 'yyyy-MM-dd').`r`nwindow.ELEMENTS = $json;`r`n"
[System.IO.File]::WriteAllText($outputPath, $generated, [System.Text.UTF8Encoding]::new($false))
Write-Output "Gerados $($elements.Count) elementos em $outputPath"
