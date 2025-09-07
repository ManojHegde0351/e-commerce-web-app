const mongoose = require("mongoose")
const Product = require("../server/models/Product")

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/ecommerce"

const sampleProducts = [
  {
    name: "Wireless Headphones",
    price: 99.99,
    category: "Electronics",
    description: "High-quality wireless headphones with noise cancellation",
    image: "/uploads/wireless-headphones.png",
    inStock: true,
  },
  {
    name: "Smart Watch",
    price: 199.99,
    category: "Electronics",
    description: "Feature-rich smartwatch with health tracking",
    image: "/uploads/smartwatch-lifestyle.png",
    inStock: true,
  },
  {
    name: "Coffee Maker",
    price: 79.99,
    category: "Home",
    description: "Automatic drip coffee maker with programmable timer",
    image: "/uploads/modern-coffee-maker.png",
    inStock: true,
  },
  {
    name: "Running Shoes",
    price: 129.99,
    category: "Sports",
    description: "Comfortable running shoes with excellent cushioning",
    image: "/uploads/running-shoes-on-track.png",
    inStock: true,
  },
  {
    name: "Backpack",
    price: 49.99,
    category: "Fashion",
    description: "Durable backpack perfect for daily use",
    image: "/uploads/colorful-backpack-on-wooden-table.png",
    inStock: true,
  },
  {
    name: "Casual Denim Jacket",
    price: 59.99,
    category: "Fashion",
    description: "Classic denim jacket with a modern fit, perfect for layering.",
    image: "/uploads/product-placeholder.png",
    inStock: true,
  },
  {
    name: "Leather Ankle Boots",
    price: 129.99,
    category: "Fashion",
    description: "Premium leather boots with durable sole and sleek profile.",
    image: "/uploads/product-placeholder.png",
    inStock: true,
  },
  {
    name: "Crossbody Bag",
    price: 49.99,
    category: "Fashion",
    description: "Minimal crossbody bag with adjustable strap and magnetic closure.",
    image: "/uploads/product-placeholder.png",
    inStock: true,
  },
  {
    name: "White Sneakers",
    price: 39.99,
    category: "Fashion",
    description: "Comfortable everyday sneakers with cushioned insole.",
    image: "/uploads/product-placeholder.png",
    inStock: true,
  },
]

async function seedProducts() {
  try {
    await mongoose.connect(MONGODB_URI)
    console.log("Connected to MongoDB")

    await Product.deleteMany({})
    console.log("Cleared existing products")

    await Product.insertMany(sampleProducts)
    console.log("Sample products inserted successfully")

    await mongoose.disconnect()
    console.log("Database seeded and connection closed")
  } catch (error) {
    console.error("Error seeding database:", error)
    process.exit(1)
  }
}

seedProducts()
