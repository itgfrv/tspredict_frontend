import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Container,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import { Link, useNavigate } from "react-router-dom";
import { registerRequest } from "../api/authApi";
import { authStore } from "../store/authStore";

export default function RegisterPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      console.log("мыло")  
      console.log(email)  
      const response = await registerRequest({ email, name, password });
      authStore.setToken(response.accessToken);
      navigate("/projects");
    } catch {
      setError("Не удалось зарегистрироваться");
    }
  };

  return (
    <Container maxWidth="sm">
      <Box sx={{ mt: 8}}>
        <Paper sx={{ p: 4 }}>
          <Typography variant="h4" sx={{ mb: 3 }}>
            Регистрация
          </Typography>

          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          <Box component="form" onSubmit={handleSubmit}>
            <TextField
              fullWidth
              margin="normal"
              label="Имя"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <TextField
              fullWidth
              margin="normal"
              label="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <TextField
              fullWidth
              margin="normal"
              label="Пароль"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <Button type="submit" fullWidth variant="contained" sx={{ mt: 2 }}>
              Зарегистрироваться
            </Button>
          </Box>

          <Typography sx={{ mt: 2 }}>
            Уже есть аккаунт? <Link to="/login">Войти</Link>
          </Typography>
        </Paper>
      </Box>
    </Container>
  );
}