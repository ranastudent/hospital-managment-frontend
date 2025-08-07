// assets/js/auth.js

// ✅ Check if token exists
export function isLoggedIn() {
  return !!localStorage.getItem("token");
}

// ✅ Decode JWT and return role
export function getUserRole() {
  const token = localStorage.getItem("token");
  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.role;
  } catch (e) {
    return null;
  }
}

// ✅ Remove token
export function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("role");
}
