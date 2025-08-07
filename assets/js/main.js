import { isLoggedIn, getUserRole, logout } from "./auth.js";

// Load HTML helper
async function loadHTML(containerId, filePath) {
  const res = await fetch(filePath);
  const html = await res.text();
  document.getElementById(containerId).innerHTML = html;
}

// Initial load
window.addEventListener("DOMContentLoaded", async () => {
  await loadHTML("navbarContainer", "assets/pages/navbar.html");
  await loadHTML("footerContainer", "assets/pages/footer.html");

  attachNavEvents();
  updateNav();

  if (!isLoggedIn()) {
    renderLoginForm();
  } else {
    loadPage("home");
  }
});

// Load page content
async function loadPage(page) {
  await loadHTML("mainContent", `assets/pages/${page}.html`);
  if (page === "home") {
    loadAppointments();
  } else if (page === "login") {
    renderLoginForm();
  } else if (page === "register") {
    renderRegisterForm();
  } else if (page === "booking") {
    loadBookingList();
  } else if (page === "post-appointment") {
    setTimeout(() => {
      document
        .getElementById("postAppointmentForm")
        ?.addEventListener("submit", handlePostAppointment);
    }, 0);
  } else if (page === "my-appointments") {
    loadMyAppointments();
  }
}

// Update navbar based on login role
function updateNav() {
  const role = getUserRole();

  const loginLink = document.getElementById("loginLink");
  const logoutLink = document.getElementById("logoutLink");
  const navList = document.querySelector(".nav-links");

  // Clear existing nav items except Logout/Login
  navList.innerHTML = "";

  if (!isLoggedIn()) {
    navList.innerHTML += `<li><a href="#" id="loginLink">Login</a></li>`;
  } else {
    navList.innerHTML += `<li><a href="#" id="homeLink">Home</a></li>`;

    if (role === "user") {
      navList.innerHTML += `<li><a href="#" id="bookingLink">Booking</a></li>`;
    } else if (role === "doctor") {
      navList.innerHTML += `
        <li><a href="#" id="postAppointment">Post Appointment</a></li>
        <li><a href="#" id="myAppointments">My Appointments</a></li>
        <li><a href="#" id="bookingLink">Booking</a></li>
      `;
    } 

    navList.innerHTML += `<li><a href="#" id="logoutLink">Logout</a></li>`;
  }

  attachNavEvents(); // Re-bind links
}

// Bind link events
function attachNavEvents() {
  document.getElementById("homeLink")?.addEventListener("click", (e) => {
    e.preventDefault();
    loadPage("home");
  });

  document
    .getElementById("appointmentsLink")
    ?.addEventListener("click", (e) => {
      e.preventDefault();
      loadPage("appointments");
    });

  document.getElementById("postAppointment")?.addEventListener("click", (e) => {
    e.preventDefault();
    loadPage("post-appointment");
  });

  

  document.getElementById("myAppointments")?.addEventListener("click", (e) => {
    e.preventDefault();
    loadPage("my-appointments");
  });

 
  document.getElementById("loginLink")?.addEventListener("click", (e) => {
    e.preventDefault();
    renderLoginForm();
  });

  document.getElementById("logoutLink")?.addEventListener("click", (e) => {
    e.preventDefault();
    logout();
    updateNav();
    renderLoginForm();
  });

  document.getElementById("bookingLink")?.addEventListener("click", (e) => {
    e.preventDefault();
    loadPage("booking");
  });
}

