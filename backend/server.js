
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

const allowedFrontend = process.env.FRONTEND_URL || "http://localhost:5173";

app.use(
  cors({
    origin(origin, callback) {
      // Allow browser requests without an Origin header,
      // the configured frontend, and locally installed extensions.
      if (
        !origin ||
        origin === allowedFrontend ||
        origin === "http://127.0.0.1:5173" ||
        origin.startsWith("chrome-extension://")
      ) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed by CORS."));
    }
  })
);

app.use(express.json({ limit: "2mb" }));

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

// --------------------------------------------------
// GENERAL HELPERS
// --------------------------------------------------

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

// --------------------------------------------------
// TEXT INTELLIGENCE
// --------------------------------------------------

const STOPWORDS = new Set([
  "about", "above", "after", "again", "against", "also",
  "among", "because", "been", "before", "being", "below",
  "between", "both", "could", "does", "doing", "during",
  "each", "from", "further", "have", "having", "here",
  "hers", "him", "himself", "into", "itself", "just",
  "more", "most", "other", "over", "same", "should",
  "some", "such", "than", "that", "their", "theirs",
  "them", "themselves", "then", "there", "these", "they",
  "this", "those", "through", "under", "until", "very",
  "what", "when", "where", "which", "while", "with",
  "would", "your", "yours", "yourself", "yourselves",
  "www", "http", "https", "com", "org", "html",
  "page", "home", "click", "read", "learn", "using",
  "used", "use", "make", "made", "many", "much",
  "one", "two", "three", "first", "new", "may",
  "can", "will", "not", "all", "any", "are", "was",
  "were", "has", "had", "its", "our", "out", "you",
  "for", "and", "the", "but", "who", "why", "how",
  "from", "his", "her", "she", "him", "its", "get",
  "got", "does", "did", "don", "now", "per", "via"
]);

const CATEGORY_KEYWORDS = {
  "AI & ML": [
    "artificial intelligence", "machine learning", "deep learning",
    "neural network", "generative ai", "large language model",
    "transformer", "computer vision", "natural language processing",
    "nlp", "reinforcement learning", "llm", "chatbot",
    "tensorflow", "pytorch", "classification", "regression",
    "embedding", "vector database", "agentic ai"
  ],

  Programming: [
    "programming", "javascript", "python", "java", "c++",
    "typescript", "react", "node.js", "express", "api",
    "software development", "source code", "algorithm",
    "data structure", "debugging", "compiler", "git",
    "github", "database", "sql", "html", "css"
  ],

  Technology: [
    "technology", "software", "hardware", "cloud computing",
    "cybersecurity", "blockchain", "internet of things",
    "iot", "robotics", "virtual reality", "augmented reality",
    "operating system", "networking", "computer"
  ],

  Research: [
    "research paper", "journal", "methodology", "experiment",
    "literature review", "hypothesis", "research study",
    "academic", "publication", "citation", "findings",
    "scientific study", "survey"
  ],

  Education: [
    "education", "university", "college", "student",
    "course", "curriculum", "learning", "teaching",
    "lecture", "tutorial", "exam", "scholarship",
    "classroom", "academic"
  ],

  Business: [
    "business", "entrepreneurship", "startup", "marketing",
    "finance", "investment", "revenue", "management",
    "economics", "market", "customer", "strategy",
    "company", "industry", "sales"
  ],

  Science: [
    "science", "physics", "chemistry", "biology",
    "astronomy", "mathematics", "scientific", "experiment",
    "molecule", "genetics", "climate", "environment",
    "space", "energy"
  ],

  Sports: [
    "football", "soccer", "cricket", "basketball",
    "tennis", "athlete", "player", "championship",
    "tournament", "league", "goal", "match",
    "coach", "fifa", "uefa", "olympics"
  ]
};

