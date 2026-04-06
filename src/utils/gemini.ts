import { GoogleGenerativeAI } from "@google/generative-ai";
import { format, addDays } from "date-fns";

// This should ideally be in an .env file, but for local rapid development 
// we'll provide a way to set it in the App UI or use a placeholder.
let genAI: any = null;
let customBaseUrl: string | null = null;

export const initGemini = (apiKey: string, proxyUrl?: string) => {
  genAI = new GoogleGenerativeAI(apiKey);
  customBaseUrl = proxyUrl || null;
};

export const parseSchedulesWithAI = async (text: string) => {
  if (!genAI) throw new Error("请先设置 Gemini API Key");

  // 使用 gemini-2.5-flash-lite 模型，这是目前最先进的轻量级模型
  const model = genAI.getGenerativeModel({ 
    model: "gemini-2.5-flash-lite",
  });
  
  const today = new Date();
  const todayStr = format(today, 'yyyy-MM-dd');
  const tomorrowStr = format(addDays(today, 1), 'yyyy-MM-dd');

  const prompt = `
    你是一个自律日程规划助手。你的任务是将用户口述或输入的日程安排转换为结构化的 JSON 数据。
    
    当前日期: ${todayStr}
    明天日期: ${tomorrowStr}

    数据结构定义:
    type Schedule = {
      title: string; // 任务名称
      date: string; // 日期 (YYYY-MM-DD)
      startTime: string; // 开始时间 (HH:mm 格式，24小时制)
      targetDuration: number; // 持续时长 (单位：分钟，整数)
      points: number; // 完成奖励积分 (整数)
      failPoints: number; // 失败扣除积分 (整数)
    }

    约束条件:
    1. 仅返回 JSON 数组，不要包含任何解释文字。
    2. 如果用户没提到日期，默认认为是今天 (${todayStr})。
    3. 如果用户没提到奖励积分，默认 10。
    4. 如果用户没提到失败扣分，默认 5。
    5. 如果用户没提到开始时间，默认 09:00。
    6. 如果用户没提到时长，默认 25。
    7. 如果提到“明天”，使用日期 ${tomorrowStr}。

    用户输入: "${text}"

    返回示例:
    [
      {"title": "健身", "date": "2026-04-07", "startTime": "18:00", "targetDuration": 60, "points": 30, "failPoints": 15}
    ]
  `;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const textResponse = response.text();
    
    // Improved JSON extraction: find the first '[' and last ']'
    const startIdx = textResponse.indexOf('[');
    const endIdx = textResponse.lastIndexOf(']');
    
    if (startIdx === -1 || endIdx === -1) {
      console.error("Gemini raw response:", textResponse);
      throw new Error("模型返回格式错误，未能识别出日程列表。");
    }
    
    const jsonStr = textResponse.substring(startIdx, endIdx + 1);
    return JSON.parse(jsonStr);
  } catch (error: any) {
    console.error("Gemini Detail Error:", error);
    if (error.message?.includes("API_KEY_INVALID")) {
      throw new Error("API Key 无效，请重新设置。");
    }
    if (error.message?.includes("SAFETY")) {
      throw new Error("内容触发了安全过滤，请修改输入。");
    }
    if (error.message?.includes("fetch")) {
      throw new Error(`网络连接失败: ${error.message}。请检查 API 状态或浏览器控制台（F12）获取更多信息。`);
    }
    throw new Error(`解析失败: ${error.message || "未知错误"}`);
  }
};
