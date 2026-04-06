const express = require("express");
const mysql = require("mysql2/promise");
const { v4: uuid } = require("uuid");

const PORT = Number(process.env.PORT || 3001);

const MYSQL_HOST = process.env.MYSQL_HOST || "mysql";
const MYSQL_PORT = Number(process.env.MYSQL_PORT || 3306);
const MYSQL_DATABASE = process.env.MYSQL_DATABASE || "appdb";
const MYSQL_USER = process.env.MYSQL_USER || "appuser";
const MYSQL_PASSWORD = process.env.MYSQL_PASSWORD || "apppass";

const app = express();
app.use(express.json());

let pool;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForMySQL(retries = 60) {
  for (let i = 1; i <= retries; i++) {
    try {
      const testPool = mysql.createPool({
        host: MYSQL_HOST,
        port: MYSQL_PORT,
        user: MYSQL_USER,
        password: MYSQL_PASSWORD,
        database: MYSQL_DATABASE,
        waitForConnections: true,
        connectionLimit: 5
      });
      await testPool.query("SELECT 1");
      await testPool.end();
      return;
    } catch (e) {
      console.log(`⏳ Waiting for MySQL... (${i}/${retries})`, e.code || e.message);
      await sleep(1000);
    }
  }
  throw new Error("❌ MySQL not ready after retries");
}

async function init() {
  await waitForMySQL();

  pool = mysql.createPool({
    host: MYSQL_HOST,
    port: MYSQL_PORT,
    user: MYSQL_USER,
    password: MYSQL_PASSWORD,
    database: MYSQL_DATABASE,
    waitForConnections: true,
    connectionLimit: 10
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(36) PRIMARY KEY,
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL
    )
  `);

  console.log("✅ user_service connected to MySQL and ready");
}

app.post("/register", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: "email and password required" });

  try {
    const id = uuid();
    await pool.query("INSERT INTO users (id, email, password) VALUES (?, ?, ?)", [id, email, password]);
    res.json({ ok: true, userId: id });
  } catch (e) {
    if (String(e.message).includes("Duplicate")) return res.status(409).json({ error: "email already exists" });
    res.status(500).json({ error: "server error" });
  }
});

app.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: "email and password required" });

  const [rows] = await pool.query("SELECT id, password FROM users WHERE email = ?", [email]);
  if (!rows.length) return res.status(401).json({ error: "invalid credentials" });
  if (rows[0].password !== password) return res.status(401).json({ error: "invalid credentials" });

  res.json({ ok: true, userId: rows[0].id });
});

app.get("/health", (req, res) => res.json({ ok: true }));

init()
  .then(() => app.listen(PORT, () => console.log(`user_service ✅ on :${PORT}`)))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });