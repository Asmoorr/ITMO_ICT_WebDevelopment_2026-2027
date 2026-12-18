# HTTP и аутентификация

Axios-адаптер добавляет токен, нормализует ошибки DRF и отслеживает смену сессии. Хранилище аутентификации вызывает Djoser для регистрации, входа, профиля и выхода.

??? note "prototype/src/services/api.js"

    ```javascript title="prototype/src/services/api.js" linenums="1"
    --8<-- "prototype/src/services/api.js"
    ```

??? note "prototype/src/services/auth.js"

    ```javascript title="prototype/src/services/auth.js" linenums="1"
    --8<-- "prototype/src/services/auth.js"
    ```
