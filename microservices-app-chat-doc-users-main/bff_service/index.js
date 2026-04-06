const express = require("express");
const path = require("path");
const { createProxyMiddleware } = require("http-proxy-middleware");

const PORT = Number(process.env.PORT || 3000);

const USERS_TARGET = process.env.USERS_TARGET || "http://user_service:3001";
const DOCS_TARGET = process.env.DOCS_TARGET || "http://docs_service:3002";
const CHAT_TARGET = process.env.CHAT_TARGET || "http://chat_service:3003";

const app = express();

// FRONTEND static
app.use(express.static(path.join(__dirname, "frontend")));
app.get("/", (req, res) => res.sendFile(path.join(__dirname, "frontend", "index.html")));

// PROXIES
app.use(
  "/api/users",
  createProxyMiddleware({
    target: USERS_TARGET,
    changeOrigin: true,
    pathRewrite: { "^/api/users": "" }
  })
);

app.use(
  "/api/docs",
  createProxyMiddleware({
    target: DOCS_TARGET,
    changeOrigin: true,
    pathRewrite: { "^/api/docs": "" }
  })
);

app.use(
  "/api/chat",
  createProxyMiddleware({
    target: CHAT_TARGET,
    changeOrigin: true,
    ws: true,
    pathRewrite: { "^/api/chat": "" }
  })
);

app.listen(PORT, () => {
  console.log(`bff_service ✅ on :${PORT}`);
  console.log("Targets:", { USERS_TARGET, DOCS_TARGET, CHAT_TARGET });
});