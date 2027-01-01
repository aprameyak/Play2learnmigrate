const GEMINI_MODEL = "gemini-2.5-flash";
const QUESTION_COUNT = 12;

const ROUTES = {
  "/api/truefalseopenai": { choices: 2, kind: "truefalse" },
  "/api/multiplechoiceopenai": { choices: 4, kind: "multiplechoice" },
  "/api/rightorwrongopenai": { choices: 4, kind: "rightorwrong" },
};

function buildPrompt(topic, kind) {
  const base = `Generate ${QUESTION_COUNT} quiz questions about "${topic}" for a casual arcade trivia game. Keep each question and each choice short (under 10 words).`;
  if (kind === "truefalse") {
    return `${base} Each question is a true/false statement. "choices" must always be exactly ["True", "False"], and "correctAnswer" must be either "True" or "False".`;
  }
  return `${base} Each question has exactly 4 short multiple-choice options in "choices", and "correctAnswer" must exactly match one of them.`;
}

async function generateQuestions(topic, kind, apiKey) {
  const body = {
    contents: [{ parts: [{ text: buildPrompt(topic, kind) }] }],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          questions: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                question: { type: "STRING" },
                choices: { type: "ARRAY", items: { type: "STRING" } },
                correctAnswer: { type: "STRING" },
              },
              required: ["question", "choices", "correctAnswer"],
            },
          },
        },
        required: ["questions"],
      },
    },
  };

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }
  );

  if (!res.ok) {
    throw new Error(`Gemini request failed: ${res.status} ${await res.text()}`);
  }

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini returned no content");

  const parsed = JSON.parse(text);

  // game3 expects correctAnswer as an array (it checks correctAnswer.includes(choice))
  if (kind === "rightorwrong") {
    parsed.questions = parsed.questions.map((q) => ({
      ...q,
      correctAnswer: [q.correctAnswer],
    }));
  }

  return parsed;
}

const worker = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const route = ROUTES[url.pathname];

    if (request.method === "POST" && route) {
      try {
        const { topic } = await request.json();
        if (!topic) {
          return Response.json({ error: "topic is required" }, { status: 400 });
        }
        const result = await generateQuestions(String(topic), route.kind, env.GEMINI_API_KEY);
        return Response.json(result);
      } catch (err) {
        return Response.json({ error: err.message }, { status: 502 });
      }
    }

    return env.ASSETS.fetch(request);
  },
};

export default worker;
