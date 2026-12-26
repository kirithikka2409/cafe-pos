
const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const { verifyToken, verifyAdmin } = require("../middleware/authMiddleware");

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured in .env");
  }
  return secret;
};

/* ================= LOGIN USER ================= */
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: "Username and password required" });
    }

    const user = await User.findOne({ where: { username } });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      getJwtSecret(),
      { expiresIn: "1d" }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("Login error:", err.message);
    res.status(500).json({ message: "Login failed" });
  }
});

/* ================= ADMIN CREATE COUNTER USER ================= */
router.post("/create-user", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { name, username, password } = req.body;

    if (!name || !username || !password) {
      return res.status(400).json({ message: "All fields required" });
    }

    const existing = await User.findOne({ where: { username } });

    if (existing) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      name,
      username,
      password: hashedPassword,
      role: "counter",
    });

    res.json({
      message: "Counter user created successfully",
      user: {
        id: newUser.id,
        name: newUser.name,
        username: newUser.username,
        role: newUser.role,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to create user" });
  }
});

/* ================= FETCH STAFF ================= */
router.get("/staff", verifyToken, async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: ["id", "name", "username", "role"],
    });

    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch staff" });
  }
});

/* ================= DELETE STAFF ================= */
router.delete("/staff/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    await user.destroy();

    res.json({ message: "Staff deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete staff" });
  }
});

/* ================= UPDATE STAFF ================= */
router.put("/staff/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { name, username, role } = req.body;

    const user = await User.findByPk(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (username && username !== user.username) {
      const existing = await User.findOne({ where: { username } });

      if (existing) {
        return res.status(400).json({ message: "Username already exists" });
      }
    }

    user.name = name || user.name;
    user.username = username || user.username;

    if (role && ["admin", "counter"].includes(role)) {
      user.role = role;
    }

    await user.save();

    res.json({
      message: "Staff updated",
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        role: user.role,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update staff" });
  }
});

module.exports = router;
