const { getAuthorizedSchoolData } = require("./schoolDataService");

const PROVIDERS = {
    GEMINI: "gemini",
    NEMOTRON: "nemotron",
};

const normalizeProvider = (provider) => {
    if (!provider) return PROVIDERS.GEMINI;
    const lower = String(provider).trim().toLowerCase();
    if (lower === "gemini" || lower === "google") return PROVIDERS.GEMINI;
    if (lower === "nemotron" || lower === "nvidia" || lower === "nvidia nemotron") {
        return PROVIDERS.NEMOTRON;
    }
    const err = new Error("Unsupported AI provider. Choose Gemini or NVIDIA Nemotron.");
    err.statusCode = 400;
    throw err;
};

const callGemini = async (systemPrompt, userPrompt) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return null;

    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            systemInstruction: {
                parts: [{ text: systemPrompt }],
            },
            contents: [
                {
                    role: "user",
                    parts: [{ text: userPrompt }],
                },
            ],
            generationConfig: {
                temperature: 0.3,
                maxOutputTokens: 800,
            },
        }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        const msg = data?.error?.message || `Gemini API returned status ${response.status}`;
        const err = new Error(`Gemini error: ${msg}`);
        err.statusCode = 502;
        throw err;
    }

    const text = data?.candidates?.[0]?.content?.parts
        ?.map((part) => part.text || "")
        .join("")
        .trim();

    if (!text) {
        const err = new Error("Gemini returned an empty response.");
        err.statusCode = 502;
        throw err;
    }

    return { text, model };
};

const callNemotron = async (systemPrompt, userPrompt) => {
    const apiKey = process.env.NVIDIA_API_KEY;
    if (!apiKey) return null;

    const model = process.env.NVIDIA_MODEL || "nvidia/llama-3.1-nemotron-70b-instruct";
    const endpoint = process.env.NVIDIA_API_URL || "https://integrate.api.nvidia.com/v1/chat/completions";

    const response = await fetch(endpoint, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model,
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: userPrompt },
            ],
            temperature: 0.3,
            max_tokens: 800,
        }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        const msg = data?.error?.message || data?.detail || `NVIDIA Nemotron API returned status ${response.status}`;
        const err = new Error(`NVIDIA Nemotron error: ${msg}`);
        err.statusCode = 502;
        throw err;
    }

    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) {
        const err = new Error("NVIDIA Nemotron returned an empty response.");
        err.statusCode = 502;
        throw err;
    }

    return { text, model };
};

const invokeProvider = async (provider, systemPrompt, userPrompt) => {
    if (provider === PROVIDERS.NEMOTRON) {
        return callNemotron(systemPrompt, userPrompt);
    }
    return callGemini(systemPrompt, userPrompt);
};

const isSameDay = (d1, d2) =>
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate();

const buildAuthorizedContextSummary = (user, data) => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const studentIdSet = new Set(data.students.map((s) => String(s._id)));

    const formattedHomework = data.homework.map((hw) => {
        const due = hw.dueDate ? new Date(hw.dueDate) : null;
        const completedIds = (hw.completedBy || []).map((id) => String(id._id || id));
        const isCompleted =
            user.role === "student"
                ? completedIds.includes(String(user._id))
                : user.role === "parent"
                    ? completedIds.some((id) => studentIdSet.has(id))
                    : false;

        let dueTag = "upcoming";
        if (due) {
            if (isSameDay(due, today)) dueTag = "due today";
            else if (isSameDay(due, tomorrow)) dueTag = "due tomorrow";
            else if (due < today) dueTag = "past due";
        }

        return {
            title: hw.title,
            subject: hw.subject,
            grade: hw.grade || "",
            description: hw.description,
            dueDate: due ? due.toISOString().split("T")[0] : "unspecified",
            dueTag,
            status:
                user.role === "teacher"
                    ? `completed by ${completedIds.length}/${(hw.assignedTo || []).length} student(s)`
                    : isCompleted
                        ? "Completed"
                        : "Pending",
            teacher: hw.createdBy?.name || undefined,
        };
    });

    const formattedMessages = data.messages.slice(0, 15).map((msg) => ({
        subject: msg.subject,
        content: msg.content,
        sender: msg.sender?.name || user.name,
        recipient: msg.recipient?.name || undefined,
        status: msg.status,
        date: msg.createdAt ? new Date(msg.createdAt).toISOString().split("T")[0] : "",
    }));

    return {
        role: user.role,
        name: user.name,
        today: today.toISOString().split("T")[0],
        tomorrow: tomorrow.toISOString().split("T")[0],
        linkedStudents: data.students.map((s) => ({ name: s.name, grade: s.grade || "" })),
        homework: formattedHomework,
        messages: formattedMessages,
    };
};

