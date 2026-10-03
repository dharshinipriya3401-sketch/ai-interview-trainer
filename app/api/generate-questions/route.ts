import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

const apiKey = process.env.GEMINI_API_KEY;

const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

function getErrorStatus(error: unknown): number | null {
  if (typeof error !== "object" || error === null) {
    return null;
  }

  if ("status" in error) {
    const status = Number(
      (error as { status?: unknown }).status
    );

    return Number.isFinite(status) ? status : null;
  }

  return null;
}

async function generateWithRetry(
  ai: GoogleGenAI,
  prompt: string,
  maxAttempts = 3
) {
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      console.log(
        `🤖 Gemini attempt ${attempt}/${maxAttempts}`
      );

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      console.log("✅ Gemini response received");

      return response;
    } catch (error: unknown) {
      lastError = error;

      const status = getErrorStatus(error);

      console.error(
        `❌ Gemini attempt ${attempt} failed. Status:`,
        status
      );

      if (error instanceof Error) {
        console.error("Error:", error.message);
      }

      // Retry only temporary errors.
      if (status !== 503 && status !== 429) {
        throw error;
      }

      // Don't wait after the final attempt.
      if (attempt < maxAttempts) {
        const delay = 1500 * Math.pow(2, attempt - 1);

        console.log(
          `⏳ Waiting ${delay}ms before retry...`
        );

        await sleep(delay);
      }
    }
  }

  throw lastError;
}

export async function POST(request: Request) {
  try {
    if (!apiKey) {
      return NextResponse.json(
        {
          error: "GEMINI_API_KEY is missing.",
        },
        { status: 500 }
      );
    }

    const body = await request.json();

    const {
      role,
      difficulty,
      interviewType,
      roundNumber,
      roundName,
    } = body;

    if (!role || !difficulty || !roundNumber || !roundName) {
      return NextResponse.json(
        {
          error:
            "Role, difficulty, round number and round name are required.",
        },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({
      apiKey,
    });

    const prompt = `
You are an expert AI interviewer.

Generate exactly 5 interview questions for the candidate.

Candidate target role:
${role}

Difficulty:
${difficulty}

Interview type:
${interviewType || "Full Mock"}

Current round:
Round ${roundNumber} - ${roundName}

Important requirements:

1. Generate exactly 5 questions.
2. Questions must be relevant to the candidate's target role.
3. Follow the selected difficulty strictly.
4. Questions must be different from each other.
5. Do not ask generic filler questions just to complete the count.
6. Each question should test a meaningful skill or competency.
7. Questions should feel like a real professional interview.
8. Do not provide answers.
9. Do not number the questions inside the question text.
10. Return ONLY valid JSON.
11. Return exactly 5 objects in the questions array.

For different rounds:

Round 1:
Focus mainly on introduction, background, experience, projects,
motivation and role-related fundamentals.

Round 2:
Focus mainly on technical knowledge, problem solving,
role-specific concepts and practical understanding.

Round 3:
Focus mainly on behavioral, situational, decision-making,
real-world workplace scenarios and deeper role-related questions.

Required JSON format:

{
  "questions": [
    {
      "question": "Question text here"
    },
    {
      "question": "Question text here"
    },
    {
      "question": "Question text here"
    },
    {
      "question": "Question text here"
    },
    {
      "question": "Question text here"
    }
  ]
}
`;

    // Gemini call with automatic retry
    const response = await generateWithRetry(
      ai,
      prompt,
      3
    );

    const output = response.text?.trim();

    if (!output) {
      return NextResponse.json(
        {
          error: "Gemini returned an empty response.",
        },
        { status: 500 }
      );
    }

    let result;

    try {
      result = JSON.parse(output);
    } catch (error) {
      console.error(
        "❌ Question JSON parse error:",
        error
      );

      console.error(
        "Gemini output:",
        output
      );

      return NextResponse.json(
        {
          error: "Gemini returned invalid JSON.",
          raw: output,
        },
        { status: 500 }
      );
    }

    if (
      !result.questions ||
      !Array.isArray(result.questions) ||
      result.questions.length !== 5
    ) {
      return NextResponse.json(
        {
          error:
            "Gemini did not return exactly 5 questions.",
          raw: result,
        },
        { status: 500 }
      );
    }

    const validQuestions = result.questions.every(
      (item: unknown) =>
        typeof item === "object" &&
        item !== null &&
        "question" in item &&
        typeof (item as { question: unknown }).question ===
          "string" &&
        (
          item as { question: string }
        ).question.trim().length > 0
    );

    if (!validQuestions) {
      return NextResponse.json(
        {
          error:
            "Gemini returned an invalid question format.",
        },
        { status: 500 }
      );
    }

    const questions = result.questions.map(
      (item: { question: string }) => ({
        question: item.question.trim(),
      })
    );

    console.log(
      `🎯 Round ${roundNumber}: Generated ${questions.length} questions`
    );

    return NextResponse.json({
      questions,
    });
  } catch (error: unknown) {
    console.error(
      "🔥 GENERATE QUESTIONS ERROR:",
      error
    );

    const status = getErrorStatus(error);

    const message =
      error instanceof Error
        ? error.message
        : "Unknown Gemini error";

    // Temporary Gemini server overload
    if (status === 503) {
      return NextResponse.json(
        {
          error:
            "Gemini is temporarily busy. Please try again in a few seconds.",
          retryable: true,
        },
        {
          status: 503,
          headers: {
            "Retry-After": "5",
          },
        }
      );
    }

    // Gemini quota/rate limit
    if (status === 429) {
      return NextResponse.json(
        {
          error:
            "Gemini API quota or rate limit was reached. Please try again later.",
          retryable: false,
        },
        {
          status: 429,
        }
      );
    }

    return NextResponse.json(
      {
        error: message,
      },
      { status: 500 }
    );
  }
}