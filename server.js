
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "2mb" }));

let aiClient;

async function getAI() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing in Railway Variables");
  }

  if (!aiClient) {
    const { GoogleGenAI } = await import("@google/genai");
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });
  }

  return aiClient;
}

// Server health check
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "NEXORA AI Backend is running",
    status: "online"
  });
});

app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "healthy"
  });
});

// Convert incoming chat messages into text
function getPrompt(body) {
  if (typeof body.message === "string" && body.message.trim()) {
    return body.message.trim();
  }

  if (typeof body.prompt === "string" && body.prompt.trim()) {
    return body.prompt.trim();
  }

  if (typeof body.text === "string" && body.text.trim()) {
    return body.text.trim();
  }

  if (Array.isArray(body.messages)) {
    return body.messages
      .filter(m =>
        m &&
        ["user", "assistant", "model"].includes(m.role) &&
        typeof (m.content || m.text) === "string"
      )
      .map(m => {
        const role = m.role === "user" ? "User" : "Assistant";
        return role + ": " + (m.content || m.text);
      })
      .join("\n");
  }

  return "";
}

// Main AI Chat endpoint
async function chatHandler(req, res) {
  try {
    const prompt = getPrompt(req.body || {});

    if (!prompt) {
      return res.status(400).json({
        success: false,
        error: "Please enter a message"
      });
    }

    const ai = await getAI();

    const result = await ai.interactions.create({
      model: "gemini-3.5-flash-lite",
      input: prompt,
      system_instruction:
        "You are NEXORA AI, a helpful, intelligent and friendly AI assistant. Answer clearly and accurately. Support the user's language."
    });

    const reply = result.output_text;

    if (!reply || !reply.trim()) {
      return res.status(502).json({
        success: false,
        error: "AI returned an empty response"
      });
    }

    return res.status(200).json({
      success: true,
      reply: reply,
      response: reply,
      text: reply
    });

  } catch (error) {
    console.error("NEXORA AI ERROR:", error);

    const message = String(error.message || "Unknown server error");
    const status = Number(
      error.status || error.statusCode || error.code
    );

    let httpStatus = 500;

    if (status === 400 || status === 401 ||
        status === 403 || status === 404 ||
        status === 429) {
      httpStatus = status;
    }

    if (/API key|GEMINI_API_KEY/i.test(message)) {
      httpStatus = 500;
    }

    if (/timeout|timed out/i.test(message)) {
      httpStatus = 504;
    }

    return res.status(httpStatus).json({
      success: false,
      error: message,
      status: httpStatus
    });
  }
}

// Support common frontend endpoint names
app.post("/api/chat", chatHandler);
app.post("/chat", chatHandler);
app.post("/api/generate", chatHandler);

// Handle unknown endpoints
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: "API endpoint not found"
  });
});

// General server error handler
app.use((err, req, res, next) => {
  console.error("SERVER ERROR:", err.message);

  if (res.headersSent) {
    return next(err);
  }

  res.status(500).json({
    success: false,
    error: "Internal server error"
  });
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
  console.log("NEXORA AI Backend is running on port " + PORT);
});
