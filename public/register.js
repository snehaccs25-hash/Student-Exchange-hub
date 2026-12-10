const registerForm = document.getElementById("registerForm");
const registerBtn = document.getElementById("registerBtn");
const passwordInput = document.getElementById("studentPassword");
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,}$/;
const passwordRules = { length: v => v.length >= 8, upper: v => /[A-Z]/.test(v), lower: v => /[a-z]/.test(v), number: v => /\d/.test(v), special: v => /[!@#$%^&*]/.test(v) };
function updatePasswordRules() { document.querySelectorAll(".pw-rule").forEach(item => item.classList.toggle("met", passwordRules[item.dataset.rule](passwordInput.value))); }
passwordInput.addEventListener("input", updatePasswordRules);
registerForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!UI.validateRequired(registerForm, {studentName:"Please enter your full name.",studentEmail:"Please enter your email address.",studentPassword:"Please create a password."})) return;
  const emailInput = document.getElementById("studentEmail");
  if (!emailInput.checkValidity()) { UI.setError(emailInput, "Please enter a valid email address."); emailInput.focus(); return; }
  const name = document.getElementById("studentName").value.trim();
  const email = document.getElementById("studentEmail").value.trim().toLowerCase();
  if (!/^[^\s@]+@bmsce\.ac\.in$/.test(email)) {
    UI.setError(emailInput, "Only @bmsce.ac.in college email addresses are allowed.");
    emailInput.focus();
    return;
  }  const password = passwordInput.value;
  if (!passwordPattern.test(password)) { UI.setError(passwordInput, "Password must contain at least 8 characters, uppercase, lowercase, a number and a special character (!@#$%^&*)."); passwordInput.focus(); return; }
  UI.setLoading(registerBtn, true);
  try {
    const response = await fetch("/api/auth/register", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,email,password})});
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Registration failed.");
    UI.toast("Registration successful! Please login.", "success");
    setTimeout(() => window.location.replace("login.html"), 800);
  } catch (error) { UI.toast(error.message || "Could not connect to the server.", "error"); UI.setLoading(registerBtn, false); }
});
