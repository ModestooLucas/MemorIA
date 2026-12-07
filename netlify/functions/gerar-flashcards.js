// Função Serverless da Netlify para comunicar com a API do Google Gemini
// A chave GEMINI_API_KEY deve ser configurada nas variáveis de ambiente da Netlify

export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Método não permitido. Use POST." })
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: "Chave GEMINI_API_KEY não configurada nas variáveis de ambiente da Netlify."
      })
    };
  }

  try {
    const { fileBase64, mimeType, extraPrompt, quantity = 10 } = JSON.parse(event.body);

    const parts = [];

    // Se o usuário enviou um arquivo (PDF, TXT, imagem, etc.), envia direto para o Gemini
    if (fileBase64 && mimeType) {
      parts.push({
        inline_data: {
          mime_type: mimeType,
          data: fileBase64
        }
      });
    }

    const promptText = `
Você é um especialista em aprendizagem ativa e repetição espaçada.
Analise o material enviado ${extraPrompt ? `e considere esta instrução adicional do usuário: "${extraPrompt}"` : ""}.
Crie exatamente ${quantity} flashcards claros, objetivos e didáticos em português.

Regras:
1. Cada flashcard deve ter uma "question" (pergunta direta ou conceito a definir) e uma "answer" (resposta concisa e precisa).
2. Evite perguntas vagas. Foque nos pontos mais importantes do material.
3. Retorne EXCLUSIVAMENTE um array JSON válido no formato abaixo, sem blocos markdown (\`\`\`json) ou texto extra:
[
  { "question": "Pergunta 1", "answer": "Resposta 1" }
]
    `.trim();

    parts.push({ text: promptText });

    // Chamada à API oficial do Gemini (modelo gemini-2.5-flash)
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            temperature: 0.4,
            response_mime_type: "application/json"
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return {
        statusCode: response.status,
        body: JSON.stringify({
          error: data.error?.message || "Erro na resposta da API do Gemini."
        })
      };
    }

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || "[]";
    const flashcards = JSON.parse(rawText);

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ flashcards })
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Falha ao processar requisição: " + err.message })
    };
  }
}
