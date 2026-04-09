"use client";

import React, { useState } from "react";
import Image from "next/image";

type Sentiment = "JOY" | "SADNESS" | "ANGER" | "FEAR" | "DISGUST";

interface AnalysisResult {
  title: string;
  sentiment: Sentiment;
  score: number;
  explanation: string;
  suggestion: string;
}

const SENTIMENTS = [
  { id: "JOY", label: "기쁨", emoji: "😊", color: "255, 200, 0", activeColor: "bg-yellow-100 border-yellow-400" },
  { id: "SADNESS", label: "슬픔", emoji: "😟", color: "100, 149, 237", activeColor: "bg-blue-100 border-blue-400" },
  { id: "ANGER", label: "분노", emoji: "😠", color: "255, 99, 71", activeColor: "bg-red-100 border-red-400" },
  { id: "FEAR", label: "두려움", emoji: "😨", color: "123, 104, 238", activeColor: "bg-indigo-100 border-indigo-400" },
  { id: "DISGUST", label: "불쾌", emoji: "🤢", color: "144, 238, 144", activeColor: "bg-green-100 border-green-400" },
] as const;

export default function Home() {
  const [diaryText, setDiaryText] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [mounted, setMounted] = useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const handleAnalyze = async () => {
    if (!diaryText.trim()) return;
    
    setIsAnalyzing(true);
    setResult(null); // 분석 시작 시 이전 결과 초기화

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: diaryText }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "분석 중 오류가 발생했습니다.");
      }

      setResult(data);
    } catch (error: any) {
      console.error(error);
      alert(`AI 분석 실패: ${error.message}`);
    } finally {
      setIsAnalyzing(false);
    }

  };

  const currentDate = new Date();
  const day = currentDate.getDate();
  const month = currentDate.getMonth() + 1;
  const dayName = mounted ? currentDate.toLocaleString("ko-KR", { weekday: "long" }) : "";
  const time = mounted ? currentDate.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }) : "";

  return (
    <div className="min-h-screen bg-[#f1f5f9] flex flex-col items-center py-12 px-6">
      <div className="w-full max-w-2xl flex flex-col gap-8">
        {/* Header */}
        <header className="flex justify-between items-end">
          <div className="flex flex-col">
            <h1 className="text-7xl font-bold text-slate-300 tracking-tighter opacity-70 leading-none">
              {month}월 {day}일
            </h1>
          </div>
          <div className="text-right">
            <h2 className="text-2xl font-semibold text-slate-800">아침의 사색</h2>
            <p className="text-sm font-medium text-slate-500 mt-1 uppercase tracking-widest min-h-[1.25rem]">
              {mounted && `${dayName} • ${time}`}
            </p>
          </div>
        </header>

        {/* Diary Editor Area */}
        <section className="relative glass-card rounded-[40px] p-10 flex flex-col shadow-2xl overflow-hidden border border-white/40">
          <textarea
            className="w-full min-h-[300px] text-lg text-slate-700 bg-transparent border-none outline-none resize-none placeholder:text-slate-400 font-light leading-relaxed"
            placeholder="오늘의 기분은 어떠신가요?"
            value={diaryText}
            onChange={(e) => setDiaryText(e.target.value)}
          />
          <div className="flex justify-end mt-4">
            <button
              onClick={handleAnalyze}
              disabled={isAnalyzing || !diaryText.trim()}
              className={`
                group flex items-center gap-2 px-8 py-4 rounded-full text-white font-semibold transition-all duration-300
                ${isAnalyzing 
                  ? "bg-slate-400 cursor-not-allowed" 
                  : "bg-gradient-to-r from-indigo-600 to-violet-600 hover:shadow-lg hover:shadow-indigo-500/30 active:scale-95"}
              `}
            >
              {isAnalyzing ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              )}
              {isAnalyzing ? "분석 중..." : "AI 분석"}
            </button>
          </div>
        </section>

        {/* Sentiment Icons Area */}
        <section className="flex flex-col items-center gap-6 mt-4">
          {result?.title && (
            <h3 className="text-2xl font-bold text-slate-800 animate-in fade-in zoom-in duration-500 bg-white/50 px-6 py-2 rounded-2xl shadow-sm border border-white/20">
              {result.title}
            </h3>
          )}
          <div className="flex justify-between w-full max-w-sm px-4 py-3 bg-white/40 backdrop-blur-md rounded-full border border-white/20 shadow-lg">
            {SENTIMENTS.map((s) => {
              const isActive = result?.sentiment === s.id;
              return (
                <div key={s.id} className="flex flex-col items-center gap-2">
                  <div
                    className={`
                      w-12 h-12 flex items-center justify-center rounded-full text-2xl transition-all duration-500 sentiment-dot
                      ${isActive ? "scale-125 bg-white shadow-xl ring-4 ring-white/50 border" : "bg-white/30 grayscale opacity-60"}
                    `}
                    style={isActive ? { borderColor: `rgb(${s.color})`, color: `rgb(${s.color})` } : {}}
                  >
                    {s.emoji}
                  </div>
                  <span className={`text-[11px] font-bold tracking-tight ${isActive ? "text-slate-800" : "text-slate-400"}`}>
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* AI Analysis Result Area */}
        {result && (
          <section className="glass-card rounded-[40px] p-10 flex flex-col gap-6 shadow-2xl animate-in fade-in slide-in-from-bottom-8 duration-700 border border-white/40">
            {(() => {
              const sentimentData = SENTIMENTS.find(s => s.id === result.sentiment);
              if (!sentimentData) return null;
              
              return (
                <>
                  <div className="flex items-start gap-4">
                    <div className="bg-indigo-600 p-3 rounded-2xl shadow-lg shadow-indigo-200">
                      <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                      </svg>
                    </div>
                    <div className="flex flex-col">
                      <h3 className="text-xl font-bold text-slate-800">AI 일기 감성 분석 결과</h3>
                      <p className="text-xs font-medium text-slate-400 uppercase tracking-tighter">Powered by Gemini AI</p>
                    </div>
                  </div>

                  <p className="text-slate-600 leading-relaxed font-light text-lg">
                    {result.explanation.split(sentimentData.label).map((part, i, arr) => (
                      <span key={i}>
                        {part}
                        {i < arr.length - 1 && (
                          <span style={{ color: `rgb(${sentimentData.color})` }} className="font-semibold">
                            '{sentimentData.label}'
                          </span>
                        )}
                      </span>
                    ))}
                  </p>
                </>
              );
            })()}

            <div className="bg-slate-50/80 rounded-3xl p-8 flex flex-col gap-3 border border-slate-100">
              <h4 className="text-indigo-500 font-bold text-xs tracking-widest uppercase">AI 제안</h4>
              <p className="text-slate-600 italic font-light leading-relaxed">
                "{result.suggestion}"
              </p>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}


