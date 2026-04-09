import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  
  if (!apiKey) {
    return NextResponse.json({ error: "API Key가 설정되지 않았습니다. .env.local 파일을 확인해주세요." }, { status: 500 });
  }

  const genAI = new GoogleGenerativeAI(apiKey);

  try {
    const { text } = await req.json();


    if (!text) {
      return NextResponse.json({ error: "Text is required" }, { status: 400 });
    }

    // gemini-3.1-flash-lite-preview (as explicitly requested)
    const model = genAI.getGenerativeModel({ 
      model: "gemini-3.1-flash-lite-preview", 
    });



    const prompt = `
      You are a professional diary sentiment analyzer. 
      Analyze the following diary entry and output the result in STRICT JSON format.
      
      Entry: "${text}"
      
      Response Format:
      {
        "title": "A short, poetic Korean title (2-10 words)",
        "sentiment": "JOY" | "SADNESS" | "ANGER" | "FEAR" | "DISGUST",
        "score": number (0-100),
        "explanation": "Korean text explaining why (gentle, professional tone).",
        "suggestion": "Korean empathetic suggestion."
      }
      
      Rules:
      1. ONLY return the JSON object. Do not include markdown \`\`\`json tags.
      2. If you cannot analyze, return a default JSON with "JOY" and a placeholder explanation.
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const responseText = response.text();
    
    console.log("Gemini Response:", responseText);

    try {
      // More robust JSON cleaning
      const cleanJson = responseText.replace(/```json/g, "").replace(/```/g, "").trim();
      const resultJson = JSON.parse(cleanJson);
      return NextResponse.json(resultJson);
    } catch (parseError) {
      console.error("JSON Parse Error:", responseText);
      return NextResponse.json({ 
        title: "오늘의 일기",
        sentiment: "JOY", 
        score: 0, 
        explanation: "분석 결과를 처리하는 중에 문제가 발생했습니다.", 
        suggestion: "내용을 조금 더 자세히 적어보시면 어떨까요?" 
      });
    }
  } catch (error: any) {
    console.error("Gemini API Error details:", error.message || error);
    return NextResponse.json({ error: error.message || "Failed to analyze" }, { status: 500 });
  }
}