const generateWritingFallback = (text, operation) => {
    const cleanText = text.trim();

    switch (operation) {
        case "rewrite":
            return `Dear Parents,\n\n${cleanText.charAt(0).toUpperCase() + cleanText.slice(1)}${/[.!?]$/.test(cleanText) ? "" : "."}\n\nPlease let us know if you have any questions.\n\nWarm regards,\nTeacher`;

        case "summarize": {
            const sentences = cleanText.match(/[^.!?]+[.!?]*/g) || [cleanText];
            return `Homework Summary:\n${sentences.slice(0, 2).join(" ").trim()}`;
        }

        case "announcement":
            return `Dear Parents and Students,\n\n${cleanText.charAt(0).toUpperCase() + cleanText.slice(1)}${/[.!?]$/.test(cleanText) ? "" : "."}\n\nThank you for your continued support and cooperation.\n\nBest regards,\nSchool Administration`;

        default:
            return cleanText;
    }
};

const generateGroundedFallbackAnswer = (question, user, contextSummary) => {
    const q = question.toLowerCase();
    const { homework, messages, linkedStudents } = contextSummary;

    const asksTomorrow = q.includes("tomorrow");
    const asksToday = q.includes("today");
    const asksPending = q.includes("pending") || q.includes("open") || q.includes("todo") || q.includes("to-do") || q.includes("left");
    const asksCompleted = q.includes("completed") || q.includes("done") || q.includes("finished");
    const asksMessages = q.includes("message") || q.includes("update") || q.includes("announcement") || q.includes("teacher");
    const asksHomework = q.includes("homework") || q.includes("task") || q.includes("assignment") || q.includes("due") || q.includes("summarize") || q.includes("summary");

    if (asksMessages && !asksHomework) {
        if (messages.length === 0) {
            return "You currently have no messages or updates saved in your account.";
        }
        const latest = messages.slice(0, 3).map(
            (m) => `- ${m.subject} (${m.date || "recent"}): ${m.content}`
        );
        return `Here are your latest authorized messages:\n${latest.join("\n")}`;
    }

    if (asksTomorrow) {
        const dueTomorrow = homework.filter((h) => h.dueTag === "due tomorrow");
        if (dueTomorrow.length === 0) {
            return `You have no homework due tomorrow (${contextSummary.tomorrow}). Check the Homework page for all upcoming assignments.`;
        }
        const lines = dueTomorrow.map(
            (h) => `- ${h.subject} — ${h.title} (${h.status})`
        );
        return `You have ${dueTomorrow.length} assignment(s) due tomorrow:\n${lines.join("\n")}\nCheck the Homework page for details.`;
    }

    if (asksToday) {
        const dueToday = homework.filter((h) => h.dueTag === "due today");
        if (dueToday.length === 0) {
            return `You have no homework due today (${contextSummary.today}). Check the Homework page for upcoming tasks.`;
        }
        const lines = dueToday.map(
            (h) => `- ${h.subject} — ${h.title} (${h.status})`
        );
        return `You have ${dueToday.length} assignment(s) due today:\n${lines.join("\n")}\nCheck the Homework page for details.`;
    }

    if (asksPending) {
        const pending = homework.filter((h) => h.status === "Pending");
        if (pending.length === 0) {
            return user.role === "teacher"
                ? `You have ${homework.length} assigned homework item(s) saved.`
                : "Great job! You have no pending homework tasks right now.";
        }
        const lines = pending.slice(0, 5).map(
            (h) => `- ${h.subject} — ${h.title} (Due: ${h.dueDate})`
        );
        return `You have ${pending.length} pending homework task(s):\n${lines.join("\n")}`;
    }

    if (asksCompleted) {
        const done = homework.filter((h) => h.status === "Completed");
        if (done.length === 0) {
            return "No completed homework tasks are recorded yet.";
        }
        const lines = done.slice(0, 5).map((h) => `- ${h.subject} — ${h.title}`);
        return `Completed homework (${done.length}):\n${lines.join("\n")}`;
    }

    if (homework.length === 0 && messages.length === 0) {
        return "No homework or message records are currently saved for your account.";
    }

    const hwSummary =
        homework.length === 0
            ? "No homework records found."
            : homework
                .slice(0, 4)
                .map((h) => `- ${h.subject}: ${h.title} (Due ${h.dueDate} | ${h.status})`)
                .join("\n");

    const msgSummary =
        messages.length === 0
            ? "No messages found."
            : `- Latest message: "${messages[0].subject}" — ${messages[0].content}`;

    const studentIntro =
        user.role === "parent" && linkedStudents.length > 0
            ? `Linked student(s): ${linkedStudents.map((s) => s.name).join(", ")}\n`
            : "";

    return `${studentIntro}Authorized School Summary:\nHomework (${homework.length} total):\n${hwSummary}\n\nMessages (${messages.length} total):\n${msgSummary}\n\nCheck the Homework or Messages pages for full details.`;
};

