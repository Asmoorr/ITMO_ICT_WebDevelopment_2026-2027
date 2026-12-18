# Данные и операции

Адаптер записей загружает коллекции, восстанавливает связи по ключам и сохраняет ссылки на объекты, переводит даты в миллисекунды и цены в копейки. Хранилище Pinia выполняет операции записи и сверки заказа. Аналитические функции вызывают серверные отчёты.

??? note "prototype/src/services/records.js"

    ```javascript title="prototype/src/services/records.js" linenums="1"
    --8<-- "prototype/src/services/records.js"
    ```

??? note "prototype/src/services/desk.js"

    ```javascript title="prototype/src/services/desk.js" linenums="1"
    --8<-- "prototype/src/services/desk.js"
    ```

??? note "prototype/src/services/analytics.js"

    ```javascript title="prototype/src/services/analytics.js" linenums="1"
    --8<-- "prototype/src/services/analytics.js"
    ```
