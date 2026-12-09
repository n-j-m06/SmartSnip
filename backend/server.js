
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { randomUUID } from "crypto";
import db from "./config/database.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
  })
);

app.use(express.json({ limit: "1mb" }));

// Extract website domain from URL
function extractDomain(url) {
  if (!url) return "";

  try {
    const parsedUrl = new URL(url);

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      return "";
    }

    return parsedUrl.hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

// Format database record
function formatSnippet(item) {
  return {
    ...item,
    tags: JSON.parse(item.tags || "[]"),
    favorite: Boolean(item.favorite),
    pageTitle: item.pageTitle || "",
    domain: item.domain || "",
    contextText: item.contextText || "",
  };
}

// Health check
app.get("/", (req, res) => {
  res.json({
    message: "SmartSnip backend is running successfully!",
  });
});

// GET all snippets
app.get("/api/snippets", (req, res) => {
  try {
    const rows = db
      .prepare("SELECT * FROM snippets ORDER BY createdAt DESC")
      .all();

    res.json(rows.map(formatSnippet));
  } catch (error) {
    console.error("Fetch error:", error);
    res.status(500).json({
      error: "Failed to fetch snippets.",
    });
  }
});

// ADD a snippet
app.post("/api/snippets", (req, res) => {
  try {
    const {
      title,
      content,
      url = "",
      category = "Other",
      tags = [],
      favorite = false,
      pageTitle = "",
      domain = "",
      contextText = "",
    } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof content !== "string" ||
      !content.trim()
    ) {
      return res.status(400).json({
        error: "Title and content are required.",
      });
    }

    if (
      !Array.isArray(tags) ||
      tags.length > 30 ||
      !tags.every((tag) => typeof tag === "string")
    ) {
      return res.status(400).json({
        error: "Invalid tags.",
      });
    }

    if (
      typeof url !== "string" ||
      typeof category !== "string" ||
      typeof favorite !== "boolean" ||
      typeof pageTitle !== "string" ||
      typeof domain !== "string" ||
      typeof contextText !== "string"
    ) {
      return res.status(400).json({
        error: "Invalid snippet metadata.",
      });
    }

    const id = randomUUID();
    const createdAt = new Date().toISOString();

    const finalDomain = domain.trim() || extractDomain(url);

    db.prepare(`
      INSERT INTO snippets (
        id, title, content, url, category, tags,
        favorite, createdAt, pageTitle, domain, contextText
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      title.trim(),
      content.trim(),
      url.trim(),
      category.trim() || "Other",
      JSON.stringify(tags),
      favorite ? 1 : 0,
      createdAt,
      pageTitle.trim(),
      finalDomain,
      contextText.trim()
    );

    const saved = db
      .prepare("SELECT * FROM snippets WHERE id = ?")
      .get(id);

    res.status(201).json(formatSnippet(saved));
  } catch (error) {
    console.error("Add snippet error:", error);
    res.status(500).json({
      error: "Failed to save snippet.",
    });
  }
});

// UPDATE a snippet
app.put("/api/snippets/:id", (req, res) => {
  try {
    const { id } = req.params;

    const existing = db
      .prepare("SELECT * FROM snippets WHERE id = ?")
      .get(id);

    if (!existing) {
      return res.status(404).json({
        error: "Snippet not found.",
      });
    }

    const body = req.body;

    const title = body.title ?? existing.title;
    const content = body.content ?? existing.content;
    const url = body.url ?? existing.url;
    const category = body.category ?? existing.category;

    const tags =
      body.tags !== undefined
        ? body.tags
        : JSON.parse(existing.tags || "[]");

    const favorite =
      body.favorite !== undefined
        ? body.favorite
        : Boolean(existing.favorite);

    const pageTitle = body.pageTitle ?? existing.pageTitle ?? "";
    const domain = body.domain ?? "";
    const contextText = body.contextText ?? existing.contextText ?? "";

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof content !== "string" ||
      !content.trim() ||
      typeof url !== "string" ||
      typeof category !== "string" ||
      typeof favorite !== "boolean" ||
      typeof pageTitle !== "string" ||
      typeof domain !== "string" ||
      typeof contextText !== "string" ||
      !Array.isArray(tags) ||
      tags.length > 30 ||
      !tags.every((tag) => typeof tag === "string")
    ) {
      return res.status(400).json({
        error: "Invalid snippet data.",
      });
    }

    const updatedAt = new Date().toISOString();
    const finalDomain = domain.trim() || extractDomain(url);

    db.prepare(`
      UPDATE snippets
      SET title = ?,
          content = ?,
          url = ?,
          category = ?,
          tags = ?,
          favorite = ?,
          pageTitle = ?,
          domain = ?,
          contextText = ?,
          updatedAt = ?
      WHERE id = ?
    `).run(
      title.trim(),
      content.trim(),
      url.trim(),
      category.trim() || "Other",
      JSON.stringify(tags),
      favorite ? 1 : 0,
      pageTitle.trim(),
      finalDomain,
      contextText.trim(),
      updatedAt,
      id
    );

    const updated = db
      .prepare("SELECT * FROM snippets WHERE id = ?")
      .get(id);

    res.json(formatSnippet(updated));
  } catch (error) {
    console.error("Update snippet error:", error);
    res.status(500).json({
      error: "Failed to update snippet.",
    });
  }
});

// DELETE a snippet
app.delete("/api/snippets/:id", (req, res) => {
  try {
    const result = db
      .prepare("DELETE FROM snippets WHERE id = ?")
      .run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({
        error: "Snippet not found.",
      });
    }

    res.json({
      message: "Snippet deleted successfully.",
    });
  } catch (error) {
    console.error("Delete snippet error:", error);
    res.status(500).json({
      error: "Failed to delete snippet.",
    });
  }
});

// Unknown routes
app.use((req, res) => {
  res.status(404).json({
    error: "API route not found.",
  });
});

// Start backend
app.listen(PORT, () => {
  console.log(
    `SmartSnip backend running on http://localhost:${PORT}`
  );
});