function normalizeText(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(text) {
  return normalizeText(text)
    .split(/\s+/)
    .filter(word =>
      word.length >= 3 &&
      !STOPWORDS.has(word) &&
      !/^\d+$/.test(word)
    );
}

// Extract frequently occurring meaningful terms.
function generateTags(title, content) {
  const titleWords = tokenize(title);
  const contentWords = tokenize(String(content).slice(0, 15000));

  const frequency = new Map();

  // Title words receive extra weight.
  titleWords.forEach(word => {
    frequency.set(word, (frequency.get(word) || 0) + 4);
  });

  contentWords.forEach(word => {
    frequency.set(word, (frequency.get(word) || 0) + 1);
  });

  // Prefer meaningful multi-word phrases.
  const phrases = normalizeText(title)
    .split(/\s+/)
    .filter(word =>
      word.length >= 3 &&
      !STOPWORDS.has(word) &&
      !/^\d+$/.test(word)
    );

  const phraseCounts = new Map();

  for (let i = 0; i < phrases.length - 1; i++) {
    const phrase = `${phrases[i]} ${phrases[i + 1]}`;

    phraseCounts.set(
      phrase,
      (phraseCounts.get(phrase) || 0) + 6
    );
  }

  const rankedWords = [...frequency.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([word]) => word);

  const rankedPhrases = [...phraseCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([phrase]) => phrase);

  const tags = [];
  const seen = new Set();

  for (const phrase of rankedPhrases) {
    if (tags.length >= 4) break;

    if (!seen.has(phrase)) {
      tags.push(phrase);
      seen.add(phrase);
    }
  }

  for (const word of rankedWords) {
    if (tags.length >= 8) break;

    if (!seen.has(word)) {
      tags.push(word);
      seen.add(word);
    }
  }

  return tags;
}

// Predict category using weighted keyword matching.
function predictCategory(title, content, url = "") {
  const combined = normalizeText(
    `${title} ${title} ${String(content).slice(0, 12000)} ${url}`
  );

  const scores = {};

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    let score = 0;

    for (const keyword of keywords) {
      const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`\\b${escaped}\\b`, "g");
      const matches = combined.match(regex);

      if (matches) {
        score += matches.length * (
          title.toLowerCase().includes(keyword) ? 4 : 1
        );
      }
    }

    scores[category] = score;
  }

  const ranked = Object.entries(scores)
    .sort((a, b) => b[1] - a[1]);

  const [bestCategory, bestScore] = ranked[0];
  const totalScore = ranked.reduce((sum, item) => sum + item[1], 0);

  if (bestScore === 0) {
    return {
      category: "Other",
      confidence: 0,
      scores
    };
  }

  const confidence = Math.round(
    (bestScore / totalScore) * 100
  );

  return {
    category: bestCategory,
    confidence,
    scores
  };
}

// --------------------------------------------------
// DUPLICATE DETECTION HELPERS
// --------------------------------------------------

function jaccardSimilarity(textA, textB) {
  const a = new Set(tokenize(textA));
  const b = new Set(tokenize(textB));

  if (!a.size || !b.size) return 0;

  let intersection = 0;

  for (const word of a) {
    if (b.has(word)) intersection++;
  }

  const union = new Set([...a, ...b]).size;

  return union ? (intersection / union) * 100 : 0;
}

// --------------------------------------------------
// HEALTH CHECK
// --------------------------------------------------

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "SmartSnip backend is running successfully!"
  });
});

// --------------------------------------------------
// AUTOMATIC WEBPAGE METADATA
// --------------------------------------------------

