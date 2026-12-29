const express = require("express");
const router = express.Router();

const Product = require("../models/product");
const upload = require("../middleware/upload");

// ================= GET ALL PRODUCTS =================
router.get("/", async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });

    res.status(200).json(products);
  } catch (err) {
    console.log("FETCH PRODUCT ERROR:", err);

    res.status(500).json({
      success: false,
      msg: "Fetch failed",
    });
  }
});

// ================= ADD PRODUCT =================
router.post(
  "/add",
  upload.fields([
    { name: "images", maxCount: 5 },
    { name: "videos", maxCount: 2 },
  ]),
  async (req, res) => {
    try {
      console.log("UPLOADED FILES:", req.files);

      const { name, price, quantity, quote } = req.body;

      if (!name || price === undefined || quantity === undefined) {
        return res.status(400).json({
          success: false,
          msg: "Name, price and quantity are required",
        });
      }

      const images = req.files?.images
        ? req.files.images.map((file) => file.filename)
        : [];

      const videos = req.files?.videos
        ? req.files.videos.map((file) => file.filename)
        : [];

      const product = await Product.create({
        name,
        price: Number(price),
        quantity: Number(quantity),
        quote: quote || "",
        images,
        videos,
      });

      // Notify connected clients
      if (req.io) {
        req.io.emit("newProduct", product);
      }

      res.status(201).json({
        success: true,
        msg: "Product added successfully",
        product,
      });
    } catch (err) {
      console.log("ADD PRODUCT ERROR:", err);

      res.status(500).json({
        success: false,
        msg: err.message || "Add failed",
      });
    }
  },
);

// ================= UPDATE PRODUCT =================
router.put("/update/:id", async (req, res) => {
  try {
    const { price, quantity } = req.body;

    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      {
        price: Number(price),
        quantity: Number(quantity),
      },
      { new: true, runValidators: true },
    );

    if (!updatedProduct) {
      return res.status(404).json({
        success: false,
        msg: "Product not found",
      });
    }

    if (req.io) {
      req.io.emit("productUpdated", updatedProduct);
    }

    res.json({
      success: true,
      product: updatedProduct,
    });
  } catch (err) {
    console.log("UPDATE ERROR:", err);

    res.status(500).json({
      success: false,
      msg: "Update failed",
    });
  }
});

// ================= DELETE PRODUCT =================
router.delete("/delete/:id", async (req, res) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        msg: "Product not found",
      });
    }

    if (req.io) {
      req.io.emit("productDeleted", deleted._id);
    }

    res.json({
      success: true,
      msg: "Product deleted successfully",
    });
  } catch (err) {
    console.log("DELETE ERROR:", err);

    res.status(500).json({
      success: false,
      msg: "Delete failed",
    });
  }
});

module.exports = router;
