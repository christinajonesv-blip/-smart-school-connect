const { GoogleGenAI } = (() => {
    try {
        return require("@google/genai");
    } catch (error) {
        return {};
    }
})();

const OpenAI = require("openai");


// ─── API Configuration ──────────────────────────────────────

const GEMINI_KEY = process.env.GEMINI_API_KEY;
const NVIDIA_KEY = process.env.NVIDIA_API_KEY;
console.log("AI credentials detected:", {
    Gemini: Boolean(GEMINI_KEY),
    NVIDIA: Boolean(NVIDIA_KEY)
});

const GEMINI_MODEL = "gemini-3.8-flash";
const NVIDIA_MODEL = "nvidia/nemotron-3.5-lightning-30b-a3b";

const ai = GEMINI_KEY && GoogleGenAI
    ? new GoogleGenAI({ apiKey: GEMINI_KEY })
    : null;

const nvidiaAI = NVIDIA_KEY
    ? new OpenAI({
        apiKey: NVIDIA_KEY,
        baseURL: "https://integrate.api.nvidia.com/v1"
    })
    : null;


// ─── Prompt Builder ─────────────────────────────────────────

const buildPrompt = (operation, text) => {

    switch (operation) {

        case "rewrite":
            return `
You are a helpful school communication assistant.

Rewrite the following teacher message to be clearer,
more professional and parent-friendly.

Keep it concise.
Return only the rewritten message.

Original message:
${text}
`;

        case "summarize":
            return `
You are a helpful school assistant.

Summarize the following homework assignment into
2-3 short bullet points that students and parents
can easily understand.

Return only the summary.

Homework:
${text}
`;

        case "announcement":
            return `
You are a helpful school communication assistant.

Improve the following school announcement.
Make it engaging, clear and professional.

Include a suitable greeting and sign-off.

Return only the improved announcement.

Draft:
${text}
`;

        default:
            return text;
    }
};


// ─── Gemini Response Generator ──────────────────────────────

