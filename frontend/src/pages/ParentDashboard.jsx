import { useEffect, useState, useCallback } from "react";
import {
  Box, Grid, Paper, Typography, Button,
  Card, CardContent, Alert, Chip, Divider, CircularProgress, Badge,
} from "@mui/material";
import Navbar  from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import api     from "../services/api";

const fmtDate   = (d) => (d ? new Date(d).toLocaleDateString()   : "—");
const fmtTime   = (d) => (d ? new Date(d).toLocaleString()       : "—");
const isOverdue = (d) => d && new Date(d) < new Date();

function ParentDashboard() {
  const [homework, setHomework] = useState([]);
  const [students, setStudents] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [notice,   setNotice]   = useState({ type: "", msg: "" });

  const notify = (type, msg) => {
    setNotice({ type, msg });
    setTimeout(() => setNotice({ type: "", msg: "" }), 5000);
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [hwRes, msgRes] = await Promise.all([
        api.get("/homework/parent"),
        api.get("/messages/parent"),
      ]);
      setHomework(hwRes.data.homework  || []);
      setStudents(hwRes.data.students  || []);
      setMessages(Array.isArray(msgRes.data) ? msgRes.data : []);
    } catch {
      notify("error", "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const markRead = async (id) => {
    try {
      await api.patch(`/messages/${id}/read`);
      setMessages(msgs => msgs.map(m => m._id === id ? { ...m, status: "read" } : m));
    } catch { /* silent */ }
  };

  const isChildCompleted = (item) =>
    item.completedBy?.some(s =>
      students.some(c => c._id === (typeof s === "string" ? s : s._id))
    );

  const completedCount = homework.filter(isChildCompleted).length;
  const unreadCount    = messages.filter(m => m.status !== "read").length;

  return (
    <Box sx={{ minHeight: "100vh", backgroundColor: "#FAF5F0" }}>
      <Navbar />
      <Box sx={{ display: "flex" }}>
        <Sidebar role="parent" />

        <Box sx={{ flexGrow: 1, p: { xs: 2, md: 4 } }}>
          <Typography variant="h4" fontWeight="bold" color="#40213A">Parent Dashboard</Typography>
          <Typography color="#70445D" sx={{ mb: 3 }}>
            Stay connected with your child&apos;s academic progress.
          </Typography>

          {notice.msg && (
            <Alert severity={notice.type || "info"} sx={{ mb: 2 }} onClose={() => setNotice({ type: "", msg: "" })}>
              {notice.msg}
            </Alert>
          )}

          {loading ? (
            <Box display="flex" justifyContent="center" py={6}><CircularProgress /></Box>
          ) : (
            <>
              {/* Stats */}
              <Grid container spacing={3} sx={{ mb: 3 }}>
                {[
                  { label: "Linked Children",    value: students.length,  color: "#40213A" },
                  { label: "Total Homework",      value: homework.length,  color: "#70445D" },
                  { label: "Completed Homework",  value: completedCount,   color: "#71845B" },
                  { label: "Unread Messages",     value: unreadCount,      color: "#B9A16B" },
                ].map(({ label, value, color }) => (
                  <Grid size={{ xs: 6, md: 3 }} key={label}>
                    <Paper sx={{ p: 3, borderRadius: 3, textAlign: "center" }}>
                      <Typography color="text.secondary" variant="body2">{label}</Typography>
                      <Typography variant="h3" fontWeight="bold" sx={{ color }}>{value}</Typography>
                    </Paper>
                  </Grid>
                ))}
              </Grid>

              <Grid container spacing={3}>

                {/* My Children */}
                <Grid size={{ xs: 12 }}>
                  <Paper sx={{ p: 3, borderRadius: 3 }}>
                    <Typography variant="h5" fontWeight="bold" color="#40213A">My Children</Typography>
                    <Divider sx={{ my: 2 }} />
                    {students.length === 0 ? (
                      <Alert severity="info">
                        No linked students found. Ask your teacher to link your account to your child.
                      </Alert>
                    ) : (
                      <Grid container spacing={2}>
                        {students.map(s => (
                          <Grid size={{ xs: 12, sm: 6, md: 4 }} key={s._id}>
                            <Card variant="outlined" sx={{ borderColor: "#D6BD83", borderRadius: 2 }}>
                              <CardContent>
                                <Typography variant="h6" color="#40213A">{s.name}</Typography>
                                <Typography color="text.secondary">{s.email}</Typography>
                                <Chip label="Student" size="small" sx={{ mt: 1 }} />
                              </CardContent>
                            </Card>
                          </Grid>
                        ))}
                      </Grid>
                    )}
                  </Paper>
                </Grid>

                {/* Homework Progress */}
                <Grid size={{ xs: 12 }}>
                  <Paper sx={{ p: 3, borderRadius: 3 }}>
                    <Typography variant="h5" fontWeight="bold" color="#40213A">Homework Progress</Typography>
                    <Divider sx={{ my: 2 }} />
                    {homework.length === 0 ? (
                      <Typography color="text.secondary">No homework available.</Typography>
                    ) : (
                      <Grid container spacing={2}>
                        {homework.map(item => {
                          const done    = isChildCompleted(item);
                          const overdue = isOverdue(item.dueDate) && !done;

                          return (
                            <Grid size={{ xs: 12, md: 6 }} key={item._id}>
                              <Card variant="outlined" sx={{
                                borderRadius: 2,
                                borderColor: done ? "#81c784" : overdue ? "#e57373" : "#D6BD83",
                              }}>
                                <CardContent>
                                  <Box display="flex" justifyContent="space-between" alignItems="center">
                                    <Typography variant="h6" fontWeight="bold" color="#40213A">{item.title}</Typography>
                                    <Chip
                                      label={done ? "Completed" : overdue ? "Overdue" : "Pending"}
                                      color={done ? "success"   : overdue ? "error"   : "warning"}
                                      size="small"
                                    />
                                  </Box>
                                  <Typography sx={{ mt: 1 }}>{item.description}</Typography>
                                  <Typography color="text.secondary" sx={{ mt: 1 }}>
                                    Subject: {item.subject}
                                  </Typography>
                                  <Typography color="text.secondary">
                                    Teacher: {item.createdBy?.name || "—"}
                                  </Typography>
                                  <Typography color={overdue ? "error.main" : "text.secondary"}>
                                    Due: {fmtDate(item.dueDate)}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                                    Assigned to:{" "}
                                    {(item.assignedTo || [])
                                      .filter(s => students.some(c => c._id === s._id))
                                      .map(s => s.name).join(", ") || "—"}
                                  </Typography>
                                </CardContent>
                              </Card>
                            </Grid>
                          );
                        })}
                      </Grid>
                    )}
                  </Paper>
                </Grid>

                {/* Messages */}
                <Grid size={{ xs: 12 }}>
                  <Paper sx={{ p: 3, borderRadius: 3 }}>
                    <Box display="flex" alignItems="center" gap={2}>
                      <Typography variant="h5" fontWeight="bold" color="#40213A">
                        Messages from Teachers
                      </Typography>
                      {unreadCount > 0 && (
                        <Badge badgeContent={unreadCount} color="error">
                          <Box sx={{ fontSize: "1.3rem" }}>✉️</Box>
                        </Badge>
                      )}
                    </Box>
                    <Divider sx={{ my: 2 }} />

                    {messages.length === 0 ? (
                      <Typography color="text.secondary">No messages received yet.</Typography>
                    ) : (
                      messages.map(item => (
                        <Card
                          key={item._id}
                          variant="outlined"
                          onClick={() => item.status !== "read" && markRead(item._id)}
                          sx={{
                            mb: 2,
                            borderColor:     item.status === "read" ? "#D6BD83" : "#40213A",
                            borderWidth:     item.status === "read" ? 1 : 2,
                            cursor:          item.status !== "read" ? "pointer" : "default",
                            backgroundColor: item.status === "read" ? "transparent" : "#fdf8f4",
                            transition: "all 0.2s",
                            "&:hover": item.status !== "read" ? { backgroundColor: "#f5ece3" } : {},
                          }}
                        >
                          <CardContent>
                            <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                              <Box>
                                <Box display="flex" alignItems="center" gap={1}>
                                  <Box sx={{ fontSize: "1rem" }}>
                                    {item.status !== "read" ? "📩" : "📨"}
                                  </Box>
                                  <Typography fontWeight="bold" color="#40213A">{item.subject}</Typography>
                                </Box>
                                <Typography color="text.secondary" variant="body2">
                                  From: {item.sender?.name || "Teacher"} · {fmtTime(item.createdAt)}
                                </Typography>
                              </Box>
                              {item.status !== "read" && (
                                <Chip label="New" size="small" color="primary" />
                              )}
                            </Box>
                            <Typography sx={{ mt: 1 }}>{item.content}</Typography>
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </Paper>
                </Grid>

              </Grid>
            </>
          )}
        </Box>
      </Box>
    </Box>
  );
}

export default ParentDashboard;
