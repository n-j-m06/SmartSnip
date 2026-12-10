
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { randomUUID } from "crypto";
import OpenAI from "openai";
import extensionRoutes from "./routes/extension.js";
import pool from "./config/neon.js";
import authRoutes from "./routes/auth.js";
import { authenticateToken } from "./middleware/auth.js";
import { getPageMetadata } from "./utils/metadata.js";
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;


const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174",
  "https://smart-snip-git-main-niranjan3.vercel.app",
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    if (origin.startsWith("chrome-extension://")) {
      return callback(null, true);
    }

    console.error("Blocked CORS origin:", origin);
    return callback(new Error("Origin not allowed by CORS."));
  }
}));


app.use(express.json({ limit: "1mb" }));
const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

// AUTHENTICATION ROUTES
app.use("/api/auth", authRoutes);
app.use("/api", extensionRoutes);
// HEALTH CHECK
app.get("/", (req, res) => {
  res.json({
    message: "SmartSnip backend is running successfully!"
  });
});

// EXTRACT WEBSITE DOMAIN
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

// VALIDATE METADATA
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

// FORMAT SNIPPET
function formatSnippet(item) {
  return {
    ...item,
    tags: Array.isArray(item.tags) ? item.tags : [],
    favorite: Boolean(item.favorite),
    pageTitle: item.pageTitle || "",
    domain: item.domain || "",
    contextText: item.contextText || "",
    aiSummary: item.aiSummary || "",
    aiKeyPoints: Array.isArray(item.aiKeyPoints)
      ? item.aiKeyPoints
      : [],
    aiTakeaways: Array.isArray(item.aiTakeaways)
      ? item.aiTakeaways
      : [],
    summarizedAt: item.summarizedAt || ""
  };
}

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

    return res.json({
      success: true,
      metadata
    });
  } catch (error) {
    console.error("Metadata extraction error:", error.message);

    return res.status(400).json({
      error: error.message || "Could not retrieve webpage metadata."
    });
  }
});

// ALL SNIPPET ROUTES BELOW REQUIRE LOGIN

// GET LOGGED-IN USER'S SNIPPETS
app.get("/api/snippets", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT *
       FROM snippets
       WHERE user_id = $1
       ORDER BY "createdAt" DESC`,
      [req.user.id]
    );

    return res.json(result.rows.map(formatSnippet));
  } catch (error) {
    console.error("Fetch snippets error:", error.message);

    return res.status(500).json({
      error: "Failed to fetch snippets."
    });
  }
});

// ADD SNIPPET
app.post("/api/snippets", authenticateToken, async (req, res) => {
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
        tag => typeof tag === "string" && tag.length <= 50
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

    const result = await pool.query(
      `INSERT INTO snippets (
        id,
        user_id,
        title,
        content,
        url,
        category,
        tags,
        favorite,
        "createdAt",
        "pageTitle",
        domain,
        "contextText"
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11, $12)
      RETURNING *`,
      [
        id,
        req.user.id,
        title.trim(),
        content.trim(),
        url.trim(),
        category.trim() || "Other",
        JSON.stringify(tags),
        favorite,
        createdAt,
        pageTitle.trim(),
        finalDomain,
        contextText.trim()
      ]
    );

    return res.status(201).json(formatSnippet(result.rows[0]));
  } catch (error) {
    console.error("Add snippet error:", error.message);

    return res.status(500).json({
      error: "Failed to save snippet."
    });
  }
});

// AI SUMMARIZATION
app.post(
  "/api/snippets/:id/summarize",
  authenticateToken,
  async (req, res) => {
    try {
      if (!openai) {
        return res.status(503).json({
          error: "OpenAI API key is missing."
        });
      }

      const { id } = req.params;

      const result = await pool.query(
        `SELECT *
         FROM snippets
         WHERE id = $1 AND user_id = $2`,
        [id, req.user.id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          error: "Snippet not found."
        });
      }

      const snippet = result.rows[0];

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

      let summaryData;

      try {
        const cleaned = output
          .replace(/^```json\s*/i, "")
          .replace(/^```\s*/i, "")
          .replace(/\s*```$/, "")
          .trim();

        summaryData = JSON.parse(cleaned);
      } catch {
        throw new Error("The AI returned an invalid summary format.");
      }

      if (
        typeof summaryData.summary !== "string" ||
        !Array.isArray(summaryData.keyPoints) ||
        !Array.isArray(summaryData.takeaways) ||
        !summaryData.keyPoints.every(point => typeof point === "string") ||
        !summaryData.takeaways.every(point => typeof point === "string")
      ) {
        throw new Error("The AI returned incomplete summary data.");
      }

      const summarizedAt = new Date().toISOString();

      const updated = await pool.query(
        `UPDATE snippets
         SET
           "aiSummary" = $1,
           "aiKeyPoints" = $2::jsonb,
           "aiTakeaways" = $3::jsonb,
           "summarizedAt" = $4,
           "updatedAt" = $4
         WHERE id = $5 AND user_id = $6
         RETURNING *`,
        [
          summaryData.summary.slice(0, 5000),
          JSON.stringify(summaryData.keyPoints.slice(0, 8)),
          JSON.stringify(summaryData.takeaways.slice(0, 5)),
          summarizedAt,
          id,
          req.user.id
        ]
      );

      return res.json({
        success: true,
        snippet: formatSnippet(updated.rows[0])
      });
    } catch (error) {
      console.error("AI summarization error:", error.message);

      const status =
        error.status === 401 ? 502 :
        error.status === 429 ? 429 :
        500;

      return res.status(status).json({
        error:
          error.status === 401
            ? "OpenAI rejected the API key. Check your backend .env."
            : error.status === 429
              ? "AI usage limit reached. Check your API billing or rate limits."
              : error.message || "Failed to generate AI summary."
      });
    }
  }
);

