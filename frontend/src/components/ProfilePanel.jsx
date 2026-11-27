import { useEffect, useState } from "react";
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Alert,
  Chip,
  Divider,
  Stack,
  Grid,
} from "@mui/material";
import api from "../services/api";

function ProfilePanel({ onProfileUpdated }) {
  const [profile, setProfile] = useState(() =>
    JSON.parse(localStorage.getItem("user") || "{}")
  );
  const [name, setName] = useState(profile.name || "");
  const [grade, setGrade] = useState(profile.grade || "");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get("/auth/me");
        if (res.data?.user) {
          setProfile(res.data.user);
          setName(res.data.user.name || "");
          setGrade(res.data.user.grade || "");
        }
      } catch {
        // Keep cached local user if offline
      }
    };
    fetchProfile();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);

    try {
      const res = await api.patch("/auth/me", { name, grade });
      const updatedUser = res.data.user;
      setProfile((prev) => ({ ...prev, ...updatedUser }));

      const stored = JSON.parse(localStorage.getItem("user") || "{}");
      const merged = { ...stored, ...updatedUser };
      localStorage.setItem("user", JSON.stringify(merged));

      setMessage("Profile updated successfully!");
      if (onProfileUpdated) {
        onProfileUpdated(merged);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update profile.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap={1}
      >
        <Typography variant="h5" fontWeight="bold" color="#40213A">
          My Profile
        </Typography>
        <Chip
          label={profile.role ? profile.role.toUpperCase() : "USER"}
          sx={{ backgroundColor: "#40213A", color: "#FAF5F0", fontWeight: 600 }}
        />
      </Box>

      <Divider sx={{ my: 2 }} />

      {message && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {message}
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid item xs={12} md={7}>
          <Box component="form" onSubmit={handleSave}>
            <TextField
              fullWidth
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              margin="normal"
            />
            <TextField
              fullWidth
              label="Email Address"
              value={profile.email || ""}
              disabled
              margin="normal"
            />
            <TextField
              fullWidth
              label="Grade / Class (e.g. Grade 8)"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              placeholder="e.g. Grade 8"
              margin="normal"
            />
            <TextField
              fullWidth
              label="Account ID"
              value={profile.id || profile._id || ""}
              disabled
              margin="normal"
              helperText="Unique MongoDB user ID for account linking"
            />
            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              sx={{
                mt: 2,
                backgroundColor: "#40213A",
                "&:hover": { backgroundColor: "#70445D" },
              }}
            >
              {loading ? "Saving..." : "Save Profile"}
            </Button>
          </Box>
        </Grid>

        <Grid item xs={12} md={5}>
          <Paper
            variant="outlined"
            sx={{ p: 2.5, borderRadius: 2, borderColor: "#D6BD83", backgroundColor: "#FAF5F0" }}
          >
            <Typography variant="subtitle1" fontWeight="bold" color="#40213A" mb={1}>
              Linked School Connections
            </Typography>

            {profile.role === "student" && (
              <>
                <Typography variant="body2" color="text.secondary" mb={1}>
                  Linked Parents:
                </Typography>
                {profile.parents?.length > 0 ? (
                  <Stack spacing={1}>
                    {profile.parents.map((p) => (
                      <Chip
                        key={p._id}
                        label={`${p.name} (${p.email})`}
                        variant="outlined"
                      />
                    ))}
                  </Stack>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    No parent account linked yet. Ask your teacher to link your parent.
                  </Typography>
                )}
              </>
            )}

            {profile.role === "parent" && (
              <>
                <Typography variant="body2" color="text.secondary" mb={1}>
                  Linked Children:
                </Typography>
                {profile.linkedStudents?.length > 0 ? (
                  <Stack spacing={1}>
                    {profile.linkedStudents.map((s) => (
                      <Chip
                        key={s._id}
                        label={`${s.name}${s.grade ? ` • ${s.grade}` : ""}`}
                        variant="outlined"
                      />
                    ))}
                  </Stack>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    No linked students found yet.
                  </Typography>
                )}
              </>
            )}

            {profile.role === "teacher" && (
              <Typography variant="body2" color="text.secondary">
                As a teacher, you can assign homework to students, link parents to students, and send updates to linked parents.
              </Typography>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Paper>
  );
}

export default ProfilePanel;
