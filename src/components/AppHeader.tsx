import AddIcon from "@mui/icons-material/Add";
import FolderOpenIcon from "@mui/icons-material/FolderOpen";
import LogoutIcon from "@mui/icons-material/Logout";
import MemoryIcon from "@mui/icons-material/Memory";
import {
  AppBar,
  Button,
  IconButton,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
} from "@mui/material";
import { Link, useNavigate } from "react-router-dom";
import { authStore } from "../store/authStore";

export default function AppHeader() {
  const navigate = useNavigate();

  const handleLogout = () => {
    authStore.clearToken();
    navigate("/login");
  };

  return (
    <AppBar position="static">
      <Toolbar>
        <Typography
          variant="h6"
          component={Link}
          to="/projects"
          sx={{
            color: "inherit",
            flexGrow: 1,
            textDecoration: "none",
            whiteSpace: "nowrap",
          }}
        >
          TSPredict
        </Typography>

        <Stack
          direction="row"
          spacing={1}
          sx={{
            alignItems: "center",
            overflowX: "auto",
            whiteSpace: "nowrap",
          }}
        >
          <Button
            color="inherit"
            startIcon={<FolderOpenIcon />}
            component={Link}
            to="/projects"
          >
            Проекты
          </Button>

          <Button
            color="inherit"
            startIcon={<AddIcon />}
            component={Link}
            to="/projects/new"
          >
            Новый проект
          </Button>

          <Button
            color="inherit"
            startIcon={<MemoryIcon />}
            component={Link}
            to="/models"
          >
            Модели
          </Button>

          <Tooltip title="Выйти">
            <IconButton color="inherit" onClick={handleLogout} aria-label="Выйти">
              <LogoutIcon />
            </IconButton>
          </Tooltip>
        </Stack>
      </Toolbar>
    </AppBar>
  );
}
