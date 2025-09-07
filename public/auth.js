// API Configuration
const API_BASE_URL = "http://localhost:3001/api"

// DOM Elements
const loginTab = document.getElementById("login-tab")
const signupTab = document.getElementById("signup-tab")
const loginForm = document.getElementById("login-form")
const signupForm = document.getElementById("signup-form")
const loginError = document.getElementById("login-error")
const signupError = document.getElementById("signup-error")

// Utility Functions
function getAuthToken() {
  return localStorage.getItem("authToken")
}

function setAuthToken(token) {
  localStorage.setItem("authToken", token)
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
    hideError(loginError)

    // Redirect to products page
    window.location.href = "product.html"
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
    hideError(signupError)

    // Redirect to products page
    window.location.href = "product.html"
    return data
  } catch (error) {
    showError(signupError, error.message)
    throw error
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

// Initialize
document.addEventListener("DOMContentLoaded", () => {
  // Check if user is already logged in
  const token = getAuthToken()
  if (token) {
    window.location.href = "product.html"
  }
})
