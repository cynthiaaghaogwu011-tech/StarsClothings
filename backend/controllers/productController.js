const Product = require("../models/product.js");

const getProducts = async (req, res) => {
  try {
    const filter = {};
    if (typeof req.query.category === "string" && req.query.category) {
      filter.category = req.query.category;
    }
    if (typeof req.query.search === "string" && req.query.search.trim()) {
      const safe = req.query.search
        .trim()
        .slice(0, 50)
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.name = { $regex: safe, $options: "i" };
    }
    let sort = {};
    if (req.query.sort === "price_asc") {
      sort.price = 1; //ascending order
    } else if (req.query.sort === "price_desc") {
      sort.price = -1; //descending order.
    }
    const products = await Product.find(filter).sort(sort).select("-createdBy");
    res.status(200).json({
      message: "Products retrieved successfully!",
      data: products,
    });
  } catch (error) {
    console.error("GET PRODUCTS ERROR:", error);
    if (error.name === "CastError") {
      return res
        .status(400)
        .json({ message: "Invalid category ID", error: error.message });
    }
    res.status(500).json({
      message: "Failed to retrieve products.",
    });
  }
};

const createProduct = async (req, res) => {
  try {
    const product = await Product.create({
      ...req.body,
      createdBy: req.admin.id,
    });
    res.status(201).json({
      message: "Product created successfully!",
      data: product,
    });
  } catch (error) {
    console.error("CREATE PRODUCT ERROR:", error);
    if (error.name === "ValidationError") {
      return res
        .status(400)
        .json({ message: "Validation failed", error: error.message });
    }
    res.status(500).json({
      message: "Failed to create product.",
    });
  }
};

const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).select("-createdBy");
    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }
    res.json({
      message: "Product retrieved successfully!",
      data: product,
    });
  } catch (error) {
    console.error("GET PRODUCT BY ID ERROR:", error);
    if (error.name === "CastError") {
      return res
        .status(400)
        .json({ message: "Invalid product ID", error: error.message });
    }
    res.status(500).json({
      message: "Failed to retrieve product.",
      error: error.message,
    });
  }
};

const updateProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });
    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }
    res.json({
      message: "Product updated successfully!",
      data: product,
    });
  } catch (error) {
    console.error("UPDATE PRODUCT ERROR:", error);
    if (error.name === "CastError" || error.name === "ValidationError") {
      return res
        .status(400)
        .json({
          message: "Invalid or missing information provided",
          error: error.message,
        });
    }
    res.status(500).json({
      message: "Failed to update product.",
      error: error.message,
    });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }
    res.json({
      message: "Product deleted successfully!.",
    });
  } catch (error) {
    console.error("DELETE PRODUCT ERROR: ", error);
    if (error.name === "CastError") {
      return res
        .status(400)
        .json({ message: "Invalid product ID", error: error.message });
    }
    res.status(500).json({
      message: "Failed to delete product.",
      error: error.message,
    });
  }
};

module.exports = {
  getProducts,
  createProduct,
  getProductById,
  updateProduct,
  deleteProduct,
};
