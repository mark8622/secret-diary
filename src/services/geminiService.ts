import { GoogleGenerativeAI } from '@google/generative-ai';
import type { DiaryEntry } from '../types/diary';

/**
 * Format diary entries into a clean text block for prompt injection.
 */
function formatDiariesForPrompt(entries: DiaryEntry[]): string {
  if (entries.length === 0) {
    return '작성된 일기가 없습니다.';
  }

  return entries
    .map(
      (entry) => `날짜: ${entry.date}
제목: ${entry.title}
감정: ${entry.mood || '지정되지 않음'}
내용: ${entry.body}
----------------------------------------`
    )
    .join('\n');
}

/**
 * Request a structured summary of diaries within a specific date range.
 */
export async function summarizeDiaries(entries: DiaryEntry[], apiKey: string): Promise<string> {
  if (!apiKey) {
    throw new Error('Gemini API 키가 설정되지 않았습니다.');
  }
  if (entries.length === 0) {
    return '선택한 기간 동안 작성된 일기가 없어 분석을 수행할 수 없습니다.';
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

  const formattedDiaries = formatDiariesForPrompt(entries);

  const prompt = `너는 사용자의 개인 일기를 분석하는 조용하고 신중한 AI 비서다.

아래 일기들을 바탕으로 다음을 한국어로 요약해라. 각 항목을 성실하고 정성껏 요약해줘.

1. 전체 요약
2. 반복적으로 나타난 감정
3. 자주 등장한 주제
4. 사용자가 신경 쓰고 있는 일
5. 긍정적인 변화
6. 조심하면 좋을 점

단, 사용자를 비난하거나 단정하지 말고 부드럽게 표현해라.

[일기 목록]
${formattedDiaries}`;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error: any) {
    console.error('Gemini API Error:', error);
    throw new Error(`Gemini API 분석 중 오류가 발생했습니다: ${error?.message || error}`);
  }
}

/**
 * Ask a custom natural language question about the diaries.
 */
export async function askGemini(entries: DiaryEntry[], question: string, apiKey: string): Promise<string> {
  if (!apiKey) {
    throw new Error('Gemini API 키가 설정되지 않았습니다.');
  }
  if (!question.trim()) {
    throw new Error('질문 내용을 입력해 주세요.');
  }
  if (entries.length === 0) {
    return '분석할 일기가 없습니다.';
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

  const formattedDiaries = formatDiariesForPrompt(entries);

  const prompt = `너는 사용자의 개인 일기를 분석하는 조용하고 신중한 AI 비서다.
사용자의 질문: "${question}"

아래 일기들을 바탕으로 사용자의 질문에 한국어로 성실하고 친절하게 답변해라.
단, 일기에 쓰여있지 않은 내용은 추측하여 지어내거나 과장하지 말아라.

[일기 목록]
${formattedDiaries}`;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error: any) {
    console.error('Gemini API Error:', error);
    throw new Error(`Gemini API 답변 중 오류가 발생했습니다: ${error?.message || error}`);
  }
}
