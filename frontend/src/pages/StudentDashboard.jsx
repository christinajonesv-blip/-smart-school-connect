import { useEffect, useState, useCallback } from "react";
import {
  Box, Grid, Paper, Typography, Button,
  Card, CardContent, Alert, Chip, Divider, CircularProgress,
} from "@mui/material";
import Navbar  from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import api     from "../services/api";

const fmtDate   = (d) => (d ? new Date(d).toLocaleDateString() : "Not specified");
const isOverdue = (d) => d && new Date(d) < new Date();
const userId    = () => JSON.parse(localStorage.getItem("user") || "{}").id;

function StudentDashboard() {
  const [homework, setHomework] = useState([]);
  const [notice,   setNotice]   = useState({ type: "", msg: "" });
  const [loading,  setLoading]  = useState(true);
  const [marking,  setMarking]  = useState(null);

  const notify = (type, msg) => {
    setNotice({ type, msg });
    setTimeout(() => setNotice({ type: "", msg: "" }), 5000);
  };

  const fetchHomework = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/homework/student");
      setHomework(Array.isArray(res.data) ? res.data : []);
    } catch {
      notify("error", "Unable to load your homework.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchHomework(); }, [fetchHomework]);

  const markCompleted = async (id) => {
    setMarking(id);
    try {
      await api.patch(`/homework/${id}/complete`);
      notify("success", "Homework marked as completed! 🎉");
      fetchHomework();
    } catch (err) {
      notify("error", err.response?.data?.message || "Unable to update homework.");
    } finally {
      setMarking(null);
    }
  };

  const me          = userId();
  const isCompleted = (item) =>
    item.completedBy?.some(s => (typeof s === "string" ? s : s._id) === me);

  const completedCount = homework.filter(isCompleted).length;
  const pendingCount   = homework.length - completedCount;

  return (
    <Box sx={{ minHeight: "100vh", backgroundColor: "#FAF5F0" }}>
      <Navbar />
      <Box sx={{ display: "flex" }}>
        <Sidebar role="student" />

        <Box sx={{ flexGrow: 1, p: { xs: 2, md: 4 } }}>
          <Typography variant="h4" fontWeight="bold" color="#40213A">Student Dashboard</Typography>
          <Typography color="#70445D" sx={{ mb: 3 }}>
            View your assignments and track your progress.
          </Typography>

          {notice.msg && (
            <Alert severity={notice.type || "info"} sx={{ mb: 2 }} onClose={() => setNotice({ type: "", msg: "" })}>
              {notice.msg}
            </Alert>
          )}

          {/* Stats */}
          <Grid container spacing={3} sx={{ mb: 3 }}>
            {[
              { label: "Total Assignments", value: homework.length,  color: "#40213A" },
              { label: "Completed",          value: completedCount,  color: "#70445D" },
              { label: "Pending",            value: pendingCount,    color: "#B9A16B" },
            ].map(({ label, value, color }) => (
              <Grid size={{ xs: 12, sm: 4 }} key={label}>
                <Paper sx={{ p: 3, borderRadius: 3, textAlign: "center" }}>
                  <Typography color="text.secondary">{label}</Typography>
                  <Typography variant="h3" fontWeight="bold" sx={{ color }}>{value}</Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>

          {/* Homework list */}
          <Paper sx={{ p: 3, borderRadius: 3 }}>
            <Typography variant="h5" fontWeight="bold" color="#40213A">My Homework</Typography>
            <Divider sx={{ my: 2 }} />

            {loading ? (
              <Box display="flex" justifyContent="center" py={4}><CircularProgress /></Box>
            ) : homework.length === 0 ? (
              <Typography color="text.secondary">No homework assigned yet. Check back later!</Typography>
            ) : (
              <Grid container spacing={2}>
                {homework.map(item => {
                  const done    = isCompleted(item);
                  const overdue = isOverdue(item.dueDate) && !done;

                  return (
                    <Grid size={{ xs: 12, md: 6 }} key={item._id}>
                      <Card variant="outlined" sx={{
                        borderRadius: 3, height: "100%",
                        borderColor: done ? "#81c784" : overdue ? "#e57373" : "#D6BD83",
                      }}>
                        <CardContent>
                          <Box display="flex" justifyContent="space-between" alignItems="center" gap={1}>
                            <Typography variant="h6" fontWeight="bold" color="#40213A">
                              {item.title}
                            </Typography>
                            <Chip
                              label={done ? "✅ Completed" : overdue ? "⏰ Overdue" : "⏳ Pending"}
                              color={done ? "success" : overdue ? "error" : "warning"}
                              size="small"
                            />
                          </Box>

                          <Typography sx={{ mt: 2 }}>{item.description}</Typography>
                          <Typography color="text.secondary" sx={{ mt: 1 }}>Subject: {item.subject}</Typography>
                          <Typography color="text.secondary">
                            Teacher: {item.createdBy?.name || "—"}
                          </Typography>
                          <Typography color={overdue ? "error" : "text.secondary"}>
                            Due: {fmtDate(item.dueDate)}
                          </Typography>

                          <Button
                            fullWidth variant="contained"
                            disabled={done || marking === item._id}
                            onClick={() => markCompleted(item._id)}
                            sx={{
                              mt: 3,
                              backgroundColor: "#40213A",
                              "&:hover": { backgroundColor: "#70445D" },
                              "&.Mui-disabled": { backgroundColor: "#B9C98A", color: "#201923" },
                            }}
                          >
                            {marking === item._id
                              ? <CircularProgress size={22} color="inherit" />
                              : done ? "Already Completed" : "Mark as Completed"}
                          </Button>
                        </CardContent>
                      </Card>
                    </Grid>
                  );
                })}
              </Grid>
            )}
          </Paper>
        </Box>
      </Box>
    </Box>
  );
}

export default StudentDashboard;
