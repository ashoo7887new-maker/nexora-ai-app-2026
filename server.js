
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

// Backend test
app.get("/", (req, res) => {
  res.status(200).send("NEXORA AI Backend is Running!");
});

// Gemini AI Chat
app.post("/chat", async (req, res) => {
  try {
    const message = req.body && req.body.message;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        reply: "Please enter a message."
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        reply: "Gemini API key is missing. Check Railway Variables."
      });
    }

    const geminiResponse = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: message.trim()
                }
              ]
            }
          ]
        })
      }
    );

    const data = await geminiResponse.json();

    if (!geminiResponse.ok) {
      console.error("Gemini API Error:", data);

      return res.status(502).json({
        reply: "Gemini could not process your request. Please check API key, model access or quota."
      });
    }

    const reply = (data.candidates || [])
      .flatMap(candidate =>
        candidate.content && candidate.content.parts
          ? candidate.content.parts
          : []
      )
      .map(part => part.text || "")
      .join("")
      .trim();

    if (!reply) {
      return res.status(502).json({
        reply: "Gemini returned an empty response. Please try again."
      });
    }

    return res.status(200).json({ reply });

  } catch (error) {
    console.error("Chat Error:", error);

    return res.status(500).json({
      reply: "Server error. Please try again later."
    });
  }
});

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("NEXORA AI Server Running on port " + PORT);
});
