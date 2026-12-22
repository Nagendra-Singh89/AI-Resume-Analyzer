export async function getAITips({ text, missing, jobDescription }) {
  const key = process.env.GEMINI_API_KEY;
  console.log("AI called. Key found:", !!key);
  if (!key) return [];

  const model = process.env.GEMINI_MODEL || "gemini-flash-latest";

  const prompt = `You are a resume expert. Give exactly 5 short, specific tips to improve this resume.
Missing skills for the job: ${missing.join(", ") || "none"}.
Job description: ${jobDescription.slice(0, 2000) || "not given"}.
Resume: ${text.slice(0, 6000)}

Reply ONLY with a JSON array of 5 strings. No other text.`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    const data = await res.json();
    if (!res.ok) {
      console.log("AI error:", data.error?.message || res.status);
      return [];
    }

    const parts = data.candidates?.[0]?.content?.parts || [];
    const raw = parts.map((p) => p.text || "").join("").trim();
    console.log("AI raw reply:", raw.slice(0, 200));

    const start = raw.indexOf("[");
    const end = raw.lastIndexOf("]");
    if (start === -1 || end === -1) return [];

    const tips = JSON.parse(raw.slice(start, end + 1));
    return Array.isArray(tips) ? tips.slice(0, 5) : [];
  } catch (err) {
    console.log("AI error:", err.message);
    return [];
  }
}