
const express = require("express");
const bcrypt = require("bcrypt");
const pool = require("./database");

const router = express.Router();

// Создание новой сессии
function createSession(req, user) {
    return new Promise((resolve, reject) => {
        req.session.regenerate((error) => {
            if (error) {
                return reject(error);
            }

            req.session.userId = user.id;
            req.session.username = user.username;

            resolve();
        });
    });
}

// Уничтожение сессии
function destroySession(req) {
    return new Promise((resolve, reject) => {
        req.session.destroy((error) => {
            if (error) {
                return reject(error);
            }

            resolve();
        });
    });
}

// ================================
// РЕГИСТРАЦИЯ
// ================================

router.post("/register", async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                message: "Заполни все поля."
            });
        }

        const cleanUsername = username.trim();

        if (cleanUsername.length < 3 || cleanUsername.length > 30) {
            return res.status(400).json({
                message: "Имя должно содержать от 3 до 30 символов."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Пароль должен содержать минимум 8 символов."
            });
        }

        // Проверяем, существует ли пользователь
        const existingUser = await pool.query(
            "SELECT id FROM users WHERE LOWER(username) = LOWER($1)",
            [cleanUsername]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                message: "Пользователь с таким именем уже существует."
            });
        }

        // Безопасно хешируем пароль
        const passwordHash = await bcrypt.hash(password, 12);

        // Создаём пользователя в базе данных
        const result = await pool.query(
            `INSERT INTO users (username, password_hash)
             VALUES ($1, $2)
             RETURNING id, username`,
            [cleanUsername, passwordHash]
        );

        const user = result.rows[0];

        // Автоматически авторизуем нового пользователя
        await createSession(req, user);

        return res.status(201).json({
            message: "Аккаунт успешно создан!",
            authenticated: true,
            user: {
                id: user.id,
                username: user.username
            }
        });

    } catch (error) {
        console.error("Ошибка регистрации:", error);

        if (error.code === "23505") {
            return res.status(409).json({
                message: "Это имя пользователя уже занято."
            });
        }

        return res.status(500).json({
            message: "Ошибка сервера при регистрации."
        });
    }
});

// ================================
// ВХОД
// ================================

router.post("/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                message: "Введи имя пользователя и пароль."
            });
        }

        const result = await pool.query(
            `SELECT id, username, password_hash
             FROM users
             WHERE LOWER(username) = LOWER($1)`,
            [username.trim()]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: "Неверное имя пользователя или пароль."
            });
        }

        const user = result.rows[0];

        // Сравниваем введённый пароль с хешем
        const passwordMatches = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                message: "Неверное имя пользователя или пароль."
            });
        }

        await createSession(req, user);

        return res.json({
            message: "Вход выполнен успешно!",
            authenticated: true,
            user: {
                id: user.id,
                username: user.username
            }
        });

    } catch (error) {
        console.error("Ошибка входа:", error);

        return res.status(500).json({
            message: "Ошибка сервера при входе."
        });
    }
});

// ================================
// ВЫХОД
// ================================

router.post("/logout", async (req, res) => {
    try {
        await destroySession(req);

        res.clearCookie("connect.sid");

        return res.json({
            message: "Выход выполнен успешно."
        });

    } catch (error) {
        console.error("Ошибка выхода:", error);

        return res.status(500).json({
            message: "Не удалось выполнить выход."
        });
    }
});

// ================================
// УДАЛЕНИЕ АККАУНТА
// ================================

router.delete("/account", async (req, res) => {
    try {
        // Проверяем, авторизован ли пользователь
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Сначала войди в аккаунт."
            });
        }

        const userId = req.session.userId;

        // Удаляем только аккаунт текущего пользователя
        await pool.query(
            "DELETE FROM users WHERE id = $1",
            [userId]
        );

        await destroySession(req);

        res.clearCookie("connect.sid");

        return res.json({
            message: "Аккаунт успешно удалён."
        });

    } catch (error) {
        console.error("Ошибка удаления аккаунта:", error);

        return res.status(500).json({
            message: "Не удалось удалить аккаунт."
        });
    }
});

module.exports = router;
