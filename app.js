import express from "express";
import fetch from "node-fetch";
import dotenv from "dotenv";
import cors from "cors"; // ① install with `npm install cors`
dotenv.config();

const app = express();
// Use the port Render injects, or fall back to 3000 locally
const PORT = process.env.PORT || 3000; // ②

// Enable CORS for all origins
app.use(cors()); // ③

app.get("/session", async (req, res) => {
  try {
    const response = await fetch(
      "https://api.openai.com/v1/realtime/client_secrets",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          expires_after: {
            anchor: "created_at",
            seconds: 600,
          },
          session: {
            type: "transcription",
            audio: {
              input: {
                format: {
                  type: "audio/pcm",
                  rate: 24000,
                },
                transcription: {
                  model: "gpt-4o-transcribe",
                  prompt: "Transcribe clearly spoken English",
                  language: "en",
                },
                turn_detection: {
                  type: "server_vad",
                  threshold: 0.5,
                  prefix_padding_ms: 400,
                  silence_duration_ms: 1500,
                },
                noise_reduction: {
                  type: "near_field",
                },
              },
            },
          },
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      console.error("❌ OpenAI error:", data);
      return res.status(response.status).json({ error: data });
    }

    const clientSecret =
      data.value ||
      data.client_secret?.value ||
      data.session?.client_secret?.value;

    if (!clientSecret) {
      console.error("❌ OpenAI response did not include a client secret:", data);
      return res
        .status(502)
        .json({ error: "OpenAI response did not include a client secret" });
    }

    res.json({
      value: clientSecret,
      client_secret: {
        value: clientSecret,
      },
    });
  } catch (err) {
    console.error("❌ Server error:", err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});
