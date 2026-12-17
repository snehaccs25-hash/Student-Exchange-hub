
const resetForm = document.getElementById('resetPasswordForm');
const resetAlert = document.getElementById('resetAlert');
const resetBtn = document.getElementById('resetBtn');

const newPassword = document.getElementById('newPassword');
const confirmPassword = document.getElementById('confirmPassword');

const params = new URLSearchParams(window.location.search);
const token = params.get('token');

function showResetMessage(message) {
    resetAlert.querySelector('.msg').textContent = message;
    resetAlert.classList.add('show');
}

const passwordPattern =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,}$/;

if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    showResetMessage(
        'Invalid reset link. Please request a new password reset link.'
    );
    resetBtn.disabled = true;
}

resetForm.addEventListener('input', () => {
    resetAlert.classList.remove('show');
});

resetForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (!token || !/^[a-f0-9]{64}$/.test(token)) {
        showResetMessage('Invalid reset link. Please request a new one.');
        return;
    }

    const password = newPassword.value;
    const confirm = confirmPassword.value;

    if (!passwordPattern.test(password)) {
        showResetMessage(
            'Password must contain at least 8 characters, uppercase, lowercase, a number and a special character.'
        );
        return;
    }

    if (password !== confirm) {
        showResetMessage('Passwords do not match.');
        return;
    }

    resetBtn.disabled = true;
    resetBtn.textContent = 'Updating...';

    try {
        const response = await fetch('/api/auth/reset-password', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                token,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || 'Could not reset your password.'
            );
        }

        resetForm.reset();

        showResetMessage(
            'Password changed successfully! You can now log in.'
        );

        resetBtn.textContent = 'Password updated';

        const loginLink = document.createElement('a');
        loginLink.href = 'login.html';
        loginLink.textContent = 'Go to login';
        loginLink.className = 'btn btn-primary btn-block';

        resetForm.appendChild(loginLink);

    } catch (error) {
        showResetMessage(error.message);

        resetBtn.disabled = false;
        resetBtn.textContent = 'Reset password';
    }
});
