const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Temporary in-memory DB
let users = {};

// SIGNUP API
app.post('/signup', (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.json({ status: "error", message: "All fields are required" });
    }

    if (password.length < 6) {
        return res.json({ status: "error", message: "Password must be at least 6 characters" });
    }

    if (users[email]) {
        return res.json({ status: "error", message: "Email already exists" });
    }

    users[email] = { name, password };
    return res.json({ status: "success", message: "Signup successful" });
});

// LOGIN API
app.post('/login', (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.json({ status: "error", message: "Email and password required" });
    }

    if (!users[email]) {
        return res.json({ status: "error", message: "Account not found!" });
    }

    if (users[email].password !== password) {
        return res.json({ status: "error", message: "Incorrect password!" });
    }

    return res.json({ status: "success", name: users[email].name });
});

// ROT13 function safely
function rot13(str) {
    return str.replace(/[a-zA-Z]/g, (char) => {
        const base = char <= 'Z' ? 65 : 97;
        return String.fromCharCode(base + (char.charCodeAt(0) - base + 13) % 26);
    });
}

// ENCODE API
app.post('/encode', (req, res) => {
    const { text, type } = req.body;

    if (!text || !type) {
        return res.json({ status: "error", message: "Text and type are required" });
    }

    try {
        let output = "";

        switch (type) {
            case "base64":
                output = Buffer.from(text, "utf8").toString("base64");
                break;

            case "hex":
                output = Buffer.from(text, "utf8").toString("hex");
                break;

            case "rot13":
                output = rot13(text);
                break;

            default:
                return res.json({ status: "error", message: "Invalid encoding type" });
        }

        res.json({ status: "success", result: output });

    } catch (e) {
        res.json({ status: "error", message: "Failed to encode text" });
    }
});

// DECODE API
app.post('/decode', (req, res) => {
    const { text, type } = req.body;

    if (!text || !type) {
        return res.json({ status: "error", message: "Text and type are required" });
    }

    try {
        let output = "";

        switch (type) {
            case "base64":
                output = Buffer.from(text, "base64").toString("utf8");
                break;

            case "hex":
                output = Buffer.from(text, "hex").toString("utf8");
                break;

            case "rot13":
                output = rot13(text);
                break;

            default:
                return res.json({ status: "error", message: "Invalid decoding type" });
        }

        res.json({ status: "success", result: output });

    } catch (e) {
        res.json({ status: "error", message: "Invalid input for decoding" });
    }
});

// START SERVER
app.listen(5000, () => {
    console.log("🔥 Server running at http://localhost:5000");
});
