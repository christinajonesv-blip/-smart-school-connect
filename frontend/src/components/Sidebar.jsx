import {
  Drawer,
  List,
  ListItemButton,
  ListItemText,
  Typography,
  Divider,
  Box,
  Tooltip,
} from "@mui/material";

const menuItems = {
  teacher: [
    { label: "Dashboard", emoji: "🏠" },
    { label: "Assign Homework", emoji: "📝" },
    { label: "My Homework", emoji: "📚" },
  ],
  parent: [
    { label: "Dashboard", emoji: "🏠" },
    { label: "Homework Progress", emoji: "📊" },
    { label: "Messages", emoji: "✉️" },
  ],
};

function Sidebar({ role }) {
  const items = menuItems[role] || [];

  const scrollTo = (label) => {
    const headings = document.querySelectorAll("h5, h6");

    for (const heading of headings) {
      if (heading.textContent.trim().startsWith(label)) {
        heading.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
        return;
      }
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: { xs: 64, sm: 200, md: 240 },
        flexShrink: 0,

        "& .MuiDrawer-paper": {
          width: { xs: 64, sm: 200, md: 240 },
          boxSizing: "border-box",
          backgroundColor: "#40213A",
          color: "#FAF5F0",
          position: "relative",
          borderRight: "none",
          minHeight: "calc(100vh - 64px)",
          overflowX: "hidden",
        },
      }}
    >
      <Typography
        variant="body2"
        sx={{
          px: 2,
          pt: 3,
          pb: 1,
          color: "#D6BD83",
          fontWeight: "bold",
          letterSpacing: 1,
          display: { xs: "none", sm: "block" },
        }}
      >
        {role?.toUpperCase()} MENU
      </Typography>

      <Divider sx={{ borderColor: "#70445D" }} />

      <List sx={{ pt: 1 }}>
        {items.map((item) => (
          <Tooltip
            key={item.label}
            title={item.label}
            placement="right"
          >
            <ListItemButton
              onClick={() => scrollTo(item.label)}
              sx={{
                mx: { xs: 0.5, sm: 1 },
                mt: 0.5,
                borderRadius: 2,
                gap: 1.5,
                justifyContent: { xs: "center", sm: "flex-start" },
                px: { xs: 1, sm: 2 },
                "&:hover": {
                  backgroundColor: "#70445D",
                },
              }}
            >
              <Box sx={{ fontSize: "1.2rem", lineHeight: 1 }}>
                {item.emoji}
              </Box>

              <ListItemText
                primary={item.label}
                sx={{
                  display: { xs: "none", sm: "block" },
                }}
                slotProps={{
                  primary: { fontSize: "0.9rem" },
                }}
              />
            </ListItemButton>
          </Tooltip>
        ))}
      </List>
    </Drawer>
  );
}

export default Sidebar;