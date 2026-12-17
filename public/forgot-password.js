
const forgotForm = document.getElementById('forgotPasswordForm');
const forgotAlert = document.getElementById('forgotAlert');
const forgotBtn = document.getElementById('forgotBtn');
const forgotEmail = document.getElementById('forgotEmail');

function showForgotMessage(message) {
    forgotAlert.querySelector('.msg').textContent = message;
    forgotAlert.classList.add('show');
}

forgotForm.addEventListener('input', () => {
    forgotAlert.classList.remove('show');
});

forgotForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = forgotEmail.value.trim().toLowerCase();

    if (!/^[^\s@]+@bmsce\.ac\.in$/.test(email)) {
        showForgotMessage(
            'Please enter a valid BMSCE email address.'
        );
        return;
    }

    forgotBtn.disabled = true;
    forgotBtn.textContent = 'Sending...';

    try {
        const response = await fetch('/api/auth/forgot-password', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                data.message || 'Unable to process your request.'
            );
        }

        showForgotMessage(
            data.message ||
            'If an account exists with this email, a reset link will be sent. Please check your inbox.'
        );

        forgotForm.reset();

    } catch (error) {
        showForgotMessage(
            error.message || 'Unable to send the request.'
        );
    } finally {
        forgotBtn.disabled = false;
        forgotBtn.textContent = 'Send reset link';
    }
});