// UPDATE SNIPPET
app.put("/api/snippets/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const body = req.body;

    const existingResult = await pool.query(
      `SELECT *
       FROM snippets
       WHERE id = $1 AND user_id = $2`,
      [id, req.user.id]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({
        error: "Snippet not found."
      });
    }

    const existing = existingResult.rows[0];

    const title = body.title ?? existing.title;
    const content = body.content ?? existing.content;
    const url = body.url ?? existing.url;
    const category = body.category ?? existing.category;

    const tags = body.tags !== undefined
      ? body.tags
      : existing.tags;

    const favorite = body.favorite !== undefined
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
        tag => typeof tag === "string" && tag.length <= 50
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

    const updated = await pool.query(
      `UPDATE snippets
       SET
         title = $1,
         content = $2,
         url = $3,
         category = $4,
         tags = $5::jsonb,
         favorite = $6,
         "pageTitle" = $7,
         domain = $8,
         "contextText" = $9,
         "updatedAt" = $10
       WHERE id = $11 AND user_id = $12
       RETURNING *`,
      [
        title.trim(),
        content.trim(),
        url.trim(),
        category.trim() || "Other",
        JSON.stringify(tags),
        favorite,
        pageTitle.trim(),
        finalDomain,
        contextText.trim(),
        updatedAt,
        id,
        req.user.id
      ]
    );

    return res.json(formatSnippet(updated.rows[0]));
  } catch (error) {
    console.error("Update snippet error:", error.message);

    return res.status(500).json({
      error: "Failed to update snippet."
    });
  }
});

// DELETE SNIPPET
app.delete("/api/snippets/:id", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `DELETE FROM snippets
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Snippet not found."
      });
    }

    return res.json({
      message: "Snippet deleted successfully."
    });
  } catch (error) {
    console.error("Delete snippet error:", error.message);

    return res.status(500).json({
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
  console.error("Server error:", error.message);

  res.status(500).json({
    error: "Internal server error."
  });
});

// START SERVER
app.listen(PORT, () => {
  console.log(`SmartSnip backend running on http://localhost:${PORT}`);
});
