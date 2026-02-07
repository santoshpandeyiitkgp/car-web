const express = require("express");
const fetch = require("node-fetch");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const OPENAI_KEY = "PASTE_YOUR_API_KEY_HERE"; // 🔒 keep secret

app.post("/chat", async (req, res) => {
    try {
        const messages = req.body.messages;

        const response = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${OPENAI_KEY}`
            },
            body: JSON.stringify({
                model: "gpt-4o-mini",
                messages,
                temperature: 0.7
            })
        });

        const data = await response.json();
        res.json({ reply: data.choices[0].message.content });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "AI failed" });
    }
});

app.listen(3000, () => {
    console.log("⚡ CARORA AI backend running on http://localhost:3000");
});
