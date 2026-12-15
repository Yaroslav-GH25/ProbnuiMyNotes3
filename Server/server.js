
require("dotenv").config();

const express = require("express");
const session = require("express-session");
const PgSession = require("connect-pg-simple")(session);
const path = require("path");

const pool = require("./database");
const authRoutes = require("./auth");

const app = express();

const PORT = process.env.PORT || 3000;

// Проверяем наличие секретного ключа сессий
if (!process.env.SESSION_SECRET) {
    throw new Error(
        "В файле .env отсутствует SESSION_SECRET."
    );
}

// Если приложение работает за HTTPS-прокси
if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

// Обработка JSON-запросов
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false }));

// Настройка сессий
app.use(
    session({
        name: "connect.sid",

        secret: process.env.SESSION_SECRET,

        store: new PgSession({
            pool: pool,
            tableName: "sessions",
            createTableIfMissing: true
        }),

        resave: false,
        saveUninitialized: false,

        cookie: {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000
        }
    })
);

// Маршруты авторизации
app.use("/api/auth", authRoutes);

// Папка с JavaScript-файлами
app.use(
    "/Scripts",
    express.static(path.join(__dirname, "../Scripts"))
);

// Папка со стилями
app.use(
    "/Styles",
    express.static(path.join(__dirname, "../Styles"))
);

// HTML-файлы приложения
app.use(
    express.static(path.join(__dirname, "../MyNotes"))
);

// Главная страница
app.get("/", (req, res) => {
    res.sendFile(
        path.join(__dirname, "../MyNotes/index.html")
    );
});

// Проверка состояния сервера
app.get("/api/status", (req, res) => {
    res.json({
        status: "ok",
        message: "MyNotes server is running."
    });
});

// Обработка ошибок
app.use((error, req, res, next) => {
    console.error("Ошибка сервера:", error);

    if (res.headersSent) {
        return next(error);
    }

    res.status(500).json({
        message: "Внутренняя ошибка сервера."
    });
});

// Запуск после подключения к базе данных
async function startServer() {
    try {
        await pool.initializeDatabase();

        app.listen(PORT, () => {
            console.log("--------------------------------");
            console.log("MyNotes server запущен.");
            console.log(`Адрес: http://localhost:${PORT}`);
            console.log("--------------------------------");
        });

    } catch (error) {
        console.error(
            "Не удалось запустить MyNotes:",
            error
        );

        process.exit(1);
    }
}

startServer();
