param(
    [switch]$Apply
)

Set-Location $PSScriptRoot

function Invoke-Git {
    git @args

    if ($LASTEXITCODE -ne 0) {
        throw "Git command failed: git $args"
    }
}

try {

    $branch = Invoke-Git branch --show-current

    if ($branch -ne "dev-profile") {
        throw "Спочатку перемкніться на dev-profile."
    }

    $commit = Read-Host "Введіть назву коміту"

    if ([string]::IsNullOrWhiteSpace($commit)) {
        $commit = "Зроблено багато класного"
    }

    # Додавання змін
    Invoke-Git add -A

    # Перевірка наявності змін
    git diff --cached --quiet

    if ($LASTEXITCODE -eq 1) {

        git commit -m "$commit"

if ($LASTEXITCODE -ne 0) {
    throw "Не вдалося створити коміт."
}

    } elseif ($LASTEXITCODE -eq 0) {

        Write-Host "Немає нових змін для коміту" -ForegroundColor Yellow

    } else {

        throw "Не вдалося перевірити зміни."

    }

    # Пуш у dev-profile
    Invoke-Git push origin dev-profile

    # Публікація змін у main
    if ($Apply) {

        Invoke-Git switch main
        Invoke-Git pull --ff-only origin main
        Invoke-Git merge --no-edit dev-profile
        Invoke-Git push origin main
        Invoke-Git switch dev-profile

    }

    Write-Host ""
    Write-Host "Усі зміни успішно застосовано!" -ForegroundColor Green

} catch {

    Write-Host ""
    Write-Host $_ -ForegroundColor Red
    Write-Host "Операцію зупинено." -ForegroundColor Yellow

    exit 1

}