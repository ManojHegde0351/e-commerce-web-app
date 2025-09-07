const express = require("express")
const cors = require("cors")
const jwt = require("jsonwebtoken")
const mongoose = require("mongoose")
const path = require("path")

const User = require("./models/User")
const Product = require("./models/Product")
const Cart = require("./models/cart")

const app = express()
const PORT = process.env.PORT || 3001
const JWT_SECRET = process.env.JWT_SECRET || "ejejejejasduopqfbivsdaliauwebgrjkgrwPUIG"
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/ecommerce"

mongoose
  .connect(MONGODB_URI)
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => console.error("MongoDB connection error:", err))


app.use(cors())
app.use(express.json())
app.use(express.static(path.join(__dirname, "../public")))

function transformCartItems(cart) {
  if (!cart || !Array.isArray(cart.items)) return []
  return cart.items
    .filter((item) => item && item.productId)
    .map((item) => ({
      productId: item.productId._id,
      quantity: item.quantity,
      product: item.productId,
    }))
}

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"]
  const token = authHeader && authHeader.split(" ")[1]

  if (!token) {
    return res.status(401).json({ error: "Access token required" })
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: "Invalid or expired token" })
    }
    req.user = user
    next()
  })
}

app.post("/api/auth/signup", async (req, res) => {
  try {
    const { email, password, name } = req.body

    const existingUser = await User.findOne({ email })
    if (existingUser) {
      return res.status(400).json({ error: "User already exists" })
    }

    const user = new User({ email, password, name })
    await user.save()

    const token = jwt.sign({ userId: user._id, email: user.email }, JWT_SECRET, { expiresIn: "24h" })

    res.status(201).json({
      message: "User created successfully",
      token,
      user: { id: user._id, email: user.email, name: user.name },
    })
  } catch (error) {
    console.error("Signup error:", error)
    res.status(500).json({ error: "Server error" })
  }
})

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body

    const user = await User.findOne({ email })
    if (!user) {
      return res.status(400).json({ error: "Invalid credentials" })
    }

    const isValidPassword = await user.comparePassword(password)
    if (!isValidPassword) {
      return res.status(400).json({ error: "Invalid credentials" })
    }

    const token = jwt.sign({ userId: user._id, email: user.email }, JWT_SECRET, { expiresIn: "24h" })

    res.json({
      message: "Login successful",
      token,
      user: { id: user._id, email: user.email, name: user.name },
    })
  } catch (error) {
    console.error("Login error:", error)
    res.status(500).json({ error: "Server error" })
  }
})
app.get("/api/products", async (req, res) => {
  try {
    const { category, minPrice, maxPrice, search } = req.query
    const query = {}

    if (category && category !== "all") {
      query.category = new RegExp(category, "i")
    }

    if (minPrice || maxPrice) {
      query.price = {}
      if (minPrice) query.price.$gte = Number.parseFloat(minPrice)
      if (maxPrice) query.price.$lte = Number.parseFloat(maxPrice)
    }

    if (search) {
      query.$text = { $search: search }
    }

    const products = await Product.find(query)
    res.json(products)
  } catch (error) {
    console.error("Products fetch error:", error)
    res.status(500).json({ error: "Server error" })
  }
})

app.get("/api/products/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
    if (!product) {
      return res.status(404).json({ error: "Product not found" })
    }
    res.json(product)
  } catch (error) {
    console.error("Product fetch error:", error)
    res.status(500).json({ error: "Server error" })
  }
})
app.get("/api/cart", authenticateToken, async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.user.userId }).populate("items.productId")
    if (!cart) {
      return res.json([])
    }

    const filteredItems = cart.items.filter((item) => item.productId)
    if (filteredItems.length !== cart.items.length) {
      cart.items = filteredItems
      await cart.save()
    }

    res.json(transformCartItems(cart))
  } catch (error) {
    console.error("Cart fetch error:", error)
    res.status(500).json({ error: "Server error" })
  }
})

app.post("/api/cart/add", authenticateToken, async (req, res) => {
  try {
    const { productId, quantity = 1 } = req.body
    const userId = req.user.userId

    const product = await Product.findById(productId)
    if (!product) {
      return res.status(404).json({ error: "Product not found" })
    }

    let cart = await Cart.findOne({ userId })
    if (!cart) {
      cart = new Cart({ userId, items: [] })
    }

    
    const existingItemIndex = cart.items.findIndex((item) => item.productId && item.productId.toString() === productId)

    if (existingItemIndex > -1) {
      cart.items[existingItemIndex].quantity += quantity
    } else {
      cart.items.push({ productId, quantity })
    }

    await cart.save()
    await cart.populate("items.productId")

  
    cart.items = cart.items.filter((item) => item.productId)
    await cart.save()

    res.json({ message: "Item added to cart", cart: transformCartItems(cart) })
  } catch (error) {
    console.error("Add to cart error:", error)
    res.status(500).json({ error: "Server error" })
  }
})

app.put("/api/cart/update", authenticateToken, async (req, res) => {
  try {
    const { productId, quantity } = req.body
    const userId = req.user.userId

    const cart = await Cart.findOne({ userId })
    if (!cart) {
      return res.status(404).json({ error: "Cart not found" })
    }

    const itemIndex = cart.items.findIndex((item) => item.productId.toString() === productId)
    if (itemIndex === -1) {
      return res.status(404).json({ error: "Item not found in cart" })
    }

    if (quantity <= 0) {
      cart.items.splice(itemIndex, 1)
    } else {
      cart.items[itemIndex].quantity = quantity
    }

    await cart.save()
    await cart.populate("items.productId")

    cart.items = cart.items.filter((item) => item.productId)
    await cart.save()

    res.json({ message: "Cart updated", cart: transformCartItems(cart) })
  } catch (error) {
    console.error("Cart update error:", error)
    res.status(500).json({ error: "Server error" })
  }
})

app.delete("/api/cart/remove/:productId", authenticateToken, async (req, res) => {
  try {
    const productId = req.params.productId
    const userId = req.user.userId

    const cart = await Cart.findOne({ userId })
    if (!cart) {
      return res.status(404).json({ error: "Cart not found" })
    }

    cart.items = cart.items.filter((item) => item.productId.toString() !== productId)
    await cart.save()
    await cart.populate("items.productId")

    cart.items = cart.items.filter((item) => item.productId)
    await cart.save()

    res.json({ message: "Item removed from cart", cart: transformCartItems(cart) })
  } catch (error) {
    console.error("Remove from cart error:", error)
    res.status(500).json({ error: "Server error" })
  }
})

app.delete("/api/cart/clear", authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId

    await Cart.findOneAndUpdate({ userId }, { items: [] }, { upsert: true })
    res.json({ message: "Cart cleared" })
  } catch (error) {
    console.error("Clear cart error:", error)
    res.status(500).json({ error: "Server error" })
  }
})
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "../public/index.html"))
})

app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`)
})
