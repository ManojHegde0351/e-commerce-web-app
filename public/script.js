// API Configuration
const API_BASE_URL = "http://localhost:3001/api"

// Global State
let currentUser = null
let currentSection = "welcome"
let products = []
let cart = []

// DOM Elements
const welcomeSection = document.getElementById("welcome-section")
const authSection = document.getElementById("auth-section")
const productsSection = document.getElementById("products-section")
const cartSection = document.getElementById("cart-section")
const paymentSection = document.getElementById("payment-section")
const getStartedBtn = document.getElementById("get-started-btn")
const authBtn = document.getElementById("auth-btn")
const cartBtn = document.getElementById("cart-btn")
const cartCount = document.getElementById("cart-count")
const checkoutBtn = document.getElementById("checkout-btn")
const paymentForm = document.getElementById("payment-form")
const paymentItems = document.getElementById("payment-items")
const paymentTotal = document.getElementById("payment-total")
const finalTotal = document.getElementById("final-total")

// Auth Elements
const loginTab = document.getElementById("login-tab")
const signupTab = document.getElementById("signup-tab")
const loginForm = document.getElementById("login-form")
const signupForm = document.getElementById("signup-form")
const loginError = document.getElementById("login-error")
const signupError = document.getElementById("signup-error")

// Product Elements
const categoryFilter = document.getElementById("category-filter")
const searchInput = document.getElementById("search-input")
const minPriceInput = document.getElementById("min-price")
const maxPriceInput = document.getElementById("max-price")
const applyFiltersBtn = document.getElementById("apply-filters")
const productsGrid = document.getElementById("products-grid")

// Cart Elements
const cartItems = document.getElementById("cart-items")
const cartTotal = document.getElementById("cart-total")
const clearCartBtn = document.getElementById("clear-cart")

// Utility Functions
function getAuthToken() {
  return localStorage.getItem("authToken")
}

