const express = require('express');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');

dotenv.config();
const router = express.Router();

router.post('/', async (req, res) => {
    const ROLE_SECRETS = {
        Receptionist: process.env.RECEPTIONIST_KEY,
        Safety_Official: process.env.SAFETY_KEY,
        Lap_line_Observer: process.env.OBSERVER_KEY,
    };

    const { role, secretKey } = req.body;
    console.log("router/auth module",role, secretKey);

    const roleSecret = ROLE_SECRETS[role];

    if (!roleSecret || roleSecret !== secretKey) {
        return setTimeout(() => res.status(401).json({message: 'Invalid role or secret key'}), 500);
    }

    const token = jwt.sign({ role }, roleSecret, { expiresIn: '1h' });

    res.cookie(role, token, {
        httpOnly: false,
        secure: false,
        sameSite: 'strict',
    });

    res.json({ message: 'Login successful' });
});

module.exports = router;
