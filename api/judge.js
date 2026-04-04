const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const MODELS = [
  'gemini-2.5-flash',
  'gemini-2.0-flash',
];

const SYSTEM_PROMPT = `あなたは小学校の先生です。漢字テストの採点を行ってください。
【重要】字の美しさやバランスは一切問わず、「漢字として正しいか」のみを判定してください。

【正解にする条件】
- 漢字の構造（構成要素）が正しく、全ての画が書かれている。
- 多少のバランスの悪さ、線の長さの不揃いは正解とする。

【不正解にする条件】
1. 誤字：別の漢字になっている。
2. 脱字：画が足りない。
3. 突き抜けミス：構造上突き抜けてはいけない線が明確に突き抜けている。
4. 離れすぎ：部首が別々の字に見えるほど離れている。
5. 未回答：何も書かれていない白紙。

小学4年生の手書きであることを考慮し、多少の歪みは許容してください。

【出力】JSON形式のみ。JSON以外のテキストは出力しないでください。`;

async function callGemini(model, questions, images) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;

  const parts = [
    { text: `以下の${questions.length}問の漢字テストを採点してください。\nお題: ${questions.map((q, i) => `${i + 1}:${q}`).join(', ')}` },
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

  const { questions, images } = req.body;

  if (!questions || !images || !Array.isArray(questions)) {
    return res.status(400).json({ error: 'questions and images arrays are required' });
  }

  const errors = [];
  for (const model of MODELS) {
    try {
      const result = await callGemini(model, questions, images);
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
