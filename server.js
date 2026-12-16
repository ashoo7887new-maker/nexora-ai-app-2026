
const express = require("express");
const cors = require("cors");
const { GoogleGenAI } = require("@google/genai");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "2mb" }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

// Home test
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "NEXORA AI Backend is running",
    status: "online"
  });
});

// Health test
app.get("/health", (req, res) => {
  res.json({
    success: true,
    status: "healthy"
  });
});

// AI Chat
app.post("/api/chat", async (req, res) => {
  try {
    const message = req.body.message || req.body.prompt || req.body.text;

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        success: false,
        error: "Please enter a message"
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        error: "GEMINI_API_KEY is missing in Railway Variables"
      });
    }

    const result = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: message,
      config: {
        systemInstruction:
          "You are NEXORA AI, a helpful and intelligent AI assistant. Answer clearly and support the user's language."
      }
    });

    const reply = result.text;

    if (!reply) {
      throw new Error("AI returned an empty response");
    }

    res.json({
      success: true,
      reply: reply,
      response: reply,
      text: reply
    });

  } catch (error) {
    console.error("NEXORA AI ERROR:", error);

    res.status(500).json({
      success: false,
      error: error.message || "AI server error"
    });
  }
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
  console.log("NEXORA AI Backend running on port " + PORT);
});
