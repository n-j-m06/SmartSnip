
import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../config/neon.js";
import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();

function createToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      name: user.name
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

// REGISTER
router.post("/register", async (req, res) => {
  try {
    const { name, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        error: "Name and password are required."
      });
    }

    const cleanName = name.trim();

    if (cleanName.length < 3 || cleanName.length > 50) {
      return res.status(400).json({
        error: "Name must contain between 3 and 50 characters."
      });
    }

    if (password.length < 8 || password.length > 72) {
      return res.status(400).json({
        error: "Password must contain between 8 and 72 characters."
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await pool.query(
      `INSERT INTO users (name, password_hash)
       VALUES ($1, $2)
       RETURNING id, name, created_at`,
      [cleanName, passwordHash]
    );

    const user = result.rows[0];
    const token = createToken(user);

    return res.status(201).json({
      message: "Account created successfully.",
      token,
      user
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        error: "This name is already registered. Please choose another."
      });
    }

    console.error("Registration error:", error.message);

    return res.status(500).json({
      error: "Unable to create account."
    });
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  try {
    const { name, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !password
    ) {
      return res.status(400).json({
        error: "Name and password are required."
      });
    }

    const result = await pool.query(
      `SELECT id, name, password_hash, created_at
       FROM users
       WHERE LOWER(name) = LOWER($1)`,
      [name.trim()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        error: "Invalid name or password."
      });
    }

    const user = result.rows[0];

    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        error: "Invalid name or password."
      });
    }

    const token = createToken(user);

    return res.json({
      message: "Login successful.",
      token,
      user: {
        id: user.id,
        name: user.name,
        created_at: user.created_at
      }
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      error: "Unable to log in."
    });
  }
});

// GET CURRENT USER
router.get("/me", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, created_at
       FROM users
       WHERE id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        error: "User account no longer exists."
      });
    }

    return res.json({
      user: result.rows[0]
    });
  } catch (error) {
    console.error("User verification error:", error.message);

    return res.status(500).json({
      error: "Unable to verify user."
    });
  }
});

export default router;
