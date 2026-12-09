

import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { randomUUID } from "crypto";
import OpenAI from "openai";
import db from "./config/database.js";
import { getPageMetadata } from "./utils/metadata.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173"
  })
);

app.use(express.json({ limit: "1mb" }));

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

function extractDomain(url) {
  if (!url) return "";

  try {
    const parsed = new URL(url);

    if (!["http:", "https:"].includes(parsed.protocol)) {
      return "";
    }

    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function validateMetadata({
  pageTitle = "",
  domain = "",
  contextText = ""
}) {
  return (
    typeof pageTitle === "string" &&
    pageTitle.length <= 300 &&
    typeof domain === "string" &&
    domain.length <= 255 &&
    typeof contextText === "string" &&
    contextText.length <= 5000
  );
}

function formatSnippet(item) {
  return {
    ...item,
    tags: JSON.parse(item.tags || "[]"),
    favorite: Boolean(item.favorite),
    pageTitle: item.pageTitle || "",
    domain: item.domain || "",
    contextText: item.contextText || "",
    aiSummary: item.aiSummary || "",
    aiKeyPoints: JSON.parse(item.aiKeyPoints || "[]"),
    aiTakeaways: JSON.parse(item.aiTakeaways || "[]"),
    summarizedAt: item.summarizedAt || ""
  };
}

app.get("/", (req, res) => {
  res.json({
    message: "SmartSnip backend is running successfully!"
  });
});

// WEBPAGE METADATA EXTRACTION
app.post("/api/metadata", async (req, res) => {
  try {
    const { url } = req.body;

    if (typeof url !== "string" || !url.trim()) {
      return res.status(400).json({
        error: "Please provide a webpage URL."
      });
    }

    const metadata = await getPageMetadata(url);

    res.json({
      success: true,
      metadata
    });
  } catch (error) {
    console.error("Metadata extraction error:", error.message);

    res.status(400).json({
      error: error.message || "Could not retrieve webpage metadata."
    });
  }
});

// GET ALL SNIPPETS
app.get("/api/snippets", (req, res) => {
  try {
    const rows = db
      .prepare("SELECT * FROM snippets ORDER BY createdAt DESC")
      .all();

    res.json(rows.map(formatSnippet));
  } catch (error) {
    console.error("Fetch error:", error);

    res.status(500).json({
      error: "Failed to fetch snippets."
    });
  }
});

// ADD SNIPPET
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
      contextText = ""
    } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof content !== "string" ||
      !content.trim()
    ) {
      return res.status(400).json({
        error: "Title and content are required."
      });
    }

    if (
      !Array.isArray(tags) ||
      tags.length > 30 ||
      !tags.every(
        (tag) => typeof tag === "string" && tag.length <= 50
      )
    ) {
      return res.status(400).json({
        error: "Invalid tags."
      });
    }

    if (
      typeof url !== "string" ||
      url.length > 2048 ||
      typeof category !== "string" ||
      category.length > 100 ||
      typeof favorite !== "boolean" ||
      !validateMetadata({ pageTitle, domain, contextText })
    ) {
      return res.status(400).json({
        error: "Invalid snippet metadata."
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
      error: "Failed to save snippet."
    });
  }
});

