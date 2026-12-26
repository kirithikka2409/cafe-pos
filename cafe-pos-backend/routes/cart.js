const express = require("express");
const router = express.Router();
const Cart = require("../models/Cart");
const { softAuth } = require("../middleware/authMiddleware");

// GET /cart
router.get("/", softAuth, async (req, res) => {
  try {
    if (req.user) {
      let cart = await Cart.findOne({
        where: { userId: req.user.id },
      });

      if (!cart) {
        cart = await Cart.create({
          userId: req.user.id,
          items: [],
        });
      }

      return res.json({ items: cart.items });
    }

    return res.json({ items: [] });
  } catch (err) {
    console.error("Cart fetch error:", err);
    return res.status(500).json({ message: "Failed to fetch cart" });
  }
});

// POST /cart
router.post("/", softAuth, async (req, res) => {
  try {
    const { items } = req.body;

    if (!Array.isArray(items)) {
      return res.status(400).json({ message: "Invalid cart items" });
    }

    if (req.user && req.user.id) {
      const userId = req.user.id;

      let cart = await Cart.findOne({
        where: { userId },
      });

      if (!cart) {
        cart = await Cart.create({ userId, items });
      } else {
        cart.items = items;
        await cart.save();
      }

      return res.json({ success: true, cart });
    }

    return res.json({ success: true });
  } catch (err) {
    console.error("Cart save error:", err);
    return res.status(500).json({ message: "Failed to save cart" });
  }
});

// DELETE /cart
router.delete("/", softAuth, async (req, res) => {
  try {
    if (req.user) {
      await Cart.update(
        { items: [] },
        { where: { userId: req.user.id } }
      );
    }

    return res.json({ success: true });
  } catch (err) {
    console.error("Cart clear error:", err);
    return res.status(500).json({ message: "Failed to clear cart" });
  }
});

module.exports = router;