//Render appointments
async function loadAppointments() {
  const container = document.getElementById("appointmentsGrid");
  const token = localStorage.getItem("token");

  try {
    const res = await fetch("http://localhost:5000/api/appointment/all", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await res.json();

    if (!data.success) {
      container.innerHTML = `<p>${
        data.message || "Failed to load appointments."
      }</p>`;
      return;
    }

    container.innerHTML = "";

    data.data.forEach((appt) => {
      const card = document.createElement("div");
      card.className = "appointment-card";

      const availableDays = JSON.parse(appt.available_days).join(", ");

      card.innerHTML = `
        <img src="${appt.image_url}" alt="Doctor">
        <h3>${appt.doctor_name}</h3>
        <p><strong>Specialist:</strong> ${appt.specialist}</p>
        <p><strong>Available Days:</strong> ${availableDays}</p>
        <p><strong>Time Slot:</strong> ${appt.time_slot}</p>
        <p><strong>Fee:</strong> ${appt.fee} BDT</p>
        <p><strong>Appointment ID:</strong> ${appt.id}</p>
        <button data-id="${appt.id}">Book</button>
      `;

      card
        .querySelector("button")
        .addEventListener("click", () => bookAppointment(appt.id));
      container.appendChild(card);
    });
  } catch (err) {
    if (container) {
      container.innerHTML = "<p>Error loading appointments.</p>";
    }
    console.error(err);
  }
}

//booking appointment
async function bookAppointment(appointmentId) {
  const token = localStorage.getItem("token");

  if (!token) {
    alert("You must be logged in to book an appointment.");
    loadPage("login");
    return;
  }

  try {
    const res = await fetch("http://localhost:5000/api/booking/book", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ appointmentId }),
    });

    const data = await res.json();

    if (!data.success) {
      alert(data.message || "Booking failed.");
      return;
    }

    alert("Appointment booked successfully!");
    loadPage("booking");
  } catch (err) {
    alert("Booking error: " + err.message);
  }
}

//Render Booking list
async function loadBookingList() {
  console.log("Loading bookings...");
  const container = document.getElementById("bookingList");
  const token = localStorage.getItem("token");

  if (!token) {
    container.innerHTML = "<p>Please log in to see your bookings.</p>";
    return;
  }

  const userId = parseJwt(token).id;

  try {
    const res = await fetch(
      `http://localhost:5000/api/booking/user/${userId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await res.json();
    console.log("Booking response:", data);

    if (!data.data || !data.data.length) {
      container.innerHTML = "<p>No bookings found.</p>";
      return;
    }

    container.innerHTML = ""; // clear

    data.data.forEach((booking) => {
      const card = document.createElement("div");
      card.className = "appointment-card";

      card.innerHTML = `
    <h3>${booking.doctor_name}</h3>
    <p><strong>Specialist:</strong> ${booking.specialist}</p>
    <p><strong>Date:</strong> ${new Date(
      booking.date_time
    ).toLocaleDateString()}</p>
    <p><strong>Fee:</strong> ${booking.fee} BDT</p>
    <p><strong>Booking ID:</strong> ${booking.id}</p>
    <button data-id="${booking.id}" class="cancel-btn">Cancel</button>
  `;

      card.querySelector("button").addEventListener("click", () => {
        cancelBooking(booking.id);
      });

      container.appendChild(card);
    });
  } catch (err) {
    container.innerHTML = "<p>Error loading bookings.</p>";
    console.error(err);
  }
}

//cancel booking
async function cancelBooking(bookingId) {
  const confirmDelete = confirm(
    "Are you sure you want to cancel this booking?"
  );
  if (!confirmDelete) return;

  const token = localStorage.getItem("token");

  try {
    const res = await fetch(
      `http://localhost:5000/api/booking/cancel/${bookingId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await res.json();

    if (data.success) {
      alert("Booking cancelled successfully.");
      loadBookingList(); // refresh list
    } else {
      alert(data.message || "Failed to cancel booking.");
    }
  } catch (err) {
    alert("Error cancelling booking.");
    console.error(err);
  }
}

//handle post Appointment
async function handlePostAppointment(e) {
  e.preventDefault();
  const form = e.target;
  const formData = new FormData(form);

  const data = {
    date_time: new Date(formData.get("date_time")),
    specialist: formData.get("specialist"),
    available_days: formData
      .get("available_days")
      .split(",")
      .map((day) => day.trim()),
    time_slot: formData.get("time_slot"),
    fee: Number(formData.get("fee")),
    image_url: formData.get("image_url"),
  };

  try {
    const token = localStorage.getItem("token");
    const res = await fetch(
      "http://localhost:5000/api/appointment/appointment-create",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      }
    );

    if (!res.ok) throw new Error("Failed to create appointment");

    alert("Appointment created successfully!");
    loadPage("my-appointments"); // redirect
  } catch (err) {
    alert("Error: " + err.message);
  }
}

