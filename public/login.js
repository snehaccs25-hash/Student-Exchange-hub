
const loginForm = document.getElementById("loginForm");
const loginAlert = document.getElementById("loginAlert");
const loginBtn = document.getElementById("loginBtn");

function showLoginError(message) {
    loginAlert.querySelector(".msg").textContent = message;
    loginAlert.classList.add("show");
}

loginForm.addEventListener("input", () => {
    loginAlert.classList.remove("show");
});

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    loginAlert.classList.remove("show");

    if (!UI.validateRequired(loginForm, {
        loginEmail: "Please enter your email address.",
        loginPassword: "Please enter your password."
    })) return;

    const email = document.getElementById("loginEmail")
        .value.trim().toLowerCase();

    const password = document.getElementById("loginPassword").value;

    // BMSCE email validation
    if (!/^[^\s@]+@bmsce\.ac\.in$/.test(email)) {
        showLoginError("Only @bmsce.ac.in college email addresses are allowed.");
        return;
    }

    UI.setLoading(loginBtn, true);

    try {
        const response = await fetch("/api/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Invalid email or password.");
        }

        sessionStorage.setItem("studentHubToken", data.token);
        sessionStorage.setItem("loggedIn", "true");
        sessionStorage.setItem("studentName", data.user.name);
        sessionStorage.setItem("studentEmail", data.user.email);

        UI.toast("Login successful!", "success");

        setTimeout(() => {
            window.location.replace("dashboard.html");
        }, 500);

    } catch (error) {
        showLoginError(error.message || "Could not connect to the server.");
        UI.setLoading(loginBtn, false);
    }
});
