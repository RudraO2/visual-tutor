// Lets the client know which backend keys are configured without ever
// exposing the keys themselves — used to drive the "API key missing" UI.
export default function handler(req, res) {
  res.status(200).json({
    groqConfigured: Boolean(process.env.GROQ_API_KEY),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
}
