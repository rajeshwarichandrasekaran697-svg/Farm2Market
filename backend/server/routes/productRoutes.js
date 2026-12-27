const express = require("express");
const router = express.Router();
const Product = require("../models/product");
const upload = require("../middleware/upload");

/* ✅ GET ALL PRODUCTS (FOR BOTH FARMER + BUYER) */
router.get("/", async(req,res)=>{
  try{
    const data = await Product.find().sort({createdAt:-1});
    res.json(data);
  }catch(err){
    res.status(500).json({msg:"Fetch failed"});
  }
});
/* ✅ ADD PRODUCT */
router.post("/add",
  upload.fields([
    { name: "images", maxCount: 5 },
    { name: "videos", maxCount: 2 }
  ]),
  async(req,res)=>{

    try{

      console.log("FILES:", req.files); // 🔥 DEBUG

      const { name, price, quantity } = req.body;

      // ✅ SAFE ACCESS
      const images = req.files?.images
        ? req.files.images.map(f => f.filename)
        : [];

      const videos = req.files?.videos
        ? req.files.videos.map(f => f.filename)
        : [];

      console.log("VIDEOS ARRAY:", videos); // 🔥 CHECK

      const product = await Product.create({
        name,
        price: Number(price),
        quantity: Number(quantity),
        images,
        videos
      });

      res.json(product);

    }catch(err){
      console.log("ERROR:", err);
      res.status(500).json({msg:"Add failed"});
    }
});
/* ✅ UPDATE PRODUCT */
router.put("/update/:id", async (req, res) => {
  try {
    const { price, quantity } = req.body;

    console.log("UPDATE HIT 🔥", req.body); // debug

    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      {
        price: Number(price),
        quantity: Number(quantity)
      },
      { new: true } // 🔥 important
    );

    if (!updatedProduct) {
      return res.status(404).json({ msg: "Product not found" });
    }

    // 🔥 REAL-TIME UPDATE
    req.io.emit("productUpdated");

    res.json({
      success: true,
      product: updatedProduct
    });

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: "Update failed" });
  }
});
/* ✅ DELETE */
router.delete("/delete/:id", async(req,res)=>{
  try{
    const deleted = await Product.findByIdAndDelete(req.params.id);

    if(!deleted){
      return res.status(404).json({msg:"Not found"});
    }

    req.io.emit("productDeleted", deleted._id);

    res.json({msg:"Deleted"});

  }catch(err){
    res.status(500).json({msg:"Delete failed"});
  }
});

module.exports = router;