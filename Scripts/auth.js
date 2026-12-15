
/* =====================================
   1. ЭЛЕМЕНТЫ СТРАНИЦЫ
===================================== */

document.addEventListener("DOMContentLoaded", () => {

    // Вкладки
    const loginTab = document.getElementById("loginTab");
    const registerTab = document.getElementById("registerTab");

    // Формы
    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");

    // Кнопки переключения
    const goToRegister = document.getElementById("goToRegister");
    const goToLogin = document.getElementById("goToLogin");

    // Сообщения
    const loginMessage = document.getElementById("loginMessage");
    const registerMessage = document.getElementById("registerMessage");


    /* =====================================
       2. ПЕРЕКЛЮЧЕНИЕ ФОРМ
    ===================================== */

    function showLogin() {

        loginForm.classList.remove("hidden");
        registerForm.classList.add("hidden");

        loginTab.classList.add("active");
        registerTab.classList.remove("active");

        clearMessages();
    }


    function showRegister() {

        registerForm.classList.remove("hidden");
        loginForm.classList.add("hidden");

        registerTab.classList.add("active");
        loginTab.classList.remove("active");

        clearMessages();
    }


    // Переключение по вкладкам

    loginTab.addEventListener("click", showLogin);

    registerTab.addEventListener("click", showRegister);


    // Переключение по текстовым кнопкам

    goToRegister.addEventListener("click", showRegister);

    goToLogin.addEventListener("click", showLogin);


    /* =====================================
       3. СООБЩЕНИЯ
    ===================================== */

    function showMessage(element, message, type = "error") {

        element.textContent = message;
        element.style.display = "block";

        if (type === "success") {
            element.style.background = "#e8fff3";
            element.style.color = "#168653";
        } else {
            element.style.background = "#fff0f0";
            element.style.color = "#c33b3b";
        }
    }


    function clearMessages() {

        loginMessage.textContent = "";
        registerMessage.textContent = "";

        loginMessage.style.display = "none";
        registerMessage.style.display = "none";
    }


    /* =====================================
       4. ЗАПРОСЫ К СЕРВЕРУ
    ===================================== */

    async function sendRequest(url, method, data = null) {

        const options = {
            method: method,

            credentials: "include",

            headers: {
                "Content-Type": "application/json"
            }
        };

        if (data !== null) {
            options.body = JSON.stringify(data);
        }

        const response = await fetch(url, options);

        const result = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                result.message || "Произошла ошибка. Попробуй ещё раз."
            );
        }

        return result;
    }


    /* =====================================
       5. СОСТОЯНИЕ КНОПОК
    ===================================== */

    function setButtonLoading(button, loading, originalText) {

        button.disabled = loading;

        button.style.opacity = loading ? "0.7" : "1";

        button.textContent = loading
            ? "Подожди..."
            : originalText;
    }


    /* =====================================
       6. РЕГИСТРАЦИЯ
    ===================================== */

    registerForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        clearMessages();

        const username = document
            .getElementById("registerUsername")
            .value.trim();

        const password = document
            .getElementById("registerPassword")
            .value;

        const confirmPassword = document
            .getElementById("confirmPassword")
            .value;

        const submitButton = registerForm.querySelector(
            ".submit-button"
        );

        const originalText = "Создать аккаунт";


        // Проверка имени

        if (username.length < 3) {

            showMessage(
                registerMessage,
                "Имя пользователя должно содержать минимум 3 символа."
            );

            return;
        }


        // Проверка пароля

        if (password.length < 8) {

            showMessage(
                registerMessage,
                "Пароль должен содержать минимум 8 символов."
            );

            return;
        }


        // Проверка повторного пароля

        if (password !== confirmPassword) {

            showMessage(
                registerMessage,
                "Пароли не совпадают."
            );

            return;
        }


        try {

            setButtonLoading(
                submitButton,
                true,
                originalText
            );


            // Отправляем данные серверу

            const result = await sendRequest(
                "/api/auth/register",
                "POST",
                {
                    username: username,
                    password: password
                }
            );


            showMessage(
                registerMessage,
                result.message || "Аккаунт успешно создан!",
                "success"
            );


            // Если сервер сразу создаёт сессию,
            // переходим на главный экран.

            if (result.authenticated === true) {

                window.location.href = "index.html";

            } else {

                // Если автоматического входа нет,
                // переключаемся на форму входа.

                registerForm.reset();

                document.getElementById(
                    "loginUsername"
                ).value = username;

                showLogin();

                showMessage(
                    loginMessage,
                    "Аккаунт создан! Теперь войди в него.",
                    "success"
                );
            }

        } catch (error) {

            showMessage(
                registerMessage,
                error.message
            );

        } finally {

            setButtonLoading(
                submitButton,
                false,
                originalText
            );
        }

    });


    /* =====================================
       7. ВХОД В АККАУНТ
    ===================================== */

    loginForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        clearMessages();

        const username = document
            .getElementById("loginUsername")
            .value.trim();

        const password = document
            .getElementById("loginPassword")
            .value;

        const submitButton = loginForm.querySelector(
            ".submit-button"
        );

        const originalText = "Войти в аккаунт";


        if (!username || !password) {

            showMessage(
                loginMessage,
                "Заполни все поля."
            );

            return;
        }


        try {

            setButtonLoading(
                submitButton,
                true,
                originalText
            );


            // Проверяем данные через сервер

            const result = await sendRequest(
                "/api/auth/login",
                "POST",
                {
                    username: username,
                    password: password
                }
            );


            if (result.authenticated === false) {

                throw new Error(
                    "Не удалось выполнить вход."
                );
            }


            showMessage(
                loginMessage,
                "Вход выполнен! Перенаправляем...",
                "success"
            );


            // Переходим в приложение

            window.location.href = "index.html";


        } catch (error) {

            showMessage(
                loginMessage,
                error.message
            );

        } finally {

            setButtonLoading(
                submitButton,
                false,
                originalText
            );
        }

    });


    /* =====================================
       8. ВЫХОД И ПЕРЕКЛЮЧЕНИЕ ПРОФИЛЕЙ
    ===================================== */

    async function logout() {

        try {

            await sendRequest(
                "/api/auth/logout",
                "POST"
            );

            window.location.href = "login.html";

        } catch (error) {

            alert(error.message);

        }

    }


    /* =====================================
       9. УДАЛЕНИЕ ПРОФИЛЯ
    ===================================== */

    async function deleteAccount() {

        const confirmed = confirm(
            "Ты действительно хочешь удалить свой аккаунт? " +
            "Это действие нельзя отменить."
        );

        if (!confirmed) {
            return;
        }

        try {

            await sendRequest(
                "/api/auth/account",
                "DELETE"
            );

            alert("Аккаунт успешно удалён.");

            window.location.href = "login.html";

        } catch (error) {

            alert(error.message);

        }

    }


    /* =====================================
       10. ДОСТУП К ФУНКЦИЯМ ИЗ ДРУГИХ ФАЙЛОВ
    ===================================== */

    window.MyNotesAuth = {
        logout: logout,
        deleteAccount: deleteAccount
    };


});
