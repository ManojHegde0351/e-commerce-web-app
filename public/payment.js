// API Configuration
const API_BASE_URL = "http://localhost:3001/api"

// Global State
let currentUser = null
let cart = []

// DOM Elements
const paymentForm = document.getElementById("payment-form")
const paymentItems = document.getElementById("payment-items")
const paymentTotal = document.getElementById("payment-total")
const cardDetails = document.getElementById("card-details")
const paymentBtnText = document.getElementById("payment-btn-text")
const successModal = document.getElementById("success-modal")
const continueShoppingBtn = document.getElementById("continue-shopping")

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
async function loadCart() {
  if (!currentUser) return

  try {
    cart = await apiCall("/cart")
    updatePaymentSummary()
  } catch (error) {
    console.error("Error loading cart:", error)
  }
}

async function clearCart() {
  if (!currentUser) return

  try {
    await apiCall("/cart/clear", {
      method: "DELETE",
    })

    cart = []
    setStoredCart(cart)
  } catch (error) {
    console.error("Error clearing cart:", error)
  }
}

// Payment Functions
function updatePaymentSummary() {
  const totalPrice = cart.reduce((total, item) => total + item.product.price * item.quantity, 0)

  paymentTotal.textContent = formatCurrency(totalPrice)

  paymentItems.innerHTML = cart
    .map(
      (item) => `
        <div class="payment-item">
          <span>${item.product.name} x ${item.quantity}</span>
          <span>${formatCurrency(item.product.price * item.quantity)}</span>
        </div>
      `,
    )
    .join("")
}

// Event Listeners
document.querySelectorAll('input[name="payment-method"]').forEach((radio) => {
  radio.addEventListener("change", (e) => {
    if (e.target.value === "cod") {
      cardDetails.style.display = "none"
      paymentBtnText.textContent = "Place Order (Cash on Delivery)"
      // Remove required attributes from card fields
      document.getElementById("card-number").removeAttribute("required")
      document.getElementById("card-expiry").removeAttribute("required")
      document.getElementById("card-cvc").removeAttribute("required")
    } else {
      cardDetails.style.display = "block"
      paymentBtnText.textContent = "Complete Payment"
      // Add required attributes to card fields
      document.getElementById("card-number").setAttribute("required", "")
      document.getElementById("card-expiry").setAttribute("required", "")
      document.getElementById("card-cvc").setAttribute("required", "")
    }
  })
})

paymentForm.addEventListener("submit", async (e) => {
  e.preventDefault()

  const paymentMethod = document.querySelector('input[name="payment-method"]:checked').value
  const submitBtn = e.target.querySelector(".payment-btn")
  const originalText = submitBtn.textContent

  submitBtn.textContent = paymentMethod === "cod" ? "Placing Order..." : "Processing Payment..."
  submitBtn.disabled = true

  // Simulate API call delay
  setTimeout(async () => {
    try {
      // Clear the cart after successful payment
      await clearCart()

      // Show success modal
      successModal.classList.remove("hidden")

      // Reset form
      paymentForm.reset()
    } catch (error) {
      alert(paymentMethod === "cod" ? "Order placement failed. Please try again." : "Payment failed. Please try again.")
    } finally {
      submitBtn.textContent = originalText
      submitBtn.disabled = false
    }
  }, 2000)
})

continueShoppingBtn.addEventListener("click", () => {
  window.location.href = "product.html"
})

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

    if (cart.length === 0) {
      alert("Your cart is empty")
      window.location.href = "product.html"
      return
    }
  } catch (error) {
    removeAuthToken()
    window.location.href = "auth.html"
  }
}

document.addEventListener("DOMContentLoaded", initApp)