function setAuthToken(token) {
  localStorage.setItem("authToken", token)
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

function showError(element, message) {
  element.textContent = message
  element.style.display = "block"
}

function hideError(element) {
  element.textContent = ""
  element.style.display = "none"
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

// Authentication Functions
async function login(email, password) {
  try {
    const data = await apiCall("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    })

    setAuthToken(data.token)
    currentUser = data.user
    await syncCartWithServer()
    showProductsSection()
    updateAuthButton()
    hideError(loginError)
    return data
  } catch (error) {
    showError(loginError, error.message)
    throw error
  }
}

async function signup(name, email, password) {
  try {
    const data = await apiCall("/auth/signup", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    })

    setAuthToken(data.token)
    currentUser = data.user
    await syncCartWithServer()
    showProductsSection()
    updateAuthButton()
    hideError(signupError)
    return data
  } catch (error) {
    showError(signupError, error.message)
    throw error
  }
}

function logout() {
  removeAuthToken()
  currentUser = null
  cart = []
  updateCartDisplay()
  showWelcomeSection()
  updateAuthButton()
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
        <div class="product-card">
            <img src="${product.image}" alt="${product.name}" class="product-image" 
                 onerror="this.src='/product-placeholder.png'">
            <div class="product-info">
                <h3>${product.name}</h3>
                <p>${product.description}</p>
                <div class="product-price">$${product.price.toFixed(2)}</div>
                <div class="product-actions">
                    <button class="add-to-cart-btn" onclick="addToCart(${product.id})">
                        Add to Cart
                    </button>
                </div>
            </div>
        </div>
    `,
    )
    .join("")
}

// Cart Functions
async function addToCart(productId, quantity = 1) {
  if (!currentUser) {
    alert("Please login to add items to cart")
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
    const button = event.target
    const originalText = button.textContent
    button.textContent = "Added!"
    button.style.backgroundColor = "#10b981"
    setTimeout(() => {
      button.textContent = originalText
      button.style.backgroundColor = "#059669"
    }, 1000)
  } catch (error) {
    console.error("Error adding to cart:", error)
    alert("Failed to add item to cart")
  }
}

async function updateCartItem(productId, quantity) {
  if (!currentUser) return

  try {
    const data = await apiCall("/cart/update", {
      method: "PUT",
      body: JSON.stringify({ productId, quantity }),
    })

    cart = data.cart
    updateCartDisplay()
    setStoredCart(cart)
  } catch (error) {
    console.error("Error updating cart:", error)
    alert("Failed to update cart item")
  }
}

async function removeFromCart(productId) {
  if (!currentUser) return

  try {
    const data = await apiCall(`/cart/remove/${productId}`, {
      method: "DELETE",
    })

    cart = data.cart
    updateCartDisplay()
    setStoredCart(cart)
  } catch (error) {
    console.error("Error removing from cart:", error)
    alert("Failed to remove item from cart")
  }
}

async function clearCart() {
  if (!currentUser) return

  if (!confirm("Are you sure you want to clear your cart?")) return

  try {
    await apiCall("/cart/clear", {
      method: "DELETE",
    })

    cart = []
    updateCartDisplay()
    setStoredCart(cart)
  } catch (error) {
    console.error("Error clearing cart:", error)
    alert("Failed to clear cart")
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

async function syncCartWithServer() {
  if (!currentUser) return

  const storedCart = getStoredCart()

  if (storedCart.length > 0) {
    // Sync stored cart items with server
    for (const item of storedCart) {
      try {
        await apiCall("/cart/add", {
          method: "POST",
          body: JSON.stringify({
            productId: item.productId,
            quantity: item.quantity,
          }),
        })
      } catch (error) {
        console.error("Error syncing cart item:", error)
      }
    }
    // Clear stored cart after syncing
    setStoredCart([])
  }

  // Load current cart from server
  await loadCart()
}

function updateCartDisplay() {
  const itemCount = cart.reduce((total, item) => total + item.quantity, 0)
  const totalPrice = cart.reduce((total, item) => total + item.product.price * item.quantity, 0)

  cartCount.textContent = itemCount
  cartTotal.textContent = totalPrice.toFixed(2)

  // Update final total element if it exists
  if (finalTotal) {
    finalTotal.textContent = totalPrice.toFixed(2)
  }

  if (cart.length === 0) {
    cartItems.innerHTML = '<div class="empty-cart">Your cart is empty</div>'
    return
  }

  cartItems.innerHTML = cart
    .map(
      (item) => `
        <div class="cart-item">
            <img src="${item.product.image}" alt="${item.product.name}" class="cart-item-image"
                 onerror="this.src='/product-placeholder.png'">
            <div class="cart-item-info">
                <h4>${item.product.name}</h4>
                <div class="cart-item-price">$${item.product.price.toFixed(2)}</div>
            </div>
            <div class="quantity-controls">
                <button class="quantity-btn" onclick="updateCartItem(${item.productId}, ${item.quantity - 1})">-</button>
                <input type="number" class="quantity-input" value="${item.quantity}" 
                       onchange="updateCartItem(${item.productId}, parseInt(this.value))" min="1">
                <button class="quantity-btn" onclick="updateCartItem(${item.productId}, ${item.quantity + 1})">+</button>
            </div>
            <button class="remove-item-btn" onclick="removeFromCart(${item.productId})">Remove</button>
        </div>
    `,
    )
    .join("")
}

// Payment Functions
function updatePaymentSummary() {
  const totalPrice = cart.reduce((total, item) => total + item.product.price * item.quantity, 0)

  if (paymentTotal) {
    paymentTotal.textContent = totalPrice.toFixed(2)
  }

  if (paymentItems) {
    paymentItems.innerHTML = cart
      .map(
        (item) => `
          <div class="payment-item">
            <span>${item.product.name} x ${item.quantity}</span>
            <span>$${(item.product.price * item.quantity).toFixed(2)}</span>
          </div>
        `,
      )
      .join("")
  }
}

// Section Management
function showSection(sectionName) {
  // Hide all sections
  welcomeSection.classList.add("hidden")
  authSection.classList.add("hidden")
  productsSection.classList.add("hidden")
  cartSection.classList.add("hidden")
  paymentSection.classList.add("hidden")

  // Show requested section
  switch (sectionName) {
    case "welcome":
      welcomeSection.classList.remove("hidden")
      currentSection = "welcome"
      break
    case "auth":
      authSection.classList.remove("hidden")
      currentSection = "auth"
      break
    case "products":
      productsSection.classList.remove("hidden")
      currentSection = "products"
      break
    case "cart":
      cartSection.classList.remove("hidden")
      currentSection = "cart"
      break
    case "payment":
      paymentSection.classList.remove("hidden")
      currentSection = "payment"
      break
  }
}

function showWelcomeSection() {
  showSection("welcome")
}

function showAuthSection() {
  showSection("auth")
}

function showProductsSection() {
  showSection("products")
  loadProducts()
}

function showCartSection() {
  showSection("cart")
  if (currentUser) {
    loadCart()
  }
}

function showPaymentSection() {
  showSection("payment")
  updatePaymentSummary()
}

function updateAuthButton() {
  if (currentUser) {
    authBtn.textContent = "Logout"
    authBtn.onclick = logout
  } else {
    authBtn.textContent = "Login"
    authBtn.onclick = showAuthSection
  }
}

// Event Listeners
loginTab.addEventListener("click", () => {
  loginTab.classList.add("active")
  signupTab.classList.remove("active")
  loginForm.classList.remove("hidden")
  signupForm.classList.add("hidden")
  hideError(loginError)
  hideError(signupError)
})

signupTab.addEventListener("click", () => {
  signupTab.classList.add("active")
  loginTab.classList.remove("active")
  signupForm.classList.remove("hidden")
  loginForm.classList.add("hidden")
  hideError(loginError)
  hideError(signupError)
})

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault()
  const email = document.getElementById("login-email").value
  const password = document.getElementById("login-password").value

  try {
    await login(email, password)
    loginForm.reset()
  } catch (error) {
    // Error already handled in login function
  }
})

signupForm.addEventListener("submit", async (e) => {
  e.preventDefault()
  const name = document.getElementById("signup-name").value
  const email = document.getElementById("signup-email").value
  const password = document.getElementById("signup-password").value

  try {
    await signup(name, email, password)
    signupForm.reset()
  } catch (error) {
    // Error already handled in signup function
  }
})

cartBtn.addEventListener("click", () => {
  if (currentUser) {
    showCartSection()
  } else {
    alert("Please login to view your cart")
    showAuthSection()
  }
})

applyFiltersBtn.addEventListener("click", () => {
  const filters = {
    category: categoryFilter.value,
    search: searchInput.value.trim(),
    minPrice: minPriceInput.value,
    maxPrice: maxPriceInput.value,
  }
  loadProducts(filters)
})

// Add enter key support for search
searchInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    applyFiltersBtn.click()
  }
})

clearCartBtn.addEventListener("click", clearCart)

checkoutBtn.addEventListener("click", () => {
  if (cart.length === 0) {
    alert("Your cart is empty")
    return
  }
  showPaymentSection()
})

// Welcome section event listener
if (getStartedBtn) {
  getStartedBtn.addEventListener("click", () => {
    if (currentUser) {
      showProductsSection()
    } else {
      showAuthSection()
    }
  })
}

// Payment form submission
if (paymentForm) {
  paymentForm.addEventListener("submit", async (e) => {
    e.preventDefault()

    // Simulate payment processing
    const submitBtn = e.target.querySelector(".payment-btn")
    const originalText = submitBtn.textContent

    submitBtn.textContent = "Processing..."
    submitBtn.disabled = true

    // Simulate API call delay
    setTimeout(async () => {
      try {
        // Clear the cart after successful payment
        await clearCart()

        // Show success message
        alert("Payment successful! Thank you for your purchase.")

        // Reset form and redirect to products
        paymentForm.reset()
        showProductsSection()
      } catch (error) {
        alert("Payment failed. Please try again.")
      } finally {
        submitBtn.textContent = originalText
        submitBtn.disabled = false
      }
    }, 2000)
  })
}

// Initialize App
async function initApp() {
  const token = getAuthToken()

  if (token) {
    try {
      // Verify token is still valid by trying to load cart
      await loadCart()
      // If successful, user is still logged in
      currentUser = { token } // Simplified user object
      showProductsSection()
      updateAuthButton()
    } catch (error) {
      // Token is invalid, remove it
      removeAuthToken()
      showWelcomeSection()
      updateAuthButton()
    }
  } else {
    showWelcomeSection()
    updateAuthButton()
  }

  // Load stored cart for offline persistence
  if (!currentUser) {
    cart = getStoredCart()
    updateCartDisplay()
  }
}

// Start the application
document.addEventListener("DOMContentLoaded", initApp)
