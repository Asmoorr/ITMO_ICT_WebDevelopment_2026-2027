"""Описание операций аэропорта и примеры запросов для Swagger UI"""

from drf_spectacular.extensions import OpenApiViewExtension
from drf_spectacular.utils import extend_schema
from rest_framework import serializers

from .demo_data import (
    CREATE_OVERRIDES,
    DELETE_KEYS,
    DEMO_DATE,
    DEMO_FLIGHT,
    DEMO_ID,
    DEMO_LOGIN,
    DEMO_USER_ID,
    RECORDS,
    SECOND_ID,
    THIRD_ID,
    UPDATE_OVERRIDES,
)

RESOURCE_NAMES = {
    "companies": "Компании",
    "airports": "Аэропорты",
    "aircraft-models": "Модели самолётов",
    "aircraft": "Самолёты",
    "aircraft-repairs": "Ремонты самолётов",
    "employees": "Сотрудники",
    "employee-passports": "Паспорта сотрудников",
    "employments": "Трудоустройства",
    "job-positions": "Должности",
    "employee-positions": "Назначения на должности",
    "crews": "Экипажи",
    "crew-members": "Участники экипажа",
    "routes": "Маршруты",
    "route-aircraft-models": "Допустимые модели маршрута",
    "flights": "Рейсы",
    "flight-stops": "Остановки рейса",
    "flight-seats": "Места рейса",
    "flight-crew": "Назначения в экипаж рейса",
    "passengers": "Пассажиры",
    "passenger-passports": "Паспорта пассажиров",
    "ticket-offices": "Кассы",
    "booking-orders": "Заказы",
    "tickets": "Билеты",
    "services": "Услуги",
    "ticket-services": "Услуги по билетам",
}

RESOURCE_DETAILS = {
    "routes": "Карточка маршрута включает допустимые модели самолётов",
    "flights": "Карточка рейса включает остановки по порядку и список мест",
    "employments": "Изменение действующего трудоустройства пересчитывает работодателя",
    "employees": "Текущий работодатель определяется по трудоустройству",
    "flight-crew": "Сотрудник должен входить в экипаж, назначенный на рейс",
    "tickets": "У существующего билета место меняется через отдельную операцию назначения",
    "ticket-services": "Количество услуги ограничено максимумом из справочника услуг",
    "flight-seats": "Статус места, за которым закреплён билет, нельзя сменить на свободный",
}

METHODS = {
    "get": ("Список", "Возвращает записи ресурса", "200"),
    "retrieve": ("Карточка", "Возвращает одну запись по параметрам пути", "200"),
    "post": ("Создание", "Создаёт запись из переданных данных", "201"),
    "put": (
        "Обновление",
        "Обновляет запись с передачей всех обязательных полей",
        "200",
    ),
    "patch": ("Частичное обновление", "Обновляет переданные поля записи", "200"),
    "delete": (
        "Удаление",
        "Удаляет запись при отсутствии блокирующих зависимостей",
        "204",
    ),
}

ANALYTICS = {
    "most-flown-models": (
        "Чаще всего летавшие модели",
        "Возвращает все модели с максимальным числом фактически вылетевших рейсов маршрута",
    ),
    "below-load": (
        "Маршруты ниже порога загрузки",
        "Ищет рейсы строго ниже процента загрузки. Учитывает оплаченные и неотменённые билеты",
    ),
    "free-seats": (
        "Свободные места рейса",
        "Показывает доступные места без закреплённого билета в порядке ряда и обозначения",
    ),
    "aircraft-under-repair": (
        "Самолёты в ремонте",
        "Считает уникальные самолёты с активным ремонтом на момент запроса",
    ),
    "active-employees": (
        "Действующие сотрудники компании",
        "Считает сотрудников с действующим трудоустройством на текущую дату",
    ),
    "fleet": (
        "Отчёт по флоту компании",
        "Группирует самолёты по моделям. Самолёты без модели образуют отдельную группу",
    ),
}

