import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

const apiKey = process.env.GEMINI_API_KEY;

const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export async function POST(request: Request) {
  try {
    if (!apiKey) {
      return NextResponse.json(
        {
          error: "GEMINI_API_KEY is missing. Check your .env.local file.",
        },
        { status: 500 }
      );
    }

    const body = await request.json();

    const {
      question,
      answer,
      interviewType,
      difficulty,
      roundNumber,
      roundName,
    } = body;

    if (!question || !answer) {
      return NextResponse.json(
        {
          error: "Question and answer are required.",
        },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({
      apiKey,
    });

    const prompt = `
You are an AI interview evaluator.

Evaluate the candidate's answer objectively.

Round:
${roundNumber || "N/A"} - ${roundName || "General"}

Interview type:
${interviewType || "General"}

Difficulty:
${difficulty || "Medium"}

Question:
${question}

Candidate answer:
${answer}

Evaluate these four categories from 0 to 100:

1. Relevance
2. Communication
3. Technical Accuracy
4. Confidence

Also provide:
- overall score
- short feedback
- strengths
- improvements

Return ONLY valid JSON.

Required format:

{
  "overall_score": 0,
  "relevance_score": 0,
  "communication_score": 0,
  "technical_score": 0,
  "confidence_score": 0,
  "feedback": "",
  "strengths": [],
  "improvements": []
}

Rules:
- All scores must be integers from 0 to 100.
- strengths must be an array of short strings.
- improvements must be an array of short strings.
- Do not use markdown.
- Do not wrap the JSON in backticks.
- Return JSON only.
`;

    // Retry temporary Gemini 503 errors automatically
    let response;
    let lastError: unknown = null;

    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        response = await ai.models.generateContent({
          model: "gemini-3.6-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
          },
        });

        // Successful response
        break;
      } catch (error: unknown) {
        lastError = error;

        const errorText =
          error instanceof Error
            ? error.message
            : JSON.stringify(error);

        console.error(
          `Gemini attempt ${attempt}/${maxAttempts} failed:`,
          errorText
        );

        // Only retry temporary availability/server errors
        const isTemporaryError =
          errorText.includes("503") ||
          errorText.includes("UNAVAILABLE") ||
          errorText.includes("high demand") ||
          errorText.includes("temporarily unavailable");

        if (!isTemporaryError || attempt === maxAttempts) {
          throw error;
        }

        // Wait:
        // Attempt 1 → 2 seconds
        // Attempt 2 → 4 seconds
        const delay = attempt * 2000;

        console.log(`Retrying Gemini in ${delay / 1000} seconds...`);

        await sleep(delay);
      }
    }

    if (!response) {
      throw lastError || new Error("Gemini did not return a response.");
    }

    const output = response.text?.trim();

    if (!output) {
      return NextResponse.json(
        {
          error: "Gemini returned an empty response.",
        },
        { status: 500 }
      );
    }

    let evaluation;

    try {
      evaluation = JSON.parse(output);
    } catch (parseError) {
      console.error("Gemini JSON parse error:", parseError);
      console.error("Gemini output:", output);

      return NextResponse.json(
        {
          error: "Gemini returned invalid JSON.",
          raw: output,
        },
        { status: 500 }
      );
    }

    // Basic score validation
    const scoreFields = [
      "overall_score",
      "relevance_score",
      "communication_score",
      "technical_score",
      "confidence_score",
    ];

    for (const field of scoreFields) {
      const value = evaluation[field];

      if (
        typeof value !== "number" ||
        value < 0 ||
        value > 100
      ) {
        return NextResponse.json(
          {
            error: `Invalid AI score received for ${field}.`,
          },
          { status: 500 }
        );
      }
    }

    return NextResponse.json(evaluation);
  } catch (error: unknown) {
    console.error("GEMINI EVALUATION ERROR:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Unknown Gemini error";

    return NextResponse.json(
      {
        error: message,
      },
      { status: 500 }
    );
  }
}