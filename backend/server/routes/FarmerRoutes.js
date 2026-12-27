const router = require("express").Router();
const User = require("../models/User");
const Product = require("../models/product");

router.get("/profile/:id", async (req, res) => {

  try {

    const farmer = await User.findById(req.params.id);

    const products = await Product.find({
      sellerId: req.params.id
    });

    res.json({
      farmer,
      products
    });

  } catch (err) {

    console.log(err);
    res.status(500).json({ message: "Server Error" });

  }

});

module.exports = router;