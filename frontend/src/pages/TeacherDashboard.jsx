import { useEffect, useState, useCallback } from "react";
import {
  Box, Grid, Paper, Typography, TextField, Button,
  Alert, Card, CardContent, Divider, Chip, MenuItem,
  CircularProgress, Tooltip, IconButton,
} from "@mui/material";
import Navbar  from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import api     from "../services/api";

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString() : "Not specified");
const isOverdue = (d) => d && new Date(d) < new Date();

function TeacherDashboard() {
  const [homework,    setHomework]    = useState([]);
  const [students,    setStudents]    = useState([]);
  const [parents,     setParents]     = useState([]);
  const [notice,      setNotice]      = useState({ type: "", msg: "" });
  const [loading,     setLoading]     = useState({ homework: false, form: false, msg: false, ai: false, link: false });

  const [homeworkData, setHomeworkData] = useState({ title: "", description: "", subject: "", dueDate: "", assignedTo: [] });
  const [messageData,  setMessageData]  = useState({ recipient: "", subject: "", content: "" });
  const [linkData,     setLinkData]     = useState({ studentId: "", parentId: "" });

  const [aiText,   setAiText]   = useState("");
  const [aiResult, setAiResult] = useState({ text: "", demo: false, msg: "" });

  const alert = (type, msg) => { setNotice({ type, msg }); setTimeout(() => setNotice({ type: "", msg: "" }), 5000); };

  const fetchHomework = useCallback(async () => {
    setLoading(p => ({ ...p, homework: true }));
    try {
      const res = await api.get("/homework/teacher");
      setHomework(Array.isArray(res.data) ? res.data : []);
    } catch {
      alert("error", "Unable to load homework.");
    } finally {
      setLoading(p => ({ ...p, homework: false }));
    }
  }, []);

  const fetchDropdowns = useCallback(async () => {
    try {
      const [sRes, pRes] = await Promise.all([api.get("/homework/students"), api.get("/messages/parents")]);
      setStudents(Array.isArray(sRes.data) ? sRes.data : []);
      setParents(Array.isArray(pRes.data)  ? pRes.data  : []);
    } catch { /* silent */ }
  }, []);

  useEffect(() => { fetchHomework(); fetchDropdowns(); }, [fetchHomework, fetchDropdowns]);

  const handleHWChange  = (e) => setHomeworkData(p => ({ ...p, [e.target.name]: e.target.value }));
  const handleMsgChange = (e) => setMessageData(p => ({ ...p, [e.target.name]: e.target.value }));

  const createHomework = async (e) => {
    e.preventDefault();
    if (!homeworkData.assignedTo.length) { alert("warning", "Please select at least one student."); return; }
    setLoading(p => ({ ...p, form: true }));
    try {
      await api.post("/homework", { ...homeworkData });
      alert("success", "Homework assigned!");
      setHomeworkData({ title: "", description: "", subject: "", dueDate: "", assignedTo: [] });
      fetchHomework();
    } catch (err) {
      alert("error", err.response?.data?.message || "Unable to create homework.");
    } finally {
      setLoading(p => ({ ...p, form: false }));
    }
  };

  const deleteHomework = async (id) => {
    if (!window.confirm("Delete this homework?")) return;
    try {
      await api.delete(`/homework/${id}`);
      alert("success", "Homework deleted.");
      setHomework(hw => hw.filter(h => h._id !== id));
    } catch (err) {
      alert("error", err.response?.data?.message || "Delete failed.");
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    setLoading(p => ({ ...p, msg: true }));
    try {
      await api.post("/messages", messageData);
      alert("success", "Message sent to parent!");
      setMessageData({ recipient: "", subject: "", content: "" });
    } catch (err) {
      alert("error", err.response?.data?.message || "Unable to send message.");
    } finally {
      setLoading(p => ({ ...p, msg: false }));
    }
  };

  const linkParent = async (e) => {
    e.preventDefault();
    setLoading(p => ({ ...p, link: true }));
    try {
      const res = await api.post("/link", linkData);
      alert("success", res.data.message || "Linked successfully!");
      setLinkData({ studentId: "", parentId: "" });
    } catch (err) {
      alert("error", err.response?.data?.message || "Link failed.");
    } finally {
      setLoading(p => ({ ...p, link: false }));
    }
  };

  const handleAI = async (operation) => {
    if (!aiText.trim()) { alert("warning", "Please enter some text first."); return; }
    setLoading(p => ({ ...p, ai: true }));
    setAiResult({ text: "", demo: false, msg: "" });
    try {
    const res = await api.post(`/ai/${operation}`, { text: aiText });

console.log("AI API RESPONSE:", res.data);

setAiResult({
  text: res.data.result || "",
  demo: res.data.demo,
  msg: res.data.message || ""
});
    } catch (err) {
      alert("error", err.response?.data?.message || "AI request failed.");
    } finally {
      setLoading(p => ({ ...p, ai: false }));
    }
  };

  return (
    <Box sx={{ minHeight: "100vh", backgroundColor: "#FAF5F0" }}>
      <Navbar />
     <Box
  sx={{
    display: "flex",
    width: "100%",
    minWidth: 0,
    alignItems: "stretch",
  }}
>
  <Sidebar role="teacher" />

  <Box
    sx={{
      flexGrow: 1,
      minWidth: 0,
      width: 0,
      p: { xs: 1.5, sm: 2, md: 4 },
      overflowX: "hidden",
    }}
  >
          <Typography variant="h4" fontWeight="bold" color="#40213A">Teacher Dashboard</Typography>
          <Typography color="#70445D" sx={{ mb: 3 }}>Manage homework, communicate with parents, and use AI tools.</Typography>

          {notice.msg && (
            <Alert severity={notice.type || "info"} sx={{ mb: 2 }} onClose={() => setNotice({ type: "", msg: "" })}>
              {notice.msg}
            </Alert>
          )}

          <Grid container spacing={3}>

            {/* Assign Homework */}
            <Grid size={{ xs: 12, md: 6 }}>
              <Paper sx={{ p: 3, borderRadius: 3 }}>
                <Typography variant="h6" fontWeight="bold" color="#40213A">📝 Assign Homework</Typography>
                <Divider sx={{ my: 2 }} />
                <Box component="form" onSubmit={createHomework}>
                  <TextField fullWidth label="Title"       name="title"       value={homeworkData.title}       onChange={handleHWChange} required margin="normal" />
                  <TextField fullWidth label="Description" name="description" value={homeworkData.description} onChange={handleHWChange} required multiline rows={3} margin="normal" />
                  <TextField fullWidth label="Subject"     name="subject"     value={homeworkData.subject}     onChange={handleHWChange} required margin="normal" />
                  <TextField fullWidth label="Due Date"    name="dueDate"     type="date" value={homeworkData.dueDate} onChange={handleHWChange} required margin="normal" slotProps={{ inputLabel: { shrink: true } }} />

                  {students.length > 0 ? (
                    <TextField select fullWidth label="Assign To (Students)" value={homeworkData.assignedTo}
                      onChange={e => setHomeworkData(p => ({ ...p, assignedTo: typeof e.target.value === "string" ? e.target.value.split(",") : e.target.value }))}
                      SelectProps={{ multiple: true }} margin="normal" helperText="Select one or more students">
                      {students.map(s => <MenuItem key={s._id} value={s._id}>{s.name} — {s.email}</MenuItem>)}
                    </TextField>
                  ) : (
                    <TextField fullWidth label="Student ID" value={homeworkData.assignedTo[0] || ""}
                      onChange={e => setHomeworkData(p => ({ ...p, assignedTo: [e.target.value] }))}
                      margin="normal" helperText="Register a student first to see the dropdown" />
                  )}

                  <Button fullWidth type="submit" variant="contained" disabled={loading.form}
                    sx={{ mt: 2, py: 1.5, backgroundColor: "#40213A", "&:hover": { backgroundColor: "#70445D" } }}>
                    {loading.form ? <CircularProgress size={22} color="inherit" /> : "Assign Homework"}
                  </Button>
                </Box>
              </Paper>
            </Grid>

            {/* Send Message */}
            <Grid size={{ xs: 12, md: 6 }}>
              <Paper sx={{ p: 3, borderRadius: 3 }}>
                <Typography variant="h6" fontWeight="bold" color="#40213A">💬 Send Parent Message</Typography>
                <Divider sx={{ my: 2 }} />
                <Box component="form" onSubmit={sendMessage}>
                  {parents.length > 0 ? (
                    <TextField select fullWidth label="Select Parent" name="recipient" value={messageData.recipient} onChange={handleMsgChange} required margin="normal">
                      {parents.map(p => <MenuItem key={p._id} value={p._id}>{p.name} — {p.email}</MenuItem>)}
                    </TextField>
                  ) : (
                    <TextField fullWidth label="Parent ID" name="recipient" value={messageData.recipient} onChange={handleMsgChange} required margin="normal" helperText="Register a parent first to see the dropdown" />
                  )}
                  <TextField fullWidth label="Subject" name="subject" value={messageData.subject} onChange={handleMsgChange} required margin="normal" />
                  <TextField fullWidth label="Message" name="content" value={messageData.content} onChange={handleMsgChange} required multiline rows={4} margin="normal" />
                  <Button fullWidth type="submit" variant="contained" disabled={loading.msg}
                    sx={{ mt: 2, py: 1.5, backgroundColor: "#70445D", "&:hover": { backgroundColor: "#40213A" } }}>
                    {loading.msg ? <CircularProgress size={22} color="inherit" /> : "Send Message"}
                  </Button>
                </Box>
              </Paper>
            </Grid>

            {/* Link Parent to Student */}
            <Grid size={{ xs: 12, md: 6 }}>
              <Paper sx={{ p: 3, borderRadius: 3 }}>
                <Typography variant="h6" fontWeight="bold" color="#40213A">🔗 Link Parent to Student</Typography>
                <Divider sx={{ my: 2 }} />
                <Box component="form" onSubmit={linkParent}>
                  {students.length > 0 ? (
                    <TextField select fullWidth label="Student" value={linkData.studentId}
                      onChange={e => setLinkData(p => ({ ...p, studentId: e.target.value }))} required margin="normal">
                      {students.map(s => <MenuItem key={s._id} value={s._id}>{s.name} — {s.email}</MenuItem>)}
                    </TextField>
                  ) : (
                    <TextField fullWidth label="Student ID" value={linkData.studentId}
                      onChange={e => setLinkData(p => ({ ...p, studentId: e.target.value }))} required margin="normal" />
                  )}
                  {parents.length > 0 ? (
                    <TextField select fullWidth label="Parent" value={linkData.parentId}
                      onChange={e => setLinkData(p => ({ ...p, parentId: e.target.value }))} required margin="normal">
                      {parents.map(p => <MenuItem key={p._id} value={p._id}>{p.name} — {p.email}</MenuItem>)}
                    </TextField>
                  ) : (
                    <TextField fullWidth label="Parent ID" value={linkData.parentId}
                      onChange={e => setLinkData(p => ({ ...p, parentId: e.target.value }))} required margin="normal" />
                  )}
                  <Button fullWidth type="submit" variant="contained" disabled={loading.link}
                    sx={{ mt: 2, py: 1.5, backgroundColor: "#40213A", "&:hover": { backgroundColor: "#70445D" } }}>
                    {loading.link ? <CircularProgress size={22} color="inherit" /> : "Link Accounts"}
                  </Button>
                </Box>
              </Paper>
            </Grid>

            {/* Assigned Homework List */}
            <Grid size={{ xs: 12 }}>
              <Paper sx={{ p: 3, borderRadius: 3 }}>
                <Typography variant="h6" fontWeight="bold" color="#40213A">📚 Assigned Homework</Typography>
                <Divider sx={{ my: 2 }} />
                {loading.homework ? (
                  <Box display="flex" justifyContent="center" py={4}><CircularProgress /></Box>
                ) : homework.length === 0 ? (
                  <Typography color="text.secondary">No homework assigned yet.</Typography>
                ) : (
                  <Grid container spacing={2}>
                    {homework.map(item => (
                      <Grid size={{ xs: 12, md: 6 }} key={item._id}>
                        <Card variant="outlined" sx={{ borderRadius: 2, borderColor: isOverdue(item.dueDate) ? "#e57373" : "#D6BD83" }}>
                          <CardContent>
                            <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                              <Typography variant="h6" fontWeight="bold" color="#40213A">{item.title}</Typography>
                              <Tooltip title="Delete homework">
                                <IconButton size="small" onClick={() => deleteHomework(item._id)} sx={{ color: "#e57373" }}>
                                  🗑️
                                </IconButton>
                              </Tooltip>
                            </Box>
                            <Typography sx={{ mt: 1 }}>{item.description}</Typography>
                            <Typography color="text.secondary" sx={{ mt: 1 }}>Subject: {item.subject}</Typography>
                            <Box display="flex" alignItems="center" gap={1} sx={{ mt: 1 }}>
                              <Typography color="text.secondary">Due: {fmtDate(item.dueDate)}</Typography>
                              {isOverdue(item.dueDate) && <Chip label="Overdue" size="small" color="error" />}
                            </Box>
                            <Typography sx={{ mt: 1, color: "#70445D", fontWeight: "bold" }}>
                              Completed: {item.completedBy?.length || 0} / {item.assignedTo?.length || 0} student(s)
                            </Typography>
                            <Box sx={{ mt: 1, display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                              {(item.assignedTo || []).map(s => (
                                <Chip key={s._id} label={s.name || "Student"} size="small" variant="outlined" />
                              ))}
                            </Box>
                          </CardContent>
                        </Card>
                      </Grid>
                    ))}
                  </Grid>
                )}
              </Paper>
            </Grid>

            {/* AI Writing Assistant */}
            <Grid size={{ xs: 12 }}>
              <Paper sx={{ p: 3, borderRadius: 3, border: "1px solid #D6BD83", backgroundColor: "#FAF5F0" }}>
                <Typography variant="h5" fontWeight="bold" color="#40213A">AI Writing Assistant ✨</Typography>
                <Typography sx={{ mt: 1, mb: 3, color: "#70445D" }}>
                  Rewrite messages, summarise homework, or improve school announcements.
                </Typography>

                <TextField fullWidth multiline rows={4} label="Enter your text"
                  placeholder="Type your message, homework instructions, or announcement here..."
                  value={aiText}
                  onChange={e => { setAiText(e.target.value); setAiResult({ text: "", demo: false, msg: "" }); }}
                  inputProps={{ maxLength: 4000 }}
                  helperText={`${aiText.length}/4000 characters`}
                />

                <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", mt: 3 }}>
                  {[
                    { label: "✏️ Rewrite Message",        op: "rewrite",      bg: "#40213A" },
                    { label: "📋 Summarise Homework",      op: "summarize",    bg: "#70445D" },
                    { label: "📢 Improve Announcement",   op: "announcement", bg: "#40213A" },
                  ].map(({ label, op, bg }) => (
                    <Button key={op} variant="contained" disabled={loading.ai}
                      onClick={() => handleAI(op)} sx={{ backgroundColor: bg, "&:hover": { opacity: 0.9 } }}>
                      {loading.ai ? <CircularProgress size={20} color="inherit" /> : label}
                    </Button>
                  ))}
                </Box>

                {aiResult.text && (
                  <Paper variant="outlined" sx={{ mt: 3, p: 3, borderRadius: 2, borderColor: "#D6BD83", backgroundColor: "#fff" }}>
                    <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                      <Typography variant="h6" fontWeight="bold" color="#40213A">Generated Result</Typography>
                      {aiResult.demo && <Chip label="Demo" size="small" color="warning" />}
                    </Box>
                    <Typography sx={{ whiteSpace: "pre-line" }}>{aiResult.text}</Typography>
                    {aiResult.msg && (
                      <Alert severity={aiResult.demo ? "warning" : "success"} sx={{ mt: 2 }}>{aiResult.msg}</Alert>
                    )}
                    <Button variant="outlined" sx={{ mt: 2, color: "#40213A", borderColor: "#40213A" }}
                      onClick={() => navigator.clipboard.writeText(aiResult.text)}>
                      Copy Result
                    </Button>
                  </Paper>
                )}

{!aiResult.text && !loading.ai && (
  <Alert severity="info" sx={{ mt: 3 }}>
    Enter your text above and choose an AI tool to get started.
  </Alert>
)}              </Paper>
            </Grid>

          </Grid>
        </Box>
      </Box>
    </Box>
  );
}

export default TeacherDashboard;
