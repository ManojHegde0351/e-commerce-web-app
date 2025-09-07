// API Configuration
const API_BASE_URL = "http://localhost:3001/api"

// Global State
let currentUser = null
let products = []
let cart = []

// DOM Elements
const cartCount = document.getElementById("cart-count")
const logoutBtn = document.getElementById("logout-btn")
const categoryFilter = document.getElementById("category-filter")
const searchInput = document.getElementById("search-input")
const minPriceInput = document.getElementById("min-price")
const maxPriceInput = document.getElementById("max-price")
const applyFiltersBtn = document.getElementById("apply-filters")
const productsGrid = document.getElementById("products-grid")
const productModal = document.getElementById("product-modal")
const closeModal = document.querySelector(".close-modal")

// Utility Functions
function getAuthToken() {
  return localStorage.getItem("authToken")
}

function removeAuthToken() {
  localStorage.removeItem("authToken")
}

function getStoredCart() {
  const storedCart = localStorage.getItem("cart")
  return storedCart ? JSON.parse(storedCart) : []
}

function setStoredCart(cartData) {
  localStorage.setItem("cart", JSON.stringify(cartData))
}

// Currency formatter (INR)
function formatCurrency(amount) {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(amount)
  } catch {
    return `₹${Number(amount).toFixed(2)}`
  }
}

// API Functions
async function apiCall(endpoint, options = {}) {
  const token = getAuthToken()
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || "Something went wrong")
    }

    return data
  } catch (error) {
    console.error("API Error:", error)
    throw error
  }
}

// Product Functions
async function loadProducts(filters = {}) {
  try {
    const queryParams = new URLSearchParams()

    if (filters.category && filters.category !== "all") {
      queryParams.append("category", filters.category)
    }
    if (filters.search) {
      queryParams.append("search", filters.search)
    }
    if (filters.minPrice) {
      queryParams.append("minPrice", filters.minPrice)
    }
    if (filters.maxPrice) {
      queryParams.append("maxPrice", filters.maxPrice)
    }

    const queryString = queryParams.toString()
    const endpoint = `/products${queryString ? `?${queryString}` : ""}`

    products = await apiCall(endpoint)
    displayProducts()
  } catch (error) {
    console.error("Error loading products:", error)
    productsGrid.innerHTML = '<p class="error-message">Failed to load products</p>'
  }
}

function displayProducts() {
  if (products.length === 0) {
    productsGrid.innerHTML = '<p class="empty-cart">No products found</p>'
    return
  }

  productsGrid.innerHTML = products
    .map(
      (product) => `
        <div class="product-card" onclick="showProductDetail('${product._id}')">
            <img src="${product.image}" alt="${product.name}" class="product-image" 
                 onerror="this.src='/uploads/product-placeholder.png'">
            <div class="product-info">
                <h3>${product.name}</h3>
                <p class="product-category">${product.category}</p>
                <div class="product-price">${formatCurrency(product.price)}</div>
                <p>${(product.description || '').slice(0, 80)}${product.description && product.description.length > 80 ? '…' : ''}</p>
                ${product.inStock ? '<span class="badge in-stock">In stock</span>' : '<span class="badge out-of-stock">Out of stock</span>'}
                <div class="product-actions" onclick="event.stopPropagation()">
                    <button class="add-to-cart-btn" onclick="addToCart('${product._id}', 1, event)">
                        Add to Cart
                    </button>
                </div>
            </div>
        </div>
    `,
    )
    .join("")
}

function showProductDetail(productId) {
  const product = products.find((p) => p._id === productId)
  if (!product) return

  document.getElementById("modal-product-image").src = product.image
  document.getElementById("modal-product-name").textContent = product.name
  document.getElementById("modal-product-category").textContent = product.category
  document.getElementById("modal-product-price").textContent = formatCurrency(product.price)
  document.getElementById("modal-product-description").textContent = product.description

  const addToCartBtn = document.getElementById("modal-add-to-cart")
  addToCartBtn.onclick = (e) => addToCart(productId, 1, e)

  productModal.classList.remove("hidden")
}

// Cart Functions
async function addToCart(productId, quantity = 1, evt) {
  if (!currentUser) {
    alert("Please login to add items to cart")
    window.location.href = "auth.html"
    return
  }

  try {
    const data = await apiCall("/cart/add", {
      method: "POST",
      body: JSON.stringify({ productId, quantity }),
    })

    cart = data.cart
    updateCartDisplay()
    setStoredCart(cart)

    // Show success feedback
    const button = evt?.target
    if (button) {
      const originalText = button.textContent
      button.textContent = "Added!"
      button.style.backgroundColor = "#10b981"
      setTimeout(() => {
        button.textContent = originalText
        button.style.backgroundColor = "#7c3aed"
      }, 1000)
    }
  } catch (error) {
    console.error("Error adding to cart:", error)
    alert("Failed to add item to cart")
  }
}

async function loadCart() {
  if (!currentUser) return

  try {
    cart = await apiCall("/cart")
    updateCartDisplay()
    setStoredCart(cart)
  } catch (error) {
    console.error("Error loading cart:", error)
  }
}

function updateCartDisplay() {
  const itemCount = cart.reduce((total, item) => total + item.quantity, 0)
  cartCount.textContent = itemCount
}

function logout() {
  removeAuthToken()
  currentUser = null
  cart = []
  window.location.href = "welcome.html"
}

// Event Listeners
applyFiltersBtn.addEventListener("click", () => {
  const filters = {
    category: categoryFilter.value,
    search: searchInput.value.trim(),
    minPrice: minPriceInput.value,
    maxPrice: maxPriceInput.value,
  }
  loadProducts(filters)
})

// Instant filtering when category changes
categoryFilter.addEventListener("change", () => {
  const filters = {
    category: categoryFilter.value,
    search: searchInput.value.trim(),
    minPrice: minPriceInput.value,
    maxPrice: maxPriceInput.value,
  }
  loadProducts(filters)
})

searchInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    applyFiltersBtn.click()
  }
})

logoutBtn.addEventListener("click", logout)

closeModal.addEventListener("click", () => {
  productModal.classList.add("hidden")
})

productModal.addEventListener("click", (e) => {
  if (e.target === productModal) {
    productModal.classList.add("hidden")
  }
})

// Initialize
async function initApp() {
  const token = getAuthToken()

  if (!token) {
    window.location.href = "auth.html"
    return
  }

  try {
    await loadCart()
    currentUser = { token }
    await loadProducts()
  } catch (error) {
    removeAuthToken()
    window.location.href = "auth.html"
  }
}

document.addEventListener("DOMContentLoaded", initApp)
