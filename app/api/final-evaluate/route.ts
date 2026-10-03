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
        `🤖 Final evaluation attempt ${attempt}/${maxAttempts}`
      );

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      console.log("✅ Final evaluation response received");

      return response;
    } catch (error: unknown) {
      lastError = error;

      const status = getErrorStatus(error);

      console.error(
        `❌ Final evaluation attempt ${attempt} failed. Status:`,
        status
      );

      if (error instanceof Error) {
        console.error("Error:", error.message);
      }

      // Retry temporary server errors and rate limits.
      if (status !== 503 && status !== 429) {
        throw error;
      }

      // Don't wait after the last attempt.
      if (attempt < maxAttempts) {
        const delay = 2000 * Math.pow(2, attempt - 1);

        console.log(
          `⏳ Waiting ${delay}ms before final evaluation retry...`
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
      answers,
    } = body;

    if (!role || !difficulty || !answers) {
      return NextResponse.json(
        {
          error:
            "Role, difficulty and answers are required.",
        },
        { status: 400 }
      );
    }

    if (!Array.isArray(answers) || answers.length !== 15) {
      return NextResponse.json(
        {
          error: "Exactly 15 answers are required.",
        },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({
      apiKey,
    });

    const answerText = answers
      .map(
        (item: {
          questionNumber: number;
          question: string;
          answer: string;
          roundNumber: number;
          roundName: string;
        }) => `
Question ${item.questionNumber}
Round: ${item.roundNumber} - ${item.roundName}

Question:
${item.question}

Candidate Answer:
${item.answer}
`
      )
      .join("\n");

    const prompt = `
You are an expert professional interview evaluator.

Evaluate the candidate's COMPLETE interview.

Candidate target role:
${role}

Interview type:
${interviewType || "Full Mock"}

Difficulty:
${difficulty}

The interview contains 3 rounds and exactly 15 questions.

IMPORTANT:
- Evaluate the candidate based on the target role.
- Evaluate the complete interview, not isolated answers only.
- Consider consistency across answers.
- Do not reward empty or meaningless answers.
- Do not invent candidate experience.
- Technical accuracy must depend on the target role.
- Communication should consider clarity and structure.
- Confidence should consider how confidently and directly the candidate communicates.
- Relevance should measure how directly the answer addresses the question.
- Give objective professional feedback.
- Return exactly 15 question evaluations.
- Question numbers must remain 1 to 15.
- Scores must be integers from 0 to 100.
- Return ONLY valid JSON.
- Do not use markdown.
- Do not wrap JSON in backticks.

Candidate interview:

${answerText}

Required JSON:

{
  "overall_score": 0,
  "relevance_score": 0,
  "communication_score": 0,
  "technical_score": 0,
  "confidence_score": 0,
  "evaluations": [
    {
      "questionNumber": 1,
      "relevance_score": 0,
      "communication_score": 0,
      "technical_score": 0,
      "confidence_score": 0,
      "overall_score": 0,
      "feedback": ""
    }
  ]
}

Rules:
1. evaluations must contain exactly 15 objects.
2. Include questionNumber 1 through 15 exactly once.
3. All scores must be integers from 0 to 100.
4. feedback must be short and specific.
5. Do not include strengths or improvements inside individual feedback.
`;

    // Gemini final evaluation with automatic retry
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
        "❌ FINAL EVALUATION JSON ERROR:",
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
      !result.evaluations ||
      !Array.isArray(result.evaluations) ||
      result.evaluations.length !== 15
    ) {
      return NextResponse.json(
        {
          error:
            "Gemini did not return evaluations for all 15 questions.",
          raw: result,
        },
        { status: 500 }
      );
    }

    // Make sure question numbers are exactly 1-15.
    const questionNumbers = result.evaluations
      .map(
        (item: { questionNumber?: unknown }) =>
          Number(item.questionNumber)
      )
      .sort((a: number, b: number) => a - b);

    const validQuestionNumbers = questionNumbers.every(
      (number: number, index: number) =>
        number === index + 1
    );

    if (!validQuestionNumbers) {
      return NextResponse.json(
        {
          error:
            "Gemini returned invalid question numbers.",
          raw: result,
        },
        { status: 500 }
      );
    }

    const evaluations = result.evaluations.map(
      (item: {
        questionNumber: number;
        relevance_score: number;
        communication_score: number;
        technical_score: number;
        confidence_score: number;
        overall_score: number;
        feedback: string;
      }) => ({
        questionNumber: Number(item.questionNumber),
        relevance_score: Number(item.relevance_score) || 0,
        communication_score:
          Number(item.communication_score) || 0,
        technical_score:
          Number(item.technical_score) || 0,
        confidence_score:
          Number(item.confidence_score) || 0,
        overall_score:
          Number(item.overall_score) || 0,
        feedback:
          typeof item.feedback === "string"
            ? item.feedback.trim()
            : "",
      })
    );

    console.log(
      `🎯 Final evaluation completed for ${evaluations.length} questions`
    );

    return NextResponse.json({
      overall_score: Number(result.overall_score) || 0,
      relevance_score:
        Number(result.relevance_score) || 0,
      communication_score:
        Number(result.communication_score) || 0,
      technical_score:
        Number(result.technical_score) || 0,
      confidence_score:
        Number(result.confidence_score) || 0,
      evaluations,
    });
  } catch (error: unknown) {
    console.error(
      "🔥 FINAL GEMINI EVALUATION ERROR:",
      error
    );

    const status = getErrorStatus(error);

    const message =
      error instanceof Error
        ? error.message
        : "Unknown Gemini error";

    if (status === 503) {
      return NextResponse.json(
        {
          error:
            "Gemini is temporarily busy. Please try the final evaluation again in a few seconds.",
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