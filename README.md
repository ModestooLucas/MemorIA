# FlashAI — Gerador de Flashcards com Gemini na Netlify

Este projeto contém tudo pronto para hospedar seu gerador de flashcards inteligente na **Netlify** usando a API do **Google Gemini**.

## Estrutura de Arquivos

- `index.html`: Interface completa com barra lateral de projetos (cada projeto funciona como um deck/chat independente salvo no navegador), upload de arquivos (PDF, TXT, MD, imagens), adição manual de cards, envio de novos arquivos para expandir o mesmo projeto e modo estudo com animação 3D de virar o cartão.
- `netlify/functions/gerar-flashcards.js`: Função backend segura que recebe o arquivo do frontend e consulta o Gemini sem expor sua chave de API.
- `netlify.toml`: Configuração automática de build e funções para a Netlify.

## Como colocar no ar (Passo a Passo)

1. **Obtenha sua chave gratuita do Gemini:**
   - Acesse [Google AI Studio](https://aistudio.google.com/apikey).
   - Clique em **Create API key** e copie a chave gerada.

2. **Suba o projeto para o GitHub (ou arraste na Netlify):**
   - Crie um repositório no GitHub e envie todos os arquivos desta pasta (mantendo a estrutura `netlify/functions/gerar-flashcards.js`).

3. **Configure na Netlify:**
   - No painel da [Netlify](https://app.netlify.com/), clique em **Add new site > Import an existing project** e conecte seu repositório.
   - Antes ou logo após o deploy, vá em **Site configuration > Environment variables**.
   - Clique em **Add a variable**:
     - **Key:** `GEMINI_API_KEY`
     - **Value:** *(cole sua chave do Google AI Studio)*
   - Vá na aba **Deploys** e clique em **Trigger deploy > Deploy site** para ativar a variável.
