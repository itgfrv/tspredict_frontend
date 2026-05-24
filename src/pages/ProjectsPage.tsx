import { useEffect, useState } from "react";
import {
  Box,
  Card,
  CardContent,
  Container,
  Typography,
} from "@mui/material";
import { Link } from "react-router-dom";
import { getProjectsRequest } from "../api/projectApi";
import type { ProjectResponse } from "../types/project";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectResponse[]>([]);

  useEffect(() => {
    const load = async () => {
      const data = await getProjectsRequest();
      setProjects(data);
    };

    load();
  }, []);

  return (
    <Container sx={{ mt: 4 }}>
      <Typography variant="h4" sx={{ mb: 3 }}>
        Мои проекты
      </Typography>

      <Box sx={{ display: "flex", gap: 2 }}>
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
  );
}
