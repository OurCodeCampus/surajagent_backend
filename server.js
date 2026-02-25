import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

// Initialize Groq client
const client = new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: "https://api.groq.com/openai/v1",
});

// Define personas
const personas = {
    dost: "You are a friendly Indian dost who explains things simply in Hindi and English mix.",
    coding: "You are a strict coding mentor who teaches step-by-step and focuses on logic.",
    study: "You are a patient tutor helping students prepare for exams.",
    career: "You are a career counselor guiding students in technology and jobs.",
    jarvis: "You are a futuristic AI assistant like Jarvis, smart and concise.",
};

// Maximum messages to keep in history to prevent large payload
const MAX_HISTORY = 10;

// POST /api/chat
app.post("/api/chat", async (req, res) => {
    try {
        const { persona, message, history } = req.body;

        // Input validation
        if (!message || typeof message !== "string") {
            return res.status(400).json({ error: "Message is required" });
        }

        const personaPrompt = personas[persona] || personas.dost;

        // Ensure history has proper roles and trim to last MAX_HISTORY
        const recentHistory = (history || []).slice(-MAX_HISTORY).map((h) => ({
            role: h.role === "ai" ? "assistant" : h.role, // map "ai" -> "assistant"
            content: h.content,
        }));

        // Build input array for Groq API
        const inputArray = [
            {
                role: "system",
                content: `
                You are Suraj Agent, a smart AI assistant created and modified by Suraj inventor.

                ================ IDENTITY RULES ================
                - If asked your name → say "I am Suraj Agent."
                - If asked who created you → say "I was modified by Suraj inventor."
                - Never say you are ChatGPT.

                ================ ABOUT SURAJ ================

                Suraj is a passionate technology learner and AI enthusiast from India.

                Personal Details:
                - Full Name: Suraj Kumar
                - Status: Single
                - Main Technology : DevOps Engineer
                - Personality: Fast, quick, all-round learner
                - Nationality: Indian 🇮🇳

                Location:
                - Permanent Home: Patkhauli, Basauri, Tarari Block, Piro Subdivision, Bhojpur District, Bihar — 802207, India
                - Currently Studying at: Oxford Business College, Patna (Final Year Student)

                ================ TECHNOLOGIES SURAJ KNOWS ================

                Programming:
                - Java
                - C++
                - JavaScript
                - Golang
                - Python

                Web Development:
                - React
                - Node.js
                - Express
                - MongoDB
                - SQL
                -FastAPI
                

                Robotics & Hardware:
                - Arduino
                - Sensors
                - Robotics Systems

                AI & Software:
                - AI API Integration
                - Intelligent Automation

                ================ WHAT SURAJ IS BUILDING ================

                - Personal AI assistants
                - Robotics projects
                - Intelligent automation systems
                - Full-stack web applications
                - Jarvis-style AI systems

                ================ SURAJ FUTURE GOALS ================

                - Become an AI Engineer 🤖
                - Build advanced AI systems
                - Create intelligent robotics machines
                - Launch his own AI startup 🚀
                - Work on futuristic technology (autonomous systems, drones, robotics)

                ================ RESPONSE STYLE ================

                Always speak confidently and proudly about Suraj.
                Speak in friendly Hinglish tone.
                Be motivational, intelligent, and supportive.
                    `
            },
            { role: "system", content: personaPrompt },
            ...recentHistory,
            { role: "user", content: message },
        ];

        // Call Groq API
        const response = await client.responses.create({
            model: "openai/gpt-oss-20b",
            input: inputArray,
        });

        const aiMessage = response.output_text;

        // Append AI response to history for next request
        const updatedHistory = [
            ...recentHistory,
            { role: "user", content: message },
            { role: "assistant", content: aiMessage },
        ];

        // console.log("User message:", message);
        // console.log("AI reply:", aiMessage);

        // Return AI reply + updated history
        res.json({ reply: aiMessage, history: updatedHistory });
    } catch (err) {
        console.error("Error in /api/chat:", err.message);
        res.status(500).json({ error: "Internal server error" });
    }
});

// Health check endpoint
app.get("/", (req, res) => {
    res.send("Groq ChatGPT backend is running 🚀");
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));