app.post("/api/metadata", async (req, res) => {
  try {
    const { url } = req.body;

    if (typeof url !== "string" || !url.trim()) {
      return res.status(400).json({
        success: false,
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
      success: false,
      error: error.message || "Could not retrieve webpage metadata."
    });
  }
});

// --------------------------------------------------
// AUTOMATIC TAGS AND CATEGORY SUGGESTIONS
// --------------------------------------------------

app.post("/api/intelligence/suggest", (req, res) => {
  try {
    const {
      title = "",
      content = "",
      url = ""
    } = req.body;

    if (
      typeof title !== "string" ||
      typeof content !== "string" ||
      typeof url !== "string"
    ) {
      return res.status(400).json({
        success: false,
        error: "Title, content and URL must be text."
      });
    }

    if (!title.trim() || !content.trim()) {
      return res.status(400).json({
        success: false,
        error: "Title and content are required."
      });
    }

    const tags = generateTags(title, content);

    const prediction = predictCategory(title, content, url);

    res.json({
      success: true,
      suggestions: {
        category: prediction.category,
        confidence: prediction.confidence,
        tags,
        categoryScores: prediction.scores
      }
    });

  } catch (error) {
    console.error("Intelligence suggestion error:", error);

    res.status(500).json({
      success: false,
      error: "Could not generate research suggestions."
    });
  }
});

// --------------------------------------------------
// GET ALL SNIPPETS
// --------------------------------------------------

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

// --------------------------------------------------
// CHECK FOR DUPLICATES
// --------------------------------------------------

app.post("/api/snippets/check-duplicates", (req, res) => {
  try {
    const {
      title = "",
      content = "",
      url = "",
      excludeId = null
    } = req.body;

    if (
      typeof title !== "string" ||
      typeof content !== "string" ||
      typeof url !== "string"
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid duplicate-check data."
      });
    }

    const snippets = db
      .prepare("SELECT * FROM snippets")
      .all()
      .filter(item => item.id !== excludeId);

    const matches = snippets.map(item => {
      const exactUrlMatch =
        Boolean(url) &&
        Boolean(item.url) &&
        url.trim().toLowerCase() === item.url.trim().toLowerCase();

      const titleSimilarity = jaccardSimilarity(
        title,
        item.title
      );

      const contentSimilarity = jaccardSimilarity(
        content,
        item.content
      );

      let similarity =
        titleSimilarity * 0.4 +
        contentSimilarity * 0.6;

      if (exactUrlMatch) {
        similarity = Math.max(similarity, 100);
      }

      return {
        ...formatSnippet(item),
        similarity: Math.round(similarity),
        titleSimilarity: Math.round(titleSimilarity),
        contentSimilarity: Math.round(contentSimilarity),
        exactUrlMatch
      };
    })
    .filter(item => item.similarity >= 60)
    .sort((a, b) => b.similarity - a.similarity);

    res.json({
      success: true,
      threshold: 60,
      hasDuplicates: matches.length > 0,
      totalMatches: matches.length,
      matches: matches.slice(0, 5)
    });

  } catch (error) {
    console.error("Duplicate check error:", error);

    res.status(500).json({
      success: false,
      error: "Failed to check for duplicates."
    });
  }
});

// --------------------------------------------------
// ADD SNIPPET
// --------------------------------------------------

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

// --------------------------------------------------
// AI SUMMARIZATION
// --------------------------------------------------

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
      !result.keyPoints.every(point => typeof point === "string") ||
      !result.takeaways.every(point => typeof point === "string")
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

// --------------------------------------------------
// UPDATE SNIPPET
// --------------------------------------------------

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
      !tags.every(tag => typeof tag === "string" && tag.length <= 50)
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

// --------------------------------------------------
// DELETE SNIPPET
// --------------------------------------------------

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
      success: true,
      message: "Snippet deleted successfully."
    });

  } catch (error) {
    console.error("Delete snippet error:", error);

    res.status(500).json({
      error: "Failed to delete snippet."
    });
  }
});

// --------------------------------------------------
// UNKNOWN ROUTES
// --------------------------------------------------

app.use((req, res) => {
  res.status(404).json({
    error: "API route not found."
  });
});

// --------------------------------------------------
// GLOBAL ERROR HANDLER
// --------------------------------------------------

app.use((error, req, res, next) => {
  console.error("Server error:", error);

  res.status(500).json({
    error: "Internal server error."
  });
});

// --------------------------------------------------
// START SERVER
// --------------------------------------------------

app.listen(PORT, () => {
  console.log(
    `SmartSnip backend running on http://localhost:${PORT}`
  );
});
