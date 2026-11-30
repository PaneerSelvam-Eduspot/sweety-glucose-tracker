const { todayString, isValidDateString } = require('./dateRanges');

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

const SLOTS = {
    morning: 'Morning (fasting)',
    after_breakfast: 'After breakfast',
    after_lunch: 'After lunch',
    after_dinner: 'After dinner',
};

function duplicateSlotMessage(slot) {
    const label = SLOTS[slot];
    const article = /^[aeiou]/i.test(label) ? 'an' : 'a';
    return `You already have ${article} ${label} reading for this date.`;
}

function validateReading({ reading_date, slot, value }) {
    const errors = {};

    if (value === undefined || value === null || String(value).trim() === '') {
        errors.value = 'Please enter a glucose value.';
    } else {
        const num = Number(value);
        if (!Number.isInteger(num) || num < 40 || num > 600) {
            errors.value = 'Value must be between 40 and 600 mg/dl.';
        }
    }

    if (!reading_date || !isValidDateString(reading_date)) {
        errors.reading_date = 'Please select a valid date.';
    } else if (reading_date > todayString()) {
        errors.reading_date = 'Date cannot be in the future.';
    }

    if (!Object.prototype.hasOwnProperty.call(SLOTS, slot)) {
        errors.slot = 'Please choose a time slot.';
    }

    return errors;
}

module.exports = { 
    validateRegister, 
    validateLogin,
    validateReading,
    duplicateSlotMessage,
    SLOTS,
};