const generateGeminiResponse = async (prompt) => {

    if (!ai) {
        throw new Error("Gemini API is not configured.");
    }

    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {

        try {

            const response = await ai.interactions.create({
                model: GEMINI_MODEL,
                input: prompt
            });

            const result = response.output_text?.trim();

            if (!result) {
                throw new Error("Gemini returned an empty response.");
            }

            return result;

        } catch (error) {

            const errorMessage = error.message || "";

            const isTemporaryError =
                error.status === 503 ||
                error.code === 503 ||
                /503|UNAVAILABLE|high demand/i.test(errorMessage);

            if (!isTemporaryError || attempt === maxAttempts) {
                throw error;
            }

            const delay = 1500 * Math.pow(2, attempt - 1);

            console.log(
                `Gemini temporarily unavailable. Retrying in ${delay}ms...`
            );

            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }
};


// ─── NVIDIA Nemotron Response Generator ─────────────────────

const generateNvidiaResponse = async (prompt) => {

    if (!nvidiaAI) {
        throw new Error("NVIDIA API is not configured.");
    }

    const response = await nvidiaAI.chat.completions.create({

        model: NVIDIA_MODEL,

        messages: [
            {
                role: "system",
                content:
                    "You are a helpful, professional AI assistant for a school management platform. Keep responses clear, concise and suitable for students, parents and teachers."
            },
            {
                role: "user",
                content: prompt
            }
        ],

        temperature: 0.4,
        max_tokens: 1024,
        stream: false

    });

    const result =
        response.choices?.[0]?.message?.content?.trim();

    if (!result) {
        throw new Error("NVIDIA returned an empty response.");
    }

    return result;
};


// ─── Main AI Provider Selector ──────────────────────────────

const generateAIResponse = async (prompt) => {

    // Try Gemini first

    if (ai) {

        try {

            const result = await generateGeminiResponse(prompt);

            console.log("AI Provider used: Gemini");

            return {
                result,
                provider: "Gemini",
                demo: false
            };

        } catch (error) {

            console.error("Gemini API error:", error.message);
        }
    }


    // Try NVIDIA if Gemini fails

    if (nvidiaAI) {

        try {

            const result = await generateNvidiaResponse(prompt);

            console.log("AI Provider used: NVIDIA Nemotron");

            return {
                result,
                provider: "NVIDIA Nemotron",
                demo: false
            };

        } catch (error) {

            console.error("NVIDIA API error:", error.message);
        }
    }


    // Both providers unavailable

    return null;
};


// ─── Demo Response Generator ────────────────────────────────

const generateDemoResponse = (text, operation) => {

    const clean = text.trim();

    switch (operation) {

        case "rewrite":

            return `Rewritten Message (Demo):

${clean}

Please let us know if you have any questions.`;

        case "summarize": {

            const sentences =
                clean.match(/[^.!?]+[.!?]*/g) || [clean];

            const preview = sentences
                .slice(0, 2)
                .join(" ")
                .trim();

            return `Homework Summary (Demo):

• ${preview}
• Please complete before the due date.
• Ask your teacher if you need help.`;
        }

        case "announcement":

            return `Improved Announcement (Demo):

Dear Parents and Guardians,

${clean}

Thank you for your continued support.

Warm regards,
School Administration`;

        default:
            return clean;
    }
};


// ─── Core AI Handler ─────────────────────────────────────────

const handleAIRequest = (operation) => {

    return async (req, res) => {

        try {

            const { text } = req.body;


            if (
                !text ||
                typeof text !== "string" ||
                !text.trim()
            ) {

                return res.status(400).json({
                    success: false,
                    message: "Please provide some text to process."
                });
            }


            if (text.trim().length > 4000) {

                return res.status(400).json({
                    success: false,
                    message: "Text is too long. Maximum 4000 characters."
                });
            }


            const prompt = buildPrompt(
                operation,
                text.trim()
            );


            const aiResponse = await generateAIResponse(prompt);


            if (aiResponse) {

                return res.status(200).json({

                    success: true,

                    operation,

                    originalText: text,

                    result: aiResponse.result,

                    demo: false,

                    provider: aiResponse.provider,

                    message:
                        `${aiResponse.provider} AI response generated successfully.`

                });
            }


            // Demo fallback

            return res.status(200).json({

                success: true,

                operation,

                originalText: text,

                result: generateDemoResponse(
                    text.trim(),
                    operation
                ),

                demo: true,

                provider: "Demo",

                message:
                    "Both AI providers are unavailable. Showing demo response."

            });


        } catch (error) {

            console.error("AI Controller Error:", error);

            return res.status(500).json({

                success: false,

                message: "Unable to process your request. Please try again."

            });
        }
    };
};


// ─── Chat AI Endpoint ────────────────────────────────────────

const chatWithAI = async (req, res) => {

    try {

        const { message, role } = req.body;


        if (
            !message ||
            typeof message !== "string" ||
            !message.trim()
        ) {

            return res.status(400).json({

                success: false,

                message: "Please provide a message."

            });
        }


        if (message.trim().length > 2000) {

            return res.status(400).json({

                success: false,

                message: "Message is too long. Maximum 2000 characters."

            });
        }


        const systemCtx = `
You are a helpful AI assistant for a school management
platform called Smart School Connect.

The user is a ${role || "school staff member"}.

Provide helpful, concise and appropriate responses
related to school activities, homework, communication
and education.

Keep responses professional and suitable for a
school environment.
`;


        const prompt = `
${systemCtx}

User:
${message.trim()}

Assistant:
`;


        const aiResponse = await generateAIResponse(prompt);


        if (aiResponse) {

            return res.status(200).json({

                success: true,

                reply: aiResponse.result,

                demo: false,

                provider: aiResponse.provider

            });
        }


        // Demo chat fallback

        const demoReplies = {

            homework:
                "I can help with homework! Check the due date and break the task into smaller steps.",

            message:
                "For parent communication, keep messages clear, concise and focused on the student's progress.",

            grade:
                "Tracking grades regularly helps identify areas where students may need extra support."

        };


        const key = Object.keys(demoReplies).find(
            k => message.toLowerCase().includes(k)
        );


        const reply = key
            ? demoReplies[key]
            : "Thank you for your question! This is a demo response because both AI providers are currently unavailable.";


        return res.status(200).json({

            success: true,

            reply,

            demo: true,

            provider: "Demo"

        });


    } catch (error) {

        console.error("Chat Error:", error);

        return res.status(500).json({

            success: false,

            message: "Unable to process your message. Please try again."

        });
    }
};


// ─── Exports ─────────────────────────────────────────────────

const rewriteMessage = handleAIRequest("rewrite");

const summarizeHomework = handleAIRequest("summarize");

const improveAnnouncement = handleAIRequest("announcement");


module.exports = {

    rewriteMessage,

    summarizeHomework,

    improveAnnouncement,

    chatWithAI

};