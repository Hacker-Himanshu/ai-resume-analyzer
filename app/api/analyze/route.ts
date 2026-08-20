// app/api/analyze/route.ts

import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { getPath } from "pdf-parse/worker";
import { PDFParse } from "pdf-parse";

PDFParse.setWorker(getPath());

export const runtime = "nodejs";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export async function POST(request: Request) {
  let parser: PDFParse | undefined;

  try {
    const formData = await request.formData();

    const resume = formData.get("resume");
    const jobDescription = formData.get("jobDescription");

    if (!(resume instanceof File) || !jobDescription) {
      return NextResponse.json(
        { error: "Please upload a PDF resume and add a job description." },
        { status: 400 }
      );
    }

    if (resume.type !== "application/pdf") {
      return NextResponse.json(
        { error: "Please upload a PDF file only." },
        { status: 400 }
      );
    }

    if (resume.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Please upload a PDF smaller than 5 MB." },
        { status: 400 }
      );
    }

    const fileBuffer = Buffer.from(await resume.arrayBuffer());

    parser = new PDFParse({ data: fileBuffer });
    const pdfResult = await parser.getText();
    const resumeText = pdfResult.text;

    if (!resumeText.trim()) {
      return NextResponse.json(
        { error: "No readable text was found in this PDF." },
        { status: 400 }
      );
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `
You are an expert resume reviewer.

Compare this resume with this job description.

Resume:
${resumeText}

Job description:
${jobDescription}
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            score: { type: "integer" },
            matchedSkills: {
              type: "array",
              items: { type: "string" },
            },
            missingSkills: {
              type: "array",
              items: { type: "string" },
            },
            suggestion: { type: "string" },
          },
          required: [
            "score",
            "matchedSkills",
            "missingSkills",
            "suggestion",
          ],
        },
      },
    });

    const resultText = response.text;

    if (!resultText) {
      throw new Error("Gemini returned no text.");
    }

    return NextResponse.json(JSON.parse(resultText));
  } catch (error) {
    console.error("PDF or Gemini error:", error);

    return NextResponse.json(
      { error: "Unable to analyze the resume. Please try again." },
      { status: 500 }
    );
  } finally {
    if (parser) {
      await parser.destroy();
    }
  }
}