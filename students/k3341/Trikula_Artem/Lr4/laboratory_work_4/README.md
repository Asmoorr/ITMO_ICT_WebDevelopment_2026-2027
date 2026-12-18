# ЛР 4. Рабочее место оператора аэропорта

Вариант 14. Vue 3, Vuetify, Vue Router, Pinia и Axios. Клиент работает с Django REST API и PostgreSQL из ЛР 3.

- [Опубликованная документация](https://asmoorr.github.io/ITMO_ICT_WebDevelopment_2026-2027/lr4/)
- [Локальный запуск клиента и сервера](docs/setup.md)
- [Интерфейс и сценарии](docs/interface/index.md)
- [Карта исходного кода](docs/source/index.md)

## Справочник MkDocs

Из корня каталога студента:

```powershell
poetry install
poetry run mkdocs serve -f Lr4/laboratory_work_4/mkdocs.yml -a 127.0.0.1:8002
```

Откройте [документацию](http://127.0.0.1:8002/). Проверка перед публикацией:

```powershell
poetry run mkdocs build --strict -f Lr4/laboratory_work_4/mkdocs.yml
```
