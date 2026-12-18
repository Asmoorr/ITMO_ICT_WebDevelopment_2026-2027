# Локальный запуск

Понадобятся Python 3.13 или новее, Poetry, PostgreSQL, Node.js 22.12+ и npm. Команды для сервера и MkDocs выполняются из корня каталога студента.

## 1. Сервер ЛР 3

Подготовьте выделенную учебную базу `lr3_airport_demo` в PostgreSQL (создавать её нужно один раз).

```powershell
poetry install
createdb -h 127.0.0.1 -U postgres lr3_airport_demo
if (-not (Test-Path Lr3/laboratory_work_3/.env)) {
    Copy-Item Lr3/laboratory_work_3/.env.example Lr3/laboratory_work_3/.env
}
```

В `Lr3/laboratory_work_3/.env` задайте свой `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=true`, параметры `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_USER`, `POSTGRES_PASSWORD` и `POSTGRES_AIRPORT_DB=lr3_airport_demo`. Разрешите CORS для адреса клиента: `CORS_ALLOWED_ORIGINS=http://127.0.0.1:5184,http://localhost:5184`.

```powershell
poetry run python Lr3/laboratory_work_3/manage.py migrate
poetry run python Lr3/laboratory_work_3/manage.py seed_airport_demo
poetry run python Lr3/laboratory_work_3/manage.py seed_lr4_demo
poetry run python Lr3/laboratory_work_3/manage.py runserver 127.0.0.1:8000
```

Первый seed создаёт справочники и пользователя, второй добавляет два будущих рейса с девятью местами каждый и пустой заказ. Номера рейсов `DEMO-ГГММДД-101` и `DEMO-ГГММДД-102` выводятся в консоли. Повторный запуск в течение дня сохраняет существующие рейсы и места. Для повторного полного показа после операций записи подготовьте чистую учебную базу, предварительно сохранив нужные данные.

- [Swagger UI](http://127.0.0.1:8000/api/airport/docs/)
- [OpenAPI](http://127.0.0.1:8000/api/airport/schema/)

## 2. Vue-клиент

В отдельном терминале:

```powershell
Set-Location Lr4/laboratory_work_4/prototype
npm ci
if (-not (Test-Path .env)) {
    Copy-Item .env.example .env
}
npm run dev -- --host 127.0.0.1 --port 5184
```

В `.env` клиента должна быть переменная `VITE_API_BASE_URL=http://127.0.0.1:8000/api/airport/`. Она используется при создании Axios-клиента. После изменения переменной перезапустите Vite.

Откройте [страницу входа](http://127.0.0.1:5184/login). Учебная учётная запись — `airport_demo`, пароль `Airport-Swagger!2026`. Можно зарегистрировать отдельного пользователя через приложение. Используйте вымышленные персональные данные.

Сборка клиента из каталога `prototype`:

```powershell
npm run build
npm run preview -- --host 127.0.0.1 --port 5184
```

Готовые файлы появляются в `dist/`. Для размещения клиента на веб-сервере требуется маршрутизация неизвестных путей на `index.html`, поскольку используется history-режим Vue Router.

## 3. Справочник MkDocs

Из корня каталога студента:

```powershell
poetry run mkdocs serve -f Lr4/laboratory_work_4/mkdocs.yml -a 127.0.0.1:8002
poetry run mkdocs build --strict -f Lr4/laboratory_work_4/mkdocs.yml
```

Откройте [локальную документацию](http://127.0.0.1:8002/). Статическая сборка в `Lr4/laboratory_work_4/site/` работает независимо от сервера, базы данных и Vite. Её опубликованная версия доступна на [GitHub Pages](https://asmoorr.github.io/ITMO_ICT_WebDevelopment_2026-2027/lr4/). Само рабочее место оператора запускается локально.
