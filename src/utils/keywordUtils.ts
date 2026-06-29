/**
 * Simple keyword extraction helper that cleans text and returns the top 5 most frequent terms.
 * Suitable for a lightweight, dependency-free local MVP implementation.
 */
export function extractKeywords(title: string, body: string): string[] {
  const text = `${title} ${body}`;
  
  // Clean special characters, keeping letters, numbers, and Korean characters
  const cleaned = text.replace(/[^a-zA-Z0-9ㄱ-ㅎㅏ-ㅣ가-힣\s]/g, ' ');
  const words = cleaned.split(/\s+/);

  // Stopwords / common particles to remove in Korean (basic heuristic)
  const basicStopwords = new Set([
    '오늘', '내일', '어제', '그리고', '하지만', '그래서', '그러나', '하는', '한다', '했다', '하고',
    '있는', '있다', '없다', '매우', '아주', '정말', '너무', '많이', '조금', '다시', '그냥', '이제'
  ]);

  const candidates: string[] = [];

  for (const w of words) {
    let word = w.trim();
    if (word.length < 2) continue;

    // Basic Korean particle trimming (e.g. ~를, ~을, ~은, ~는, ~이, ~가, ~에, ~의, ~로, ~으로, ~과, ~와)
    // A simple heuristic for MVP
    if (word.endsWith('은') || word.endsWith('는') || word.endsWith('이') || word.endsWith('가') ||
        word.endsWith('을') || word.endsWith('를') || word.endsWith('에') || word.endsWith('의') ||
        word.endsWith('와') || word.endsWith('과') || word.endsWith('로')) {
      word = word.slice(0, -1);
    } else if (word.endsWith('으로') || word.endsWith('에서') || word.endsWith('에게') || word.endsWith('하고')) {
      word = word.slice(0, -2);
    }

    if (word.length >= 2 && !basicStopwords.has(word)) {
      candidates.push(word);
    }
  }

  // Count frequencies
  const freq: Record<string, number> = {};
  for (const cand of candidates) {
    freq[cand] = (freq[cand] || 0) + 1;
  }

  // Sort by frequency, then return top 5
  return Object.keys(freq)
    .sort((a, b) => freq[b] - freq[a])
    .slice(0, 5);
}
