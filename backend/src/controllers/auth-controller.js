import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/user-model.js";

// POST /auth/register
export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body ?? {};

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ error: { message: "name, email and password are required" } });
    }
    if (typeof password !== "string" || password.length < 6) {
      return res.status(400).json({
        error: { message: "Password must be at least 6 characters" },
      });
    }

    const existing = await User.findOne({
      email: String(email).trim().toLowerCase(),
    });
    if (existing) {
      return res
        .status(409)
        .json({ error: { message: "Email is already registered" } });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash });

    res.status(201).json(user);
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({ error: { message: err.message } });
    }
    if (err.code === 11000) {
      return res
        .status(409)
        .json({ error: { message: "Email is already registered" } });
    }
    next(err);
  }
}

// POST /auth/login
export async function login(req, res, next) {
  try {
    const { email, password } = req.body ?? {};
    const invalid = () =>
      res.status(401).json({ error: { message: "Invalid email or password" } });

    if (typeof email !== "string" || typeof password !== "string") {
      return invalid();
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) return invalid();

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return invalid();

    const token = jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN,
    });

    res.json({ token, user });
  } catch (err) {
    next(err);
  }
}

// GET /auth/me  (runs after the auth middleware)
export async function me(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res
        .status(401)
        .json({ error: { message: "Invalid or expired token" } });
    }
    res.json(user);
  } catch (err) {
    next(err);
  }
}