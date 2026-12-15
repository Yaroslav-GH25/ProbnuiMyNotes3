
const { Pool } = require("pg");

// Подключение к PostgreSQL
const pool = new Pool(
    process.env.DATABASE_URL
        ? {
            connectionString: process.env.DATABASE_URL
        }
        : {
            host: process.env.DB_HOST || "localhost",
            port: Number(process.env.DB_PORT) || 5432,
            database: process.env.DB_NAME || "mynotes",
            user: process.env.DB_USER || "postgres",
            password: process.env.DB_PASSWORD
        }
);

// Проверка подключения и подготовка таблиц
async function initializeDatabase() {
    try {
        await pool.query("SELECT NOW()");

        console.log("Подключение к PostgreSQL успешно.");

        // Таблица пользователей
        await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                username VARCHAR(30) NOT NULL,
                password_hash TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        // Имена пользователей не должны повторяться,
        // даже если отличаются регистром букв.
        await pool.query(`
            CREATE UNIQUE INDEX IF NOT EXISTS
            users_username_lower_idx
            ON users (LOWER(username));
        `);

        console.log("Таблица users проверена.");

    } catch (error) {
        console.error("Ошибка подключения к базе данных:", error);
        throw error;
    }
}

// Экспортируем сам Pool, чтобы Server/auth.js
// продолжал работать с прежней строкой:
// const pool = require("./database");
pool.initializeDatabase = initializeDatabase;

module.exports = pool;
