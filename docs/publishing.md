# Сборка и публикация документации

## Расположение файлов

Конфигурация `mkdocs.yml`, зависимости `requirements-docs.txt` и workflow
`.github/workflows/docs.yml` находятся в корне форка.
Страницы отчёта — в корневой папке `docs/`, как в инструкции курса:
`index.md` содержит главную страницу, `lr1/` и `lr2/` — отчёты о лабораторных работах.
Путь указан в `docs_dir` конфигурации MkDocs.

Полные листинги включаются через `pymdownx.snippets` из `Lr1/` и `Lr2/`.
Поэтому сборку нужно запускать из корня репозитория, где расположен `mkdocs.yml`.
Не копируйте фрагменты исходников вручную: после изменения Python-файла сайт обновит листинг при сборке.

## Локальный запуск

Из корня репозитория в PowerShell:

```powershell
python -m venv .venv-docs
.venv-docs/Scripts/python -m pip install -r requirements-docs.txt
.venv-docs/Scripts/python -m mkdocs serve
```

Откройте `http://127.0.0.1:8000/`. Изменения Markdown автоматически обновляют локальную страницу.
Для остановки нажмите `Ctrl+C`.

Проверка перед публикацией:

```powershell
.venv-docs/Scripts/python -m mkdocs build --strict
```


## GitHub Pages

[Открыть опубликованную документацию](https://asmoorr.github.io/ITMO_ICT_WebDevelopment_2026-2027/)

После отправки изменений в ветку main процесс Publish MkDocs собирает сайт и публикует его через GitHub Actions. Источник публикации GitHub Actions выбран в разделе Pages настроек репозитория.

Справочник API аэропорта собирается по конфигурации ЛР 3 и включается в общий артефакт в каталоге `lr3/`. Документация Vue-клиента собирается по конфигурации ЛР 4 в каталог `lr4/`. Пуш в ветку `lr4` проверяет все три сборки, а публикация выполняется из `main` в соответствии с настройками окружения GitHub Pages.

Для локальной сборки общего сайта со справочниками из корня репозитория:

```powershell
.venv-docs/Scripts/python -m mkdocs build --strict
.venv-docs/Scripts/python -m mkdocs build --strict -f students/k3341/Trikula_Artem/Lr3/laboratory_work_3/mkdocs.yml -d "$((Get-Location).Path)/site/lr3"
.venv-docs/Scripts/python -m mkdocs build --strict -f students/k3341/Trikula_Artem/Lr4/laboratory_work_4/mkdocs.yml -d "$((Get-Location).Path)/site/lr4"
```

Документация обновляется при изменении страниц отчёта, исходников лабораторных работ, скриншотов и настроек сборки. Состояние публикации можно посмотреть на вкладке Actions репозитория.

Результат локальной сборки, виртуальное окружение и кеш Python исключены из Git. GitHub Pages содержит статический отчёт. Django-проекты и серверы лабораторных работ запускаются локально по инструкциям на страницах заданий.
