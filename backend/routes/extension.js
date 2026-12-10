
import express from "express";
import OpenAI from "openai";
import pool from "../config/neon.js";
import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

function getWords(text) {
  return new Set(
    String(text || "")
      .toLowerCase()
      .match(/[a-z0-9]+/g) || []
  );
}

function calculateSimilarity(first, second) {
  const a = getWords(first);
  const b = getWords(second);

  if (!a.size || !b.size) return 0;

  const intersection = [...a].filter(word => b.has(word)).length;
  const union = new Set([...a, ...b]).size;

  return Math.round((intersection / union) * 100);
}

// AI CATEGORY AND TAG SUGGESTIONS
router.post(
  "/intelligence/suggest",
  authenticateToken,
  async (req, res) => {
    try {
      const { title, content, url = "" } = req.body;

      if (
        typeof title !== "string" ||
        !title.trim() ||
        typeof content !== "string" ||
        !content.trim()
      ) {
        return res.status(400).json({
          success: false,
          error: "Title and content are required."
        });
      }

      if (!openai) {
        return res.status(503).json({
          success: false,
          error: "AI suggestions require an OpenAI API key."
        });
      }

      const response = await openai.responses.create({
        model: process.env.OPENAI_MODEL || "gpt-5.4-mini",
        instructions: `
You are SmartSnip's research categorization assistant.

Choose exactly one category from:
AI & ML, Programming, Technology, Research,
Education, Business, Science, Sports, Other.

Suggest up to 5 concise research tags.

Return only valid JSON:
{
  "category": "AI & ML",
  "tags": ["machine learning", "neural networks"],
  "confidence": 90
}

Confidence must be an integer from 0 to 100.
        `,
        input: `Title: ${title}\nURL: ${url}\nContent: ${content.slice(0, 5000)}`
      });

      const cleaned = response.output_text
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/, "")
        .trim();

      const suggestions = JSON.parse(cleaned);

      const allowedCategories = [
        "AI & ML",
        "Programming",
        "Technology",
        "Research",
        "Education",
        "Business",
        "Science",
        "Sports",
        "Other"
      ];

      if (
        !allowedCategories.includes(suggestions.category) ||
        !Array.isArray(suggestions.tags)
      ) {
        throw new Error("Invalid AI suggestion format.");
      }

      return res.json({
        success: true,
        suggestions: {
          category: suggestions.category,
          tags: suggestions.tags
            .filter(tag => typeof tag === "string")
            .slice(0, 5),
          confidence: Math.max(
            0,
            Math.min(100, Number(suggestions.confidence) || 0)
          )
        }
      });
    } catch (error) {
  console.error("Extension suggestion error:", error.message);

  return res.json({
    success: false,
    error: null,
    suggestion: null
  });
}
  }
);

// CHECK DUPLICATES FOR THE LOGGED-IN USER
router.post(
  "/snippets/check-duplicates",
  authenticateToken,
  async (req, res) => {
    try {
      const { title, content } = req.body;

      if (
        typeof title !== "string" ||
        !title.trim() ||
        typeof content !== "string" ||
        !content.trim()
      ) {
        return res.status(400).json({
          success: false,
          error: "Title and content are required."
        });
      }

      const result = await pool.query(
        `SELECT id, title, content, domain
         FROM snippets
         WHERE user_id = $1`,
        [req.user.id]
      );

      const incomingText = `${title} ${content}`;

      const matches = result.rows
        .map(snippet => {
          const titleSimilarity = calculateSimilarity(
            title,
            snippet.title
          );

          const contentSimilarity = calculateSimilarity(
            content,
            snippet.content
          );

          const similarity = Math.round(
            titleSimilarity * 0.4 + contentSimilarity * 0.6
          );

          return {
            id: snippet.id,
            title: snippet.title,
            domain: snippet.domain || "",
            similarity
          };
        })
        .filter(item => item.similarity >= 45)
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, 5);

      return res.json({
        success: true,
        hasDuplicates: matches.length > 0,
        matches
      });
    } catch (error) {
      console.error("Duplicate check error:", error.message);

      return res.status(500).json({
        success: false,
        error: "Could not check for duplicate snippets."
      });
    }
  }
);

export default router;
