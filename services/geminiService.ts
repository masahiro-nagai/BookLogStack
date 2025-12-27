import { GoogleGenAI } from "@google/genai";

const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.warn("API Key is missing. AI features will be disabled.");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const generateBookSummary = async (title: string, author: string): Promise<string> => {
  const ai = getAiClient();
  if (!ai) return "APIキーが設定されていません。";

  try {
    const prompt = `本「${title}」（著者：${author}）について、150文字以内で魅力的な紹介文や概要を書いてください。読書意欲をかき立てるようなトーンでお願いします。`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    return response.text || "概要を生成できませんでした。";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "概要の生成中にエラーが発生しました。";
  }
};

export const generateInsightReflection = async (
  insightContent: string,
  bookTitle: string,
  author: string
): Promise<string> => {
  const ai = getAiClient();
  if (!ai) return "APIキーが設定されていません。";

  try {
    const prompt = `
    私は「${bookTitle}」（著：${author}）を読んでいて、以下の気づき（メモ）を得ました。
    
    私のメモ:
    "${insightContent}"

    このメモに対して、AIの視点からさらに深掘りするような質問、補足情報、あるいは異なる視点からの指摘を1つか2つ、簡潔（200文字以内）に提示してください。
    口調は知的で親しみやすい「読書仲間」のような感じでお願いします。
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    return response.text || "考察を生成できませんでした。";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "考察の生成中にエラーが発生しました。";
  }
};

export const suggestTags = async (content: string): Promise<string[]> => {
  const ai = getAiClient();
  if (!ai) return [];

  try {
    const prompt = `以下のテキストにふさわしいタグを3つまで、JSON配列形式（例: ["哲学", "人生観"]）で出力してください。余計なマークダウンや説明は不要です。テキスト: "${content}"`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const jsonStr = response.text?.trim();
    if (!jsonStr) return [];
    
    // Simple parse, handling potential markdown code blocks if the model ignores the instruction slightly
    const cleanJson = jsonStr.replace(/```json|```/g, '');
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error("Gemini Tag Error", error);
    return [];
  }
};

export const identifyBookFromUrl = async (url: string): Promise<{ title: string; author: string; categories: string[]; coverUrl?: string; isbn?: string } | null> => {
  const ai = getAiClient();
  if (!ai) return null;

  try {
    const prompt = `
    以下のAmazon商品URLから、以下の情報を特定してください。
    検索ツールを使用して正確な情報を取得してください。
    
    1. 本のタイトル
    2. 著者名
    3. カテゴリ（複数可。「ビジネス, マーケティング」のようにリストアップしてください）
    4. ISBN-13またはISBN-10（表紙画像の取得に使用するため、正確な数字が必要です）
    5. 本の表紙画像のURL（Amazonの画像URLは使用不可の可能性が高いため、Google BooksやOpen Libraryなどの永続的なURLがあればそちらを優先してください。なければ空で構いません）

    URL: ${url}
    
    結果は以下のJSON形式で返してください:
    {
      "title": "タイトル",
      "author": "著者名",
      "categories": ["カテゴリ1", "カテゴリ2"],
      "isbn": "9784...",
      "coverUrl": "画像のURL"
    }
    `;
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: 'application/json'
      }
    });

    const jsonStr = response.text?.trim();
    if (!jsonStr) return null;
    
    const cleanJson = jsonStr.replace(/```json|```/g, '');
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error("Gemini URL Analysis Error", error);
    return null;
  }
};
