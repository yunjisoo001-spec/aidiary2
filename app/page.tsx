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
  const [history, setHistory] = useState<{ datetime: string; diary: string }[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const handleAnalyze = async () => {
    if (!diaryText.trim()) return;
    
    setIsAnalyzing(true);
    setResult(null);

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

  const handleRestart = () => {
    if (confirm("일기를 초기화하시겠습니까? 작성 중인 내용은 사라집니다.")) {
      setDiaryText("");
      setResult(null);
    }
  };

  const handleSave = async () => {
    if (!diaryText.trim()) {
      alert("저장할 내용이 없습니다.");
      return;
    }

    const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyEZ6GsGoD_XUG--gSmgYDDHRpkTeYCWcghldosFTreyiQZx-p9TQx6kkDd2oPRcqbwfA/exec";

    try {
      await fetch(GOOGLE_SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          datetime: new Date().toLocaleString("ko-KR"),
          diary: diaryText,
        }),
      });

      alert("구글 시트에 일기가 안전하게 기록되었습니다.");
      handleLoad(); // 저장 후 목록 갱신
    } catch (error) {
      console.error("Save error:", error);
      alert("저장 중 오류가 발생했습니다.");
    }
  };

  const handleLoad = async () => {
    setIsLoadingHistory(true);
    const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyEZ6GsGoD_XUG--gSmgYDDHRpkTeYCWcghldosFTreyiQZx-p9TQx6kkDd2oPRcqbwfA/exec";

    try {
      const response = await fetch(GOOGLE_SCRIPT_URL);
      if (!response.ok) throw new Error("데이터를 가져오는 데 실패했습니다.");
      
      const data = await response.json();
      // 데이터가 배열인지 확인 후 최신순 정렬
      if (Array.isArray(data)) {
        setHistory(data.slice(1).reverse()); // 헤더 제외하고 역순
      }
    } catch (error) {
      console.error("Load error:", error);
      alert("일기를 불러오는 중 오류가 발생했습니다. Apps Script의 doGet 설정을 확인해 주세요.");
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const currentDate = new Date();
  const day = currentDate.getDate();
  const month = currentDate.getMonth() + 1;
  const dayName = mounted ? currentDate.toLocaleString("ko-KR", { weekday: "long" }) : "";
  const time = mounted ? currentDate.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }) : "";

  return (
    <div className="min-h-screen bg-[#f1f5f9] flex flex-col items-center py-12 px-6 font-sans">
      <div className="w-full max-w-2xl flex flex-col gap-8">
        {/* Header */}
        <header className="flex justify-between items-start">
          <div className="flex flex-col">
            <h1 className="text-7xl font-bold text-slate-300 tracking-tighter opacity-70 leading-none">
              {month}월 {day}일
            </h1>
          </div>
          <div className="text-right flex flex-col gap-3">
            <div>
              <p className="text-sm font-medium text-slate-500 mt-1 uppercase tracking-widest min-h-[1.25rem]">
                {mounted && `${dayName} • ${time}`}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={handleLoad}
                disabled={isLoadingHistory}
                className="px-4 py-1.5 text-xs font-semibold text-slate-500 bg-white/70 border border-slate-200 rounded-lg hover:bg-slate-50 transition-all flex items-center gap-1 shadow-sm disabled:opacity-50"
              >
                🕗 {isLoadingHistory ? "불러오는 중..." : "목록"}
              </button>
              <button
                onClick={handleRestart}
                className="px-4 py-1.5 text-xs font-semibold text-slate-500 bg-white/50 border border-slate-200 rounded-lg hover:bg-slate-50 transition-all shadow-sm"
              >
                재시작
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-800 rounded-lg hover:bg-slate-700 transition-all shadow-sm"
              >
                저장
              </button>
            </div>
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

        {/* Sentiment Area */}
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

        {/* AI Result Area */}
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

        {/* History Area */}
        {history.length > 0 && (
          <section className="flex flex-col gap-4 mt-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h3 className="text-xl font-bold text-slate-800 px-2">과거 일기 기록</h3>
            <div className="flex flex-col gap-3">
              {history.map((item, idx) => (
                <div 
                  key={idx} 
                  className="bg-white/60 backdrop-blur-sm p-6 rounded-[30px] border border-white/40 shadow-sm hover:shadow-md transition-all cursor-pointer group"
                  onClick={() => setDiaryText(item.diary)}
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-indigo-500 uppercase tracking-wider">{item.datetime}</span>
                    <span className="text-[10px] text-slate-400 group-hover:text-slate-600 transition-colors">클릭하여 불러오기</span>
                  </div>
                  <p className="text-slate-600 line-clamp-2 text-sm leading-relaxed">{item.diary}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