AUTH_ACTIONS = {
    "login": ("Вход", "Проверяет имя и пароль и выдаёт токен", "200", DEMO_LOGIN),
    "logout": ("Выход", "Отзывает токен из заголовка Authorization", "204", None),
    "activation": (
        "Активация",
        "Требует UID и токен активации. Письма активации в лабораторной отключены",
        "204",
        {"uid": "UID_ИЗ_ПИСЬМА", "token": "ТОКЕН_ИЗ_ПИСЬМА"},
    ),
    "resend_activation": (
        "Повторное письмо активации",
        "В текущей конфигурации активация отключена, ожидается 400",
        "400",
        {"email": "airport-demo@example.test"},
    ),
    "reset_password": (
        "Запрос сброса пароля",
        "Запрашивает письмо с UID и токеном сброса",
        "204",
        {"email": "airport-demo@example.test"},
    ),
    "reset_username": (
        "Запрос сброса имени",
        "Запрашивает письмо с UID и токеном смены имени",
        "204",
        {"email": "airport-demo@example.test"},
    ),
    "reset_password_confirm": (
        "Подтверждение сброса пароля",
        "Подставьте UID и токен из письма сброса пароля",
        "204",
        {
            "uid": "UID_ИЗ_ПИСЬМА",
            "token": "ТОКЕН_ИЗ_ПИСЬМА",
            "new_password": "Airport-Swagger!2027",
        },
    ),
    "reset_username_confirm": (
        "Подтверждение смены имени",
        "Подставьте UID и токен из письма смены имени",
        "204",
        {
            "uid": "UID_ИЗ_ПИСЬМА",
            "token": "ТОКЕН_ИЗ_ПИСЬМА",
            "new_username": "airport_demo_renamed",
        },
    ),
    "set_password": (
        "Смена пароля",
        "Меняет пароль авторизованного пользователя по текущему паролю",
        "204",
        {
            "current_password": DEMO_LOGIN["password"],
            "new_password": "Airport-Swagger!2027",
        },
    ),
    "set_username": (
        "Смена имени",
        "Меняет имя авторизованного пользователя по текущему паролю",
        "204",
        {
            "current_password": DEMO_LOGIN["password"],
            "new_username": "airport_demo_renamed",
        },
    ),
}

PATH_EXAMPLES = {
    "flight_id": DEMO_FLIGHT,
    "flight_number": DEMO_FLIGHT,
    "hired_on": DEMO_DATE,
    "started_on": DEMO_DATE,
    "stop_number": 1,
    "tail_number": RECORDS["aircraft"]["tail_number"],
    "office_number": RECORDS["ticket-offices"]["office_number"],
}

ERRORS = {
    "400": "Ошибка проверки запроса или ограничений связанных записей",
    "401": "Токен отсутствует, недействителен или отозван",
    "403": "Операция запрещена для текущей учётной записи",
    "404": "Запись не найдена или скрыта правилами доступа",
}


class TokenLogoutSchema(OpenApiViewExtension):
    """Убирает тело запроса и указывает фактический статус выхода"""

    target_class = "djoser.views.TokenDestroyView"

    def view_replacement(self):
        class Fixed(self.target_class):
            @extend_schema(request=None, responses={204: None})
            def post(self, request, *args, **kwargs):
                return super().post(request, *args, **kwargs)

        return Fixed


class AuthTokenSerializer(serializers.Serializer):
    """Ответ с токеном, выданным при входе"""

    auth_token = serializers.CharField()


class TokenLoginSchema(OpenApiViewExtension):
    """Описывает ответ входа, содержащий только токен"""

    target_class = "djoser.views.TokenCreateView"

    def view_replacement(self):
        class Fixed(self.target_class):
            @extend_schema(responses={200: AuthTokenSerializer})
            def post(self, request, *args, **kwargs):
                return super().post(request, *args, **kwargs)

        return Fixed


class PasswordConfirmationSerializer(serializers.Serializer):
    """Пароль для подтверждения удаления пользователя"""

    current_password = serializers.CharField(write_only=True)


class DjoserUserSchema(OpenApiViewExtension):
    """Уточняет тело запроса для обоих вариантов удаления профиля"""

    target_class = "djoser.views.UserViewSet"

    def view_replacement(self):
        class Fixed(self.target_class):
            @extend_schema(
                request=PasswordConfirmationSerializer, responses={204: None}
            )
            def destroy(self, request, *args, **kwargs):
                return super().destroy(request, *args, **kwargs)

            @extend_schema(
                methods=["DELETE"],
                request=PasswordConfirmationSerializer,
                responses={204: None},
            )
            def me(self, request, *args, **kwargs):
                return super().me(request, *args, **kwargs)

        return Fixed


def describe(operation, tag, title, description, status, errors):
    """Добавляет русские метаданные и документирует статусы ответа"""
    operation.update(tags=[tag], summary=title, description=description)
    responses = operation["responses"]
    if status == "204":
        responses.pop("200", None)
        responses["204"] = {"description": "Успешно, без тела ответа"}
    else:
        responses.setdefault(status, {})["description"] = (
            "Успешный ответ" if status.startswith("2") else ERRORS[status]
        )
    for code in errors:
        responses.setdefault(code, {"description": ERRORS[code]})


def request_example(operation, payload):
    """Подставляет пример в JSON-тело интерактивного запроса"""
    media = operation.get("requestBody", {}).get("content", {}).get("application/json")
    if media is not None and payload is not None:
        media["example"] = payload


