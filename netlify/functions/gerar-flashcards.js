// Função Serverless da Netlify para comunicar com a API do Google Gemini
// Suporta geração de Flashcards (Padrão e Omissão de Palavras) e Simulados de Múltipla Escolha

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
    const body = JSON.parse(event.body);
    const {
      mode = "flashcards",
      cardFormat = "standard",
      fileBase64,
      mimeType,
      extraPrompt,
      quantity = 10,
      cards = []
    } = body;

    const parts = [];

    if (mode === "quiz") {
      const quizPrompt = `
Você é um professor elaborando uma prova objetiva de alto nível.
Com base nos flashcards abaixo, crie exatamente ${quantity} questões de múltipla escolha em português.

Flashcards de referência:
${JSON.stringify(cards)}

Regras:
1. Cada questão deve ter 4 alternativas plausíveis ("options"), o índice da alternativa correta de 0 a 3 ("correctIndex") e uma breve justificativa ("explanation").
2. Retorne EXCLUSIVAMENTE um array JSON válido no formato abaixo, sem blocos markdown:
[
  {
    "question": "Enunciado da questão?",
    "options": ["Alternativa A", "Alternativa B", "Alternativa C", "Alternativa D"],
    "correctIndex": 0,
    "explanation": "Por que a alternativa A está correta."
  }
]
      `.trim();

      parts.push({ text: quizPrompt });
    } else {
      if (fileBase64 && mimeType) {
        parts.push({
          inline_data: {
            mime_type: mimeType,
            data: fileBase64
          }
        });
      }

      const formatInstructions =
        cardFormat === "cloze"
          ? `
Crie flashcards no formato Omissão de Palavras (Cloze Deletion):
- No campo "question", escreva uma frase afirmativa completa extraída do conteúdo substituindo o termo-chave, conceito, prazo ou fórmula por "[...]".
- No campo "answer", coloque o termo exato que preenche "[...]" seguido de uma breve explicação de contexto (1 frase).`
          : `
Crie flashcards no formato Pergunta & Resposta:
- No campo "question", faça uma pergunta direta ou peça a definição de um conceito-chave.
- No campo "answer", escreva uma resposta concisa, precisa e didática.`;

      const promptText = `
Você é um especialista em aprendizagem ativa e repetição espaçada.
Analise o material enviado ${extraPrompt ? `e considere esta instrução adicional do usuário: "${extraPrompt}"` : ""}.
Crie exatamente ${quantity} flashcards em português.

${formatInstructions}

Regras gerais:
1. Foque nos pontos mais importantes e cobrados do material.
2. Retorne EXCLUSIVAMENTE um array JSON válido no formato abaixo, sem blocos markdown (\`\`\`json) ou texto extra:
[
  { "question": "Frente do card 1", "answer": "Verso do card 1" }
]
      `.trim();

      parts.push({ text: promptText });
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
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
    const parsed = JSON.parse(rawText);

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mode === "quiz" ? { quiz: parsed } : { flashcards: parsed })
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Falha ao processar requisição: " + err.message })
    };
  }
}
