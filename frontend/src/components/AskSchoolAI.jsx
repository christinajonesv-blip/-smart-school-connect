import { useState } from "react";
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Chip,
  Alert,
  Stack,
  CircularProgress,
} from "@mui/material";
import api from "../services/api";

const SUGGESTED_PROMPTS = {
  student: [
    "Summarize my homework for tomorrow.",
    "What tasks are due today?",
    "Show my pending assignments",
    "Summarize my latest teacher updates",
  ],
  parent: [
    "Summarize my child's pending homework",
    "What homework is due today?",
    "Summarize recent teacher messages",
  ],
  teacher: [
    "Summarize the homework I assigned",
    "Which homework is due today or tomorrow?",
    "Summarize my recent parent updates",
  ],
};

function AskSchoolAI({ role = "student" }) {
  const [provider, setProvider] = useState("gemini");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const sendQuestion = async (customText) => {
    const promptText = (typeof customText === "string" ? customText : question).trim();
    setError("");

    if (!promptText) {
      setError("Please enter a question for School AI.");
      return;
    }

    setMessages((prev) => [
      ...prev,
      { id: Date.now(), sender: "user", text: promptText, provider },
    ]);
    if (typeof customText !== "string") {
      setQuestion("");
    }
    setLoading(true);

    try {
      const response = await api.post("/ai/ask", {
        question: promptText,
        provider,
      });

      const data = response.data;
      if (data.notice) {
        setNotice(data.notice);
      } else {
        setNotice("");
      }

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: "ai",
          text: data.answer,
          provider: data.provider || provider,
          mode: data.mode,
          model: data.model,
        },
      ]);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to reach School AI right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuestion();
  };

  const prompts = SUGGESTED_PROMPTS[role] || SUGGESTED_PROMPTS.student;

  return (
    <Paper
      sx={{
        p: { xs: 2, md: 3 },
        borderRadius: 3,
        border: "1px solid #D6BD83",
        backgroundColor: "#FFFFFF",
      }}
    >
      <Box
        display="flex"
        flexDirection={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        gap={2}
        mb={2}
      >
        <Box>
          <Typography variant="h5" fontWeight="bold" color="#40213A">
            Ask School AI
          </Typography>
          <Typography variant="body2" color="#70445D">
            Uses your authorized MongoDB school records only — never invented data.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1}>
          <Chip
            label="Gemini"
            clickable
            onClick={() => setProvider("gemini")}
            sx={{
              fontWeight: 600,
              backgroundColor: provider === "gemini" ? "#40213A" : "#FAF5F0",
              color: provider === "gemini" ? "#FAF5F0" : "#40213A",
              border: "1px solid #D6BD83",
              "&:hover": {
                backgroundColor: provider === "gemini" ? "#40213A" : "#EFE6DC",
              },
            }}
          />
          <Chip
            label="NVIDIA Nemotron"
            clickable
            onClick={() => setProvider("nemotron")}
            sx={{
              fontWeight: 600,
              backgroundColor: provider === "nemotron" ? "#2E6F40" : "#EAF6EE",
              color: provider === "nemotron" ? "#FFFFFF" : "#1F5130",
              border: "1px solid #9CD0AC",
              "&:hover": {
                backgroundColor: provider === "nemotron" ? "#2E6F40" : "#D6EEDD",
              },
            }}
          />
        </Stack>
      </Box>

      {/* Quick prompt chips */}
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
        {prompts.map((item) => (
          <Chip
            key={item}
            label={item}
            size="small"
            variant="outlined"
            clickable
            disabled={loading}
            onClick={() => sendQuestion(item)}
            sx={{
              borderColor: "#D6BD83",
              color: "#40213A",
              backgroundColor: "#FAF5F0",
            }}
          />
        ))}
      </Stack>

      {notice && (
        <Alert severity="info" sx={{ mb: 2 }}>
          {notice}
        </Alert>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Conversation history */}
      <Stack spacing={2} sx={{ mb: 3, minHeight: 160 }}>
        {messages.length === 0 ? (
          <Paper
            variant="outlined"
            sx={{
              p: 3,
              borderRadius: 2,
              backgroundColor: "#FAF5F0",
              borderColor: "#E6DAC7",
              textAlign: "center",
            }}
          >
            <Typography color="text.secondary">
              Ask a question about your homework, due dates, or teacher messages.
            </Typography>
          </Paper>
        ) : (
          messages.map((msg) => (
            <Paper
              key={msg.id}
              variant="outlined"
              sx={{
                p: 2.5,
                borderRadius: 2.5,
                borderColor: msg.sender === "user" ? "#E2D5C1" : "#C5D1EB",
                backgroundColor: msg.sender === "user" ? "#FAF5F0" : "#F3F6FD",
              }}
            >
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                mb={0.75}
              >
                <Typography
                  variant="caption"
                  fontWeight="bold"
                  sx={{
                    letterSpacing: 0.6,
                    color: msg.sender === "user" ? "#70445D" : "#2D4EA3",
                  }}
                >
                  {msg.sender === "user" ? "USER" : "AI ASSISTANT"}
                </Typography>

                {msg.sender === "ai" && (
                  <Chip
                    size="small"
                    label={
                      msg.provider === "nemotron" ? "NVIDIA Nemotron" : "Gemini"
                    }
                    sx={{ fontSize: "0.7rem", height: 22 }}
                  />
                )}
              </Box>

              <Typography sx={{ whiteSpace: "pre-line", color: "#201923" }}>
                {msg.text}
              </Typography>
            </Paper>
          ))
        )}

        {loading && (
          <Box display="flex" alignItems="center" gap={1.5} px={1}>
            <CircularProgress size={18} sx={{ color: "#40213A" }} />
            <Typography variant="body2" color="#70445D">
              Consulting authorized records with{" "}
              {provider === "nemotron" ? "NVIDIA Nemotron" : "Gemini"}...
            </Typography>
          </Box>
        )}
      </Stack>

      {/* Ask input bar */}
      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{
          display: "flex",
          gap: 1.5,
          alignItems: "center",
          flexDirection: { xs: "column", sm: "row" },
        }}
      >
        <TextField
          fullWidth
          size="small"
          placeholder="Ask a question..."
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          disabled={loading}
        />
        <Button
          type="submit"
          variant="contained"
          disabled={loading}
          sx={{
            px: 4,
            py: 1,
            width: { xs: "100%", sm: "auto" },
            backgroundColor: "#40213A",
            "&:hover": { backgroundColor: "#70445D" },
          }}
        >
          Send
        </Button>
      </Box>
    </Paper>
  );
}

export default AskSchoolAI;
