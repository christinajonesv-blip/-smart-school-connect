import { useState } from "react";
import {
  Box, Button, TextField, Typography, Paper,
  MenuItem, Alert, CircularProgress, Tabs, Tab,
} from "@mui/material";
import api from "../services/api";

function Login() {
  const [tab, setTab] = useState(0);   // 0 = login, 1 = register

  const [login, setLogin] = useState({ email: "", password: "", role: "student" });
  const [reg,   setReg]   = useState({ name: "", email: "", password: "", confirmPassword: "", role: "student" });

  const [notice,  setNotice]  = useState({ type: "", msg: "" });
  const [loading, setLoading] = useState(false);

  const notify = (type, msg) => setNotice({ type, msg });
  const clear  = ()           => setNotice({ type: "", msg: "" });

  /* ── login ── */
  const handleLogin = async (e) => {
    e.preventDefault();
    clear();
    setLoading(true);
    try {
      const res          = await api.post("/auth/login", { email: login.email, password: login.password });
      const { token, user } = res.data;

      if (user.role !== login.role) {
        notify("error", "Please select the correct account role.");
        return;
      }

      localStorage.setItem("token", token);
      localStorage.setItem("user",  JSON.stringify(user));
      window.location.href = `/${user.role}`;
    } catch (err) {
      notify("error", err.response?.data?.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  /* ── register ── */
  const handleRegister = async (e) => {
    e.preventDefault();
    clear();

    if (reg.password !== reg.confirmPassword) {
      notify("error", "Passwords do not match.");
      return;
    }

    if (reg.password.length < 6) {
      notify("error", "Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      await api.post("/auth/register", {
        name:     reg.name,
        email:    reg.email,
        password: reg.password,
        role:     reg.role,
      });
      notify("success", "Account created! You can now log in.");
      setTab(0);
      setReg({ name: "", email: "", password: "", confirmPassword: "", role: "student" });
    } catch (err) {
      notify("error", err.response?.data?.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  const roleItems = [
    <MenuItem key="teacher" value="teacher">Teacher</MenuItem>,
    <MenuItem key="student" value="student">Student</MenuItem>,
    <MenuItem key="parent"  value="parent">Parent</MenuItem>,
  ];

  return (
    <Box sx={{
      minHeight: "100vh", display: "flex", justifyContent: "center",
      alignItems: "center", background: "linear-gradient(135deg, #40213A, #70445D)", padding: 2,
    }}>
      <Paper elevation={10} sx={{ width: "100%", maxWidth: 450, borderRadius: 4, backgroundColor: "#FAF5F0", overflow: "hidden" }}>

        {/* Header */}
        <Box sx={{ backgroundColor: "#40213A", px: 5, pt: 4, pb: 2, textAlign: "center" }}>
          <Typography variant="h5" fontWeight="bold" color="#FAF5F0">Smart School Connect</Typography>
          <Typography variant="body2" sx={{ color: "#D6BD83", mt: 0.5 }}>
            Connecting Teachers, Students &amp; Parents
          </Typography>
        </Box>

        {/* Tabs */}
        <Tabs value={tab} onChange={(_, v) => { setTab(v); clear(); }} centered
          TabIndicatorProps={{ style: { backgroundColor: "#40213A" } }}
          sx={{ borderBottom: "1px solid #e0d4c8", "& .Mui-selected": { color: "#40213A" } }}>
          <Tab label="Sign In" />
          <Tab label="Register" />
        </Tabs>

        <Box sx={{ px: 5, py: 4 }}>
          {notice.msg && (
            <Alert severity={notice.type || "info"} sx={{ mb: 2 }} onClose={clear}>{notice.msg}</Alert>
          )}

          {/* Login form */}
          {tab === 0 && (
            <Box component="form" onSubmit={handleLogin}>
              <TextField fullWidth label="Email" name="email" type="email"
                value={login.email} onChange={e => setLogin(p => ({ ...p, email: e.target.value }))}
                required margin="normal" autoComplete="email" />
              <TextField fullWidth label="Password" name="password" type="password"
                value={login.password} onChange={e => setLogin(p => ({ ...p, password: e.target.value }))}
                required margin="normal" autoComplete="current-password" />
              <TextField select fullWidth label="Login As" name="role"
                value={login.role} onChange={e => setLogin(p => ({ ...p, role: e.target.value }))} margin="normal">
                {roleItems}
              </TextField>
              <Button type="submit" fullWidth variant="contained" disabled={loading}
                sx={{ mt: 3, py: 1.5, backgroundColor: "#40213A", "&:hover": { backgroundColor: "#70445D" } }}>
                {loading ? <CircularProgress size={24} color="inherit" /> : "Sign In"}
              </Button>
            </Box>
          )}

          {/* Register form */}
          {tab === 1 && (
            <Box component="form" onSubmit={handleRegister}>
              <TextField fullWidth label="Full Name" name="name"
                value={reg.name} onChange={e => setReg(p => ({ ...p, name: e.target.value }))}
                required margin="normal" inputProps={{ minLength: 2, maxLength: 60 }} />
              <TextField fullWidth label="Email" name="email" type="email"
                value={reg.email} onChange={e => setReg(p => ({ ...p, email: e.target.value }))}
                required margin="normal" autoComplete="email" />
              <TextField fullWidth label="Password" name="password" type="password"
                value={reg.password} onChange={e => setReg(p => ({ ...p, password: e.target.value }))}
                required margin="normal" helperText="Minimum 6 characters" autoComplete="new-password" />
              <TextField fullWidth label="Confirm Password" name="confirmPassword" type="password"
                value={reg.confirmPassword} onChange={e => setReg(p => ({ ...p, confirmPassword: e.target.value }))}
                required margin="normal" autoComplete="new-password"
                error={reg.confirmPassword.length > 0 && reg.password !== reg.confirmPassword}
                helperText={reg.confirmPassword.length > 0 && reg.password !== reg.confirmPassword ? "Passwords do not match" : ""} />
              <TextField select fullWidth label="Register As" name="role"
                value={reg.role} onChange={e => setReg(p => ({ ...p, role: e.target.value }))} margin="normal">
                {roleItems}
              </TextField>
              <Button type="submit" fullWidth variant="contained" disabled={loading}
                sx={{ mt: 3, py: 1.5, backgroundColor: "#40213A", "&:hover": { backgroundColor: "#70445D" } }}>
                {loading ? <CircularProgress size={24} color="inherit" /> : "Create Account"}
              </Button>
            </Box>
          )}

          <Typography textAlign="center" fontSize="0.8rem" color="text.secondary" sx={{ mt: 4 }}>
            Smart School Connect © {new Date().getFullYear()}
          </Typography>
        </Box>
      </Paper>
    </Box>
  );
}

export default Login;
