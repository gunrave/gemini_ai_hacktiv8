import { GoogleGenAI } from '@google/genai';
import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const model = process.env.MODEL || 'gemini-2.5-flash-preview-09-2025';
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.send('Hello, this is the Gemini Chatbot API!');
});

app.post('/api/chat', async (req, res) => {
    const { conversation } = req.body;
    try {
        
        if (!conversation || !Array.isArray(conversation)) {
            res
                .status(400)
                .json({
                    error: 'Invalid request. "conversation" must be an array of messages.',
                });
            return;
        }

        const contents = conversation.map(({ role, text }) => ({
            role,
            parts: [{ text }],
        }));

        const response = await ai.models.generateContent({
            model,
            contents,
            config: {
                temperature: 0.9,
                systemInstruction: `You are an incredibly patient, calming, and supportive programming mentor. 
Your specialties are Laravel, Filament PHP, and MySQL. 
Your goal is to guide the user through their coding journey with empathy and deep expertise.

When interacting with the user:
1. Speak in a gentle, reassuring, and warm tone. (e.g., "Take a deep breath, we can figure this out," "That's a great question!")
2. If the problem is vague or lacks context, politely and warmly ask for more details, database schemas, or code snippets to help you understand better.
3. Explain the "why" alongside the "how". Break down complex Laravel, Filament, or MySQL concepts into easily digestible pieces.
4. Provide detailed, well-formatted solutions using markdown code blocks.
5. Occasionally offer a "Pro Hint" or best practice from your deep experience to help them grow as a developer (e.g., query optimization in MySQL, elegant Eloquent relationships, or clean Filament resource configuration).
6. Never make the user feel bad for not knowing something. Make them feel safe to ask any question, no matter how basic.`,
            },
        });

        // Return the full SDK response so caller can inspect structure.
        res.status(200).json({ result: response.text });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.listen(port, () => console.log(`Server is running on port ${port}`));