def describe_resource(operation, method, parts):
    """Документирует стандартные и специальные операции ресурсов"""
    resource = parts[0]
    tag = RESOURCE_NAMES[resource]
    detail = len(parts) > 1
    details = RESOURCE_DETAILS.get(resource, "")
    if resource == "tickets" and parts[-1] in {"assign-seat", "cancel"}:
        assign = parts[-1] == "assign-seat"
        title = "Назначить место" if assign else "Отменить билет"
        description = (
            "Связывает билет со свободным местом 1C и освобождает прежнее место"
            if assign
            else "Отмечает билет отменённым и освобождает его место. Повторный вызов безопасен"
        )
        describe(operation, tag, title, description, "200", ("400", "401", "404"))
        if assign:
            request_example(operation, {"seat": THIRD_ID})
        return

    action = "retrieve" if method == "get" and detail else method
    title, description, status = METHODS[action]
    errors = ["401"]
    if detail:
        errors.append("404")
    if method != "get":
        errors.append("400")
    if method == "delete" and resource in DELETE_KEYS:
        description += ". Пример использует запись без блокирующих зависимостей"
    describe(
        operation,
        tag,
        f"{tag} - {title}",
        ". ".join(filter(None, (description, details))),
        status,
        errors,
    )
    if method == "post":
        request_example(
            operation, RECORDS[resource] | CREATE_OVERRIDES.get(resource, {})
        )
    elif method in {"put", "patch"}:
        payload = RECORDS[resource].copy()
        payload.update(UPDATE_OVERRIDES.get(resource, {}))
        request_example(operation, payload)


def describe_auth(operation, method, parts):
    """Уточняет условия доступа и примеры для операций Djoser"""
    action = parts[-1]
    tag = "Аутентификация и пользователи"
    errors = ["400", "401"]
    if action in AUTH_ACTIONS:
        title, description, status, payload = AUTH_ACTIONS[action]
        if status == "400":
            operation["responses"].pop("200", None)
        if action == "activation":
            errors.append("403")
    elif method == "post":
        title, description, status = (
            "Регистрация",
            "Создаёт пользователя с хешированным паролем",
            "201",
        )
        payload = DEMO_LOGIN | {
            "username": "airport_new",
            "email": "airport-new@example.test",
        }
    else:
        payload = None
        if method == "get":
            title = {"me": "Свой профиль", "users": "Список пользователей"}.get(
                action, "Профиль по ID"
            )
            description, status = (
                "Возвращает доступные сведения об учётных записях",
                "200",
            )
        elif method == "delete":
            title, description, status = (
                "Удалить профиль",
                "Удаляет профиль после подтверждения пароля",
                "204",
            )
            payload = {"current_password": DEMO_LOGIN["password"]}
            operation["requestBody"] = {
                "required": True,
                "content": {
                    "application/json": {
                        "schema": {
                            "type": "object",
                            "required": ["current_password"],
                            "properties": {
                                "current_password": {
                                    "type": "string",
                                    "format": "password",
                                }
                            },
                        }
                    }
                },
            }
        else:
            title, description, status = (
                "Обновить профиль",
                "Обновляет доступные поля профиля",
                "200",
            )
            payload = {"email": "airport-demo@example.test"}
        errors.extend(("403", "404"))
    describe(operation, tag, title, description, status, errors)
    request_example(operation, payload)


def document_operations(result, generator, request, public):
    """Обогащает автоматически сгенерированный контракт аэропорта"""
    prefix = "/api/airport/"
    for path, operations in result["paths"].items():
        if not path.startswith(prefix):
            continue
        parts = path.removeprefix(prefix).strip("/").split("/")
        for method, operation in operations.items():
            if parts[0] in RESOURCE_NAMES:
                describe_resource(operation, method, parts)
            elif parts[0] == "auth":
                describe_auth(operation, method, parts)
            elif parts[-1] in ANALYTICS:
                title, description = ANALYTICS[parts[-1]]
                errors = ["401"]
                if "{" in path:
                    errors.append("404")
                if parts[-1] == "below-load":
                    errors.append("400")
                describe(
                    operation, "Аналитика и отчёты", title, description, "200", errors
                )
            for parameter in operation.get("parameters", []):
                if parameter["in"] == "query" and parameter["name"] == "percent":
                    parameter["example"] = 50
                if parameter["in"] == "path":
                    name = parameter["name"]
                    value = PATH_EXAMPLES.get(name, DEMO_ID)
                    if name == "id" and parts[0] == "auth":
                        value = DEMO_USER_ID
                    if parts[-1] == "cancel" and name == "ticket_id":
                        value = SECOND_ID
                    if method == "delete":
                        value = DELETE_KEYS.get(parts[0], {}).get(name, value)
                    parameter.update(example=value)
                    parameter.setdefault(
                        "description", "Ключ записи из демонстрационной базы"
                    )
                    if name in {"hired_on", "started_on"}:
                        parameter["schema"] = {"type": "string", "format": "date"}
    return result