//load My Appointments
async function loadMyAppointments() {
  const token = localStorage.getItem("token"); // ✅ declare first
  const user = JSON.parse(localStorage.getItem("user"));
  const doctorId = user?.id;

  const res = await fetch(
    `http://localhost:5000/api/appointment/doctor/${doctorId}`,
    {
      headers: { authorization: `Bearer ${token}` }, // ✅ token is now available
    }
  );

  const data = await res.json();
  const container = document.getElementById("myAppointmentsList");

  if (!data?.data?.length) {
    container.innerHTML = "<p>No appointments found.</p>";
    return;
  }

  data.data.forEach((app) => {
    const div = document.createElement("div");
    div.innerHTML = `
      <img src="${app.image_url}" width="100"><br>
      <strong>Specialist:</strong> ${app.specialist}<br>
      <strong>Date:</strong> ${new Date(app.date_time).toLocaleString()}<br>
      <strong>Available Days:</strong> ${
        Array.isArray(app.available_days)
          ? app.available_days.join(", ")
          : app.available_days || "N/A"
      }<br>
      <strong>Time Slot:</strong> ${app.time_slot}<br>
      <strong>Fee:</strong> ${app.fee} BDT<br>
     <button class="small-btn" onclick="editAppointment('${
       app.id || app._id
     }')">Edit</button>
    <button class="small-btn" onclick="deleteAppointment('${
      app.id || app._id
    }')">Delete</button>

      <hr>
    `;
    container.appendChild(div);
  });
}

//edit Appointment
async function editAppointment(id) {
  const token = localStorage.getItem("token");

  // Get the appointment's existing data
  const res = await fetch(`http://localhost:5000/api/appointment/${id}`, {
    headers: {
      authorization: `Bearer ${token}`,
    },
  });

  const result = await res.json();
  const app = result?.data;

  if (!app) {
    alert("Appointment not found!");
    return;
  }

  const container = document.getElementById("mainContent");

  container.innerHTML = `
    <h2>Edit Appointment</h2>
    <form id="editAppointmentForm">
      <label>Date & Time: 
        <input type="datetime-local" name="date_time" value="${new Date(
          app.date_time
        )
          .toISOString()
          .slice(0, 16)}" required>
      </label><br>

      <label>Specialist: 
        <input type="text" name="specialist" value="${app.specialist}" required>
      </label><br>

      <label>Available Days (comma separated): 
        <input type="text" name="available_days" value="${
        Array.isArray(app.available_days)
        ? app.available_days.join(", ")
        : typeof app.available_days === "string" &&
        app.available_days.startsWith("[")
        ? JSON.parse(app.available_days).join(", ")
        : app.available_days || ""
        }" required>
      </label><br>

      <label>Time Slot: 
        <input type="text" name="time_slot" value="${app.time_slot}" required>
      </label><br>

      <label>Fee: 
        <input type="number" name="fee" value="${app.fee}" required>
      </label><br>

      <label>Image URL: 
        <input type="url" name="image_url" value="${app.image_url}" required>
      </label><br>

      <button type="submit">Update Appointment</button>
    </form>
  `;

  // Attach event listener to the form
  document
    .getElementById("editAppointmentForm")
    .addEventListener("submit", async (e) => {
      e.preventDefault();

      const formData = new FormData(e.target);

      const updatedData = {
        date_time: formData.get("date_time"),
        specialist: formData.get("specialist"),
        available_days: formData
          .get("available_days")
          .split(",")
          .map((day) => day.trim()),
        time_slot: formData.get("time_slot"),
        fee: Number(formData.get("fee")),
        image_url: formData.get("image_url"),
      };

      try {
        const updateRes = await fetch(
          `http://localhost:5000/api/appointment/${id}`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(updatedData),
          }
        );
        if (!updateRes.ok) throw new Error("Failed to update");

        alert("Appointment updated successfully!");
        document.getElementById("mainContent").innerHTML = `
        <h2>My Appointments</h2>
        <div id="myAppointmentsList"></div>
        `;

        loadMyAppointments(); // Reload appointments
      } catch (err) {
        alert("Error: " + err.message);
      }
    });
}

