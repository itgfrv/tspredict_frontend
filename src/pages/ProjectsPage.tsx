import { useEffect, useState } from "react";
import {
  AppBar,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  IconButton,
  Toolbar,
  Typography,
} from "@mui/material";
import LogoutIcon from "@mui/icons-material/Logout";
import AddIcon from "@mui/icons-material/Add";
import { Link, useNavigate } from "react-router-dom";
import { getProjectsRequest } from "../api/projectApi";
import type { ProjectResponse } from "../types/project";
import { authStore } from "../store/authStore";

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);

  useEffect(() => {
    const load = async () => {
      const data = await getProjectsRequest();
      setProjects(data);
    };

    load();
  }, []);

  const handleLogout = () => {
    authStore.clearToken();
    navigate("/login");
  };

  return (
    <>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Projects
          </Typography>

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
  component={Link}
  to="/models"
>
  Модели
</Button>

          <IconButton color="inherit" onClick={handleLogout}>
            <LogoutIcon />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Container sx={{ mt: 4 }}>
        <Typography variant="h4" sx={{ mb: 3 }}>
          Мои проекты
        </Typography>

        <Box sx={{display: "flex", gap: 2}}>
          {projects.map((project) => (
            <Card
              key={project.id}
              component={Link}
              to={`/projects/${project.id}`}
              sx={{ textDecoration: "none" }}
            >
              <CardContent>
                <Typography variant="h6">{project.name}</Typography>
                <Typography color="text.secondary">
                  {project.description || "Без описания"}
                </Typography>
              </CardContent>
            </Card>
          ))}
        </Box>
      </Container>
    </>
  );
}