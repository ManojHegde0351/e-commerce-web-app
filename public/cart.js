// API Configuration
const API_BASE_URL = "http://localhost:3001/api"

// Global State
let currentUser = null
let cart = []

// DOM Elements
const cartItems = document.getElementById("cart-items")
const cartTotal = document.getElementById("cart-total")
const finalTotal = document.getElementById("final-total")
const clearCartBtn = document.getElementById("clear-cart")
const checkoutBtn = document.getElementById("checkout-btn")
const logoutBtn = document.getElementById("logout-btn")

// Utility Functions
function getAuthToken() {
  return localStorage.getItem("authToken")
}

function removeAuthToken() {
  localStorage.removeItem("authToken")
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

// Cart Functions
async function updateCartItem(productId, quantity) {
  if (!currentUser) return

  if (quantity <= 0) {
    await removeFromCart(productId)
    return
  }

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

function updateCartDisplay() {
  const totalPrice = cart.reduce((total, item) => total + item.product.price * item.quantity, 0)

  cartTotal.textContent = formatCurrency(totalPrice)
  finalTotal.textContent = formatCurrency(totalPrice)

  if (cart.length === 0) {
    cartItems.innerHTML = '<div class="empty-cart">Your cart is empty</div>'
    checkoutBtn.style.display = "none"
    return
  }

  checkoutBtn.style.display = "block"

  cartItems.innerHTML = cart
    .map(
      (item) => `
        <div class="cart-item">
            <img src="${item.product.image}" alt="${item.product.name}" class="cart-item-image"
                 onerror="this.src='/uploads/product-placeholder.png'">
            <div class="cart-item-info">
                <h4>${item.product.name}</h4>
                <p class="cart-item-category">${item.product.category}</p>
                <div class="cart-item-price">${formatCurrency(item.product.price)}</div>
            </div>
            <div class="quantity-controls">
                <button class="quantity-btn" onclick="updateCartItem('${item.productId}', ${item.quantity - 1})">-</button>
                <input type="number" class="quantity-input" value="${item.quantity}" 
                       onchange="updateCartItem('${item.productId}', parseInt(this.value))" min="1">
                <button class="quantity-btn" onclick="updateCartItem('${item.productId}', ${item.quantity + 1})">+</button>
            </div>
            <button class="remove-item-btn" onclick="removeFromCart('${item.productId}')">Remove</button>
        </div>
    `,
    )
    .join("")
}

function logout() {
  removeAuthToken()
  currentUser = null
  cart = []
  window.location.href = "welcome.html"
}

// Event Listeners
clearCartBtn.addEventListener("click", clearCart)

checkoutBtn.addEventListener("click", () => {
  if (cart.length === 0) {
    alert("Your cart is empty")
    return
  }
  window.location.href = "payment.html"
})

logoutBtn.addEventListener("click", logout)

// Initialize
async function initApp() {
  const token = getAuthToken()

  if (!token) {
    window.location.href = "auth.html"
    return
  }

  try {
    currentUser = { token }
    await loadCart()
  } catch (error) {
    removeAuthToken()
    window.location.href = "auth.html"
  }
}

document.addEventListener("DOMContentLoaded", initApp)
