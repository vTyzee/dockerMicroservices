const express = require("express");
const mongoose = require("mongoose");

const PORT = Number(process.env.PORT || 3002);
const MONGO_URI = process.env.MONGO_URI || "mongodb://mongodb:27017/docdb";

const app = express();
app.use(express.json());

const DocSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    content: { type: String, default: "" }
  },
  { timestamps: true }
);

const Doc = mongoose.model("Document", DocSchema);

function getUserId(req) {
  return req.header("x-user-id") || "";
}

app.get("/documents", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: "x-user-id required" });
  const docs = await Doc.find({ userId }).sort({ createdAt: -1 }).lean();
  res.json(docs);
});

app.post("/documents", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: "x-user-id required" });

  const { title, content } = req.body || {};
  if (!title) return res.status(400).json({ error: "title required" });

  const doc = await Doc.create({ userId, title, content: content || "" });
  res.json(doc);
});

app.get("/health", (req, res) => res.json({ ok: true }));

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("✅ docs_service connected to MongoDB");
    app.listen(PORT, () => console.log(`docs_service ✅ on :${PORT}`));
  })
  .catch((e) => {
    console.error("❌ Mongo connect error:", e);
    process.exit(1);
  });