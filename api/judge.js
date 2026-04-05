const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const MODELS = [
  'gemini-2.5-flash',
  'gemini-2.0-flash',
];

const SYSTEM_PROMPT = `あなたは厳格な小学校の漢字テスト採点者です。
字の美しさやバランスは問いませんが、「漢字として正しいかどうか」は厳密に判定してください。

【厳密に不正解にすべきケース】
1. 画数の過不足：正しい画数より線が多い、または少ない場合は必ず不正解。
   例：「未」(5画)に6画目がある→不正解、「末」と「未」の横棒の長さが逆→不正解
2. 誤字：お題と異なる漢字になっている場合。似ている別の字も不正解。
   例：「失」と書くべきところに「矢」→不正解
3. 部首や構成要素の欠落・追加：へんやつくりの一部が抜けている、余分な要素がある。
4. 突き抜けミス：突き抜けるべきでない線が突き抜けている、突き抜けるべき線が止まっている。
5. 未回答：白紙や判読不能な落書き。

【正解にしてよいケース】
- 画数・構造が正しく、全ての構成要素が揃っている。
- バランスが悪い、線が曲がっている、サイズが不揃い→正解。
- 線同士が少し離れている程度→正解（ただし部首が分離するほどは不正解）。

【重要】迷ったら不正解にしてください。テストなので甘い採点は児童のためになりません。
画数が正しいかどうかを特に注意深く確認してください。

【出力】JSON形式のみ。不正解の場合、adviceに「正しくは○画です」「△の部分が足りません」など具体的な指摘をしてください。`;

async function callGemini(model, questions, images, strokeCounts) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;

  // strokeCounts が渡されていれば画数情報も付与
  const questionInfo = questions.map((q, i) => {
    const sc = strokeCounts?.[i];
    return sc ? `${i + 1}:「${q}」(${sc}画)` : `${i + 1}:「${q}」`;
  }).join(', ');

  const parts = [
    { text: `以下の${questions.length}問の漢字テストを採点してください。各画像が各問題の回答です。\nお題: ${questionInfo}` },
  ];

  for (let i = 0; i < images.length; i++) {
    if (images[i]) {
      parts.push({
        inline_data: {
          mime_type: 'image/png',
          data: images[i],
        }
      });
    } else {
      parts.push({ text: `問題${i + 1}: 未回答（白紙）` });
    }
  }

  const body = {
    contents: [{ role: 'user', parts }],
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    generationConfig: {
      temperature: 0.1,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          results: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                isCorrect: { type: 'BOOLEAN' },
                advice: { type: 'STRING' }
              }
            }
          },
          generalAdvice: { type: 'STRING' }
        }
      }
    }
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (res.status === 429) {
    throw new Error('RATE_LIMITED');
  }

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${err}`);
  }

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Invalid response format: ' + text);
  }
  return JSON.parse(jsonMatch[0]);
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!GEMINI_API_KEY) {
    return res.status(500).json({ error: 'GEMINI_API_KEY not configured' });
  }

  const { questions, images, strokeCounts } = req.body;

  if (!questions || !images || !Array.isArray(questions)) {
    return res.status(400).json({ error: 'questions and images arrays are required' });
  }

  const errors = [];
  for (const model of MODELS) {
    try {
      const result = await callGemini(model, questions, images, strokeCounts);
      return res.status(200).json({
        results: result.results || [],
        generalAdvice: result.generalAdvice || '',
        model,
      });
    } catch (e) {
      const errMsg = `${model}: ${e.message}`;
      errors.push(errMsg);
      console.error(errMsg);
      if (e.message === 'RATE_LIMITED') {
        continue;
      }
      continue;
    }
  }

  console.error('All models failed:', errors);
  return res.status(200).json({
    results: questions.map(() => ({ isCorrect: null, advice: 'しばらく待ってからもう一度ためしてね' })),
    generalAdvice: `判定に失敗しました（${errors[0] || '不明なエラー'}）。少し待ってからもう一度ためしてください。`,
    model: 'none',
  });
}
