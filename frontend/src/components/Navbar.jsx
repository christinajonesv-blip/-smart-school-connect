import { AppBar, Toolbar, Typography, Button, Box } from "@mui/material";
import { useNavigate } from "react-router-dom";

function Navbar() {
  const navigate = useNavigate();
  const user     = JSON.parse(localStorage.getItem("user") || "{}");

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/");
  };

  return (
    <AppBar position="static" elevation={0} sx={{ backgroundColor: "#40213A", borderBottom: "3px solid #B9A16B" }}>
      <Toolbar sx={{ justifyContent: "space-between", px: 3 }}>
        <Typography variant="h5" fontWeight="bold">
          Smart School Connect
        </Typography>

        <Box display="flex" alignItems="center" gap={3}>
          <Box textAlign="right">
            <Typography fontWeight="bold">{user.name || "User"}</Typography>
            <Typography variant="caption" sx={{ color: "#E8D8B0", textTransform: "capitalize" }}>
              {user.role || "Account"}
            </Typography>
          </Box>

          <Button
            onClick={handleLogout}
            variant="outlined"
            sx={{
              color: "#FAF5F0", borderColor: "#D6BD83",
              "&:hover": { backgroundColor: "#70445D", borderColor: "#FAF5F0" },
            }}
          >
            Logout
          </Button>
        </Box>
      </Toolbar>
    </AppBar>
  );
}

export default Navbar;
