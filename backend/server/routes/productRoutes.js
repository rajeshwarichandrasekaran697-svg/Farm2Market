const express = require("express");
const router = express.Router();
const { Readable } = require("stream");

const Product = require("../models/product");
const upload = require("../middleware/upload");
const cloudinary = require("../config/cloudinary");

const auth = require("../middleware/auth");
const adminMiddleware = require("../middleware/admin");

// ================= CLOUDINARY UPLOAD =================

const uploadToCloudinary = (file, resourceType, folder) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: resourceType,
        folder,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      },
    );

    Readable.from(file.buffer).pipe(stream);
  });
};

// ================= ROLE CHECK =================

const farmerOrAdmin = (req, res, next) => {
  if (req.user.role !== "farmer" && req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      msg: "Farmer or admin access only",
    });
  }

  next();
};

// ================= PRODUCT OWNERSHIP =================

const checkProductAccess = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        msg: "Product not found",
      });
    }

    if (req.user.role === "admin") {
      req.product = product;
      return next();
    }

    if (!product.farmerId || product.farmerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        msg: "You can manage only your own products",
      });
    }

    req.product = product;
    next();
  } catch (err) {
    console.log("PRODUCT ACCESS ERROR:", err);

    res.status(500).json({
      success: false,
      msg: "Product access check failed",
    });
  }
};

// ================= GET ALL PRODUCTS =================

router.get("/", async (req, res) => {
  try {
    const products = await Product.find().sort({
      createdAt: -1,
    });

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
  auth,
  farmerOrAdmin,
  upload.fields([
    { name: "images", maxCount: 5 },
    { name: "videos", maxCount: 2 },
  ]),
  async (req, res) => {
    try {
      const { name, price, quantity, quote } = req.body;

      const parsedPrice = Number(price);
      const parsedQuantity = Number(quantity);

      if (
        !name ||
        price === undefined ||
        quantity === undefined ||
        !Number.isFinite(parsedPrice) ||
        !Number.isFinite(parsedQuantity) ||
        parsedPrice < 0 ||
        parsedQuantity < 0
      ) {
        return res.status(400).json({
          success: false,
          msg: "Valid name, price and quantity are required",
        });
      }

      const images = [];
      const videos = [];

      if (req.files?.images) {
        for (const file of req.files.images) {
          const imageUrl = await uploadToCloudinary(
            file,
            "image",
            "farm2market/images",
          );

          images.push(imageUrl);
        }
      }

      if (req.files?.videos) {
        for (const file of req.files.videos) {
          const videoUrl = await uploadToCloudinary(
            file,
            "video",
            "farm2market/videos",
          );

          videos.push(videoUrl);
        }
      }

      const product = await Product.create({
        name: name.trim(),
        price: parsedPrice,
        quantity: parsedQuantity,
        quote: quote || "",
        images,
        videos,
        farmerId: req.user.role === "farmer" ? req.user.id : undefined,
      });

      if (req.io) {
        req.io.emit("newProduct", product);
      }

      res.status(201).json({
        success: true,
        msg: "Product added successfully",
        product,
      });
    } catch (err) {
      console.log("CLOUDINARY PRODUCT UPLOAD ERROR:", err);

      res.status(500).json({
        success: false,
        msg: err.message || "Product upload failed",
      });
    }
  },
);

// ================= UPDATE PRODUCT =================

router.put(
  "/update/:id",
  auth,
  farmerOrAdmin,
  checkProductAccess,
  async (req, res) => {
    try {
      const { price, quantity } = req.body;

      const updates = {};

      if (price !== undefined) {
        const parsedPrice = Number(price);

        if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
          return res.status(400).json({
            success: false,
            msg: "Invalid price",
          });
        }

        updates.price = parsedPrice;
      }

      if (quantity !== undefined) {
        const parsedQuantity = Number(quantity);

        if (!Number.isFinite(parsedQuantity) || parsedQuantity < 0) {
          return res.status(400).json({
            success: false,
            msg: "Invalid quantity",
          });
        }

        updates.quantity = parsedQuantity;
      }

      const updatedProduct = await Product.findByIdAndUpdate(
        req.params.id,
        { $set: updates },
        { new: true, runValidators: true },
      );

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
  },
);

// ================= DELETE PRODUCT =================

router.delete(
  "/delete/:id",
  auth,
  farmerOrAdmin,
  checkProductAccess,
  async (req, res) => {
    try {
      const deleted = await Product.findByIdAndDelete(req.params.id);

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
  },
);

module.exports = router;