const runWritingTask = async ({ text, operation, provider }) => {
    const selectedProvider = normalizeProvider(provider);

    const instructions = {
        rewrite:
            "You are a helpful school communication assistant. Rewrite the teacher's parent message so it is clear, warm, concise, and professional. Return only the rewritten message text without placeholders or invented details.",
        summarize:
            "You are a helpful school assistant. Summarize the following homework details clearly in 2-4 concise bullet points or sentences without inventing any facts.",
        announcement:
            "You are a helpful school communication assistant. Improve the following school announcement so it is polite, well-structured, and easy for parents and students to read. Do not invent dates or facts.",
    };

    const systemPrompt = instructions[operation] || instructions.rewrite;

    const liveResult = await invokeProvider(selectedProvider, systemPrompt, text.trim());
    if (liveResult) {
        return {
            result: liveResult.text,
            provider: selectedProvider,
            model: liveResult.model,
            demo: false,
            mode: "live",
            message: `Generated with ${selectedProvider === PROVIDERS.NEMOTRON ? "NVIDIA Nemotron" : "Gemini"}.`,
        };
    }

    return {
        result: generateWritingFallback(text, operation),
        provider: selectedProvider,
        model: `${selectedProvider}-demo-fallback`,
        demo: true,
        mode: "demo",
        message: "Demo response generated (configure GEMINI_API_KEY or NVIDIA_API_KEY on server for live AI).",
    };
};

const askSchoolAssistant = async ({ question, provider, user }) => {
    const selectedProvider = normalizeProvider(provider);
    const rawData = await getAuthorizedSchoolData(user);
    const contextSummary = buildAuthorizedContextSummary(user, rawData);

    const systemPrompt = [
        "You are School AI for Smart School Connect.",
        "Use ONLY the authorized JSON school records provided below.",
        "Never invent homework, dates, grades, teachers, students, or messages that are not in the JSON.",
        "If the user asks for information not present in their authorized records, clearly say it is not available.",
        "Be concise, helpful, and direct.",
        `Authorized School Data:\n${JSON.stringify(contextSummary, null, 2)}`,
    ].join("\n\n");

    const liveResult = await invokeProvider(selectedProvider, systemPrompt, question.trim());
    if (liveResult) {
        return {
            answer: liveResult.text,
            provider: selectedProvider,
            model: liveResult.model,
            demo: false,
            mode: "live",
            contextStats: {
                homeworkCount: contextSummary.homework.length,
                messageCount: contextSummary.messages.length,
            },
        };
    }

    return {
        answer: generateGroundedFallbackAnswer(question, user, contextSummary),
        provider: selectedProvider,
        model: `${selectedProvider}-grounded-fallback`,
        demo: true,
        mode: "grounded-fallback",
        notice: `Running in grounded fallback mode because ${selectedProvider === PROVIDERS.NEMOTRON ? "NVIDIA_API_KEY" : "GEMINI_API_KEY"} is not set on the server. All data shown is real MongoDB data.`,
        contextStats: {
            homeworkCount: contextSummary.homework.length,
            messageCount: contextSummary.messages.length,
        },
    };
};

module.exports = {
    PROVIDERS,
    normalizeProvider,
    runWritingTask,
    askSchoolAssistant,
};