// AI SUMMARIZATION
app.post("/api/snippets/:id/summarize", async (req, res) => {
  try {
    if (!openai) {
      return res.status(503).json({
        error: "OpenAI API key is missing. Add OPENAI_API_KEY to backend .env."
      });
    }

    const { id } = req.params;

    const snippet = db
      .prepare("SELECT * FROM snippets WHERE id = ?")
      .get(id);

    if (!snippet) {
      return res.status(404).json({
        error: "Snippet not found."
      });
    }

    const sourceText = [
      `Title: ${snippet.title}`,
      `Original webpage title: ${snippet.pageTitle || ""}`,
      `Category: ${snippet.category || ""}`,
      `Content: ${snippet.content}`,
      `Research context: ${snippet.contextText || ""}`
    ].join("\n\n").slice(0, 18000);

    if (sourceText.trim().length < 30) {
      return res.status(400).json({
        error: "Not enough content to generate a useful summary."
      });
    }

    const response = await openai.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-5.4-mini",
      instructions: `
You are SmartSnip's research summarization assistant.

Summarize the supplied research accurately.
Do not invent facts or add information that is not present.
Keep technical terminology intact.
If information is unclear, do not guess.

Return ONLY valid JSON in this exact structure:
{
  "summary": "A concise summary in 3 to 5 sentences.",
  "keyPoints": [
    "Important point 1",
    "Important point 2",
    "Important point 3"
  ],
  "takeaways": [
    "Practical or conceptual takeaway 1",
    "Practical or conceptual takeaway 2"
  ]
}
      `,
      input: sourceText
    });

    const output = response.output_text;

    if (!output) {
      throw new Error("The AI returned an empty response.");
    }

    let result;

    try {
      const cleaned = output
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/, "")
        .trim();

      result = JSON.parse(cleaned);
    } catch {
      console.error("AI response was not valid JSON:", output);

      throw new Error("The AI returned an invalid summary format. Please retry.");
    }

    if (
      typeof result.summary !== "string" ||
      !Array.isArray(result.keyPoints) ||
      !Array.isArray(result.takeaways) ||
      !result.keyPoints.every((point) => typeof point === "string") ||
      !result.takeaways.every((point) => typeof point === "string")
    ) {
      throw new Error("The AI returned incomplete summary data.");
    }

    const summarizedAt = new Date().toISOString();

    db.prepare(`
      UPDATE snippets
      SET
        aiSummary = ?,
        aiKeyPoints = ?,
        aiTakeaways = ?,
        summarizedAt = ?,
        updatedAt = ?
      WHERE id = ?
    `).run(
      result.summary.slice(0, 5000),
      JSON.stringify(result.keyPoints.slice(0, 8)),
      JSON.stringify(result.takeaways.slice(0, 5)),
      summarizedAt,
      summarizedAt,
      id
    );

    const updated = db
      .prepare("SELECT * FROM snippets WHERE id = ?")
      .get(id);

    res.json({
      success: true,
      snippet: formatSnippet(updated)
    });
  } catch (error) {
    console.error("AI summarization error:", error);

    const status =
      error.status === 401 ? 502 :
      error.status === 429 ? 429 :
      500;

    res.status(status).json({
      error:
        error.status === 401
          ? "OpenAI rejected the API key. Check your backend .env."
          : error.status === 429
            ? "AI usage limit reached. Check your API billing or rate limits."
            : error.message || "Failed to generate AI summary."
    });
  }
});

// UPDATE SNIPPET
app.put("/api/snippets/:id", (req, res) => {
  try {
    const { id } = req.params;
    const body = req.body;

    const existing = db
      .prepare("SELECT * FROM snippets WHERE id = ?")
      .get(id);

    if (!existing) {
      return res.status(404).json({
        error: "Snippet not found."
      });
    }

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
    const domain = body.domain ?? existing.domain ?? "";
    const contextText = body.contextText ?? existing.contextText ?? "";

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof content !== "string" ||
      !content.trim() ||
      typeof url !== "string" ||
      url.length > 2048 ||
      typeof category !== "string" ||
      category.length > 100 ||
      typeof favorite !== "boolean" ||
      !validateMetadata({ pageTitle, domain, contextText }) ||
      !Array.isArray(tags) ||
      tags.length > 30 ||
      !tags.every(
        (tag) => typeof tag === "string" && tag.length <= 50
      )
    ) {
      return res.status(400).json({
        error: "Invalid snippet data."
      });
    }

    const updatedAt = new Date().toISOString();

    const finalDomain =
      domain.trim() ||
      extractDomain(url) ||
      existing.domain ||
      "";

    db.prepare(`
      UPDATE snippets
      SET
        title = ?,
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
      error: "Failed to update snippet."
    });
  }
});

// DELETE SNIPPET
app.delete("/api/snippets/:id", (req, res) => {
  try {
    const result = db
      .prepare("DELETE FROM snippets WHERE id = ?")
      .run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({
        error: "Snippet not found."
      });
    }

    res.json({
      message: "Snippet deleted successfully."
    });
  } catch (error) {
    console.error("Delete snippet error:", error);

    res.status(500).json({
      error: "Failed to delete snippet."
    });
  }
});

// UNKNOWN ROUTES
app.use((req, res) => {
  res.status(404).json({
    error: "API route not found."
  });
});

// GLOBAL ERROR HANDLER
app.use((error, req, res, next) => {
  console.error("Server error:", error);

  res.status(500).json({
    error: "Internal server error."
  });
});

app.listen(PORT, () => {
  console.log(
    `SmartSnip backend running on http://localhost:${PORT}`
  );
});
