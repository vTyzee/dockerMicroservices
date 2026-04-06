const express = require("express");
const { createClient } = require("@redis/client");

const PORT = Number(process.env.PORT || 3003);
const REDIS_URL = process.env.REDIS_URL || "redis://redis:6379";

const app = express();
app.use(express.json());

const redis = createClient({ url: REDIS_URL });

function getUserId(req) {
  return req.header("x-user-id") || req.query.userId || "";
}

app.post("/messages", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: "x-user-id required" });

  const text = (req.body && req.body.text) || "";
  if (!text.trim()) return res.status(400).json({ error: "text required" });

  const payload = `${new Date().toISOString()} | ${userId}: ${text}`;
  await redis.lPush(`chat:${userId}`, payload);
  await redis.publish(`chat-stream:${userId}`, payload);

  res.json({ ok: true });
});

app.get("/stream", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(400).end("userId required");

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const sub = redis.duplicate();
  await sub.connect();
  await sub.subscribe(`chat-stream:${userId}`, (msg) => {
    res.write(`data: ${msg}\n\n`);
  });

  req.on("close", async () => {
    try {
      await sub.unsubscribe(`chat-stream:${userId}`);
      await sub.quit();
    } catch {}
  });
});

app.get("/health", (req, res) => res.json({ ok: true }));

redis
  .connect()
  .then(() => {
    console.log("✅ chat_service connected to Redis:", REDIS_URL);
    app.listen(PORT, () => console.log(`chat_service ✅ on :${PORT}`));
  })
  .catch((e) => {
    console.error("❌ Redis connect error:", e);
    process.exit(1);
  });