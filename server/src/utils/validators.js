const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateRegister({ name, email, password }) {
    const errors = {};

    if (!name || !name.trim()) {
        errors.name = 'Please enter your name.';
    } else if (name.trim().length > 100) {
        errors.name = 'Name must be 100 characters or fewer.';
    }

    if(!email || !EMAIL_REGEX.test(email.trim())) {
        errors.email = 'Please enter a valid email address.';
    }

    if(!password || password.length < 8) {
        errors.password = 'Password must be at least 8 characters.';
    }

    return errors;
}

function validateLogin({ email, password }) {
    const errors = {};

    if (!email || !email.trim()) errors.email = 'Please enter your email.';
    if(!password) errors.password = 'Please enter your password.';

    return errors;
}

module.exports = { validateRegister, validateLogin };