// delete Appointment
async function deleteAppointment(id) {
  const confirmDelete = confirm("Are you sure?");
  if (!confirmDelete) return;

  try {
    const token = localStorage.getItem("token");
    const res = await fetch(`http://localhost:5000/api/appointment/${id}`, {
      method: "DELETE",
      headers: {
        authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) throw new Error("Delete failed");

    alert("Deleted successfully!");
    loadMyAppointments();
  } catch (err) {
    alert("Error: " + err.message);
  }
}

// Render Login Form
function renderLoginForm() {
  document.getElementById("mainContent").innerHTML = `
    <h2>Login</h2>
    <form id="loginForm">
      <label>Email: <input type="email" id="email" required /></label><br/><br/>
      <label>Password: <input type="password" id="password" required /></label><br/><br/>
      <button type="submit">Login</button>
    </form>
    <p>Don't have an account? <a href="#" id="goToRegister">Register here</a></p>
    
  `;

  document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();

    if (!email || !password) {
      alert("Please fill in both email and password.");
      return;
    }

    try {
      const res = await fetch("http://localhost:5000/api/users/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!data.success) {
        alert(data.message || "Login failed");
        return;
      }
      const decoded = parseJwt(data.token);
      localStorage.setItem("token", data.token);
      localStorage.setItem("role", parseJwt(data.token).role);
      localStorage.setItem("user", JSON.stringify(decoded));

      updateNav();
      loadPage("home");
    } catch (err) {
      alert("Login error: " + err.message);
    }
  });

  document.getElementById("goToRegister").addEventListener("click", () => {
    renderRegisterForm();
  });
}

// Render Register Form
function renderRegisterForm() {
  document.getElementById("mainContent").innerHTML = `
    <h2>Register</h2>
    <form id="registerForm">
      <label>Name: <input type="text" id="regName" required /></label><br/><br/>
      <label>Email: <input type="email" id="regEmail" required /></label><br/><br/>
      <label>Password: <input type="password" id="regPassword" required /></label><br/><br/>
      <label>Role:
        <select id="regRole" required>
          <option value="" disabled>Select Role</option>
          <option value="user">User</option>
          <option value="doctor">Doctor</option>
        </select>
      </label><br/><br/>
      <button type="submit">Register</button>
    </form>
    <p>Already have an account? <a href="#" id="backToLogin">Back to Login</a></p>
  `;

  document
    .getElementById("registerForm")
    .addEventListener("submit", async (e) => {
      e.preventDefault();

      const name = document.getElementById("regName").value.trim();
      const email = document.getElementById("regEmail").value.trim();
      const password = document.getElementById("regPassword").value.trim();
      const role = document.getElementById("regRole").value;

      if (!name || !email || !password || !role) {
        alert("All fields are required!");
        return;
      }

      try {
        const res = await fetch("http://localhost:5000/api/users/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password, role }),
        });

        const data = await res.json();

        if (!data.success) {
          alert(data.message || "Registration failed");
          return;
        }

        alert("Registration successful. Please log in.");
        renderLoginForm();
      } catch (err) {
        alert("Registration error: " + err.message);
      }
    });

  document.getElementById("backToLogin").addEventListener("click", () => {
    renderLoginForm();
  });
}

// Decode JWT
function parseJwt(token) {
  try {
    return JSON.parse(atob(token.split(".")[1]));
  } catch {
    return {};
  }
}

window.editAppointment = editAppointment;
window.deleteAppointment = deleteAppointment;
