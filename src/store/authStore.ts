export const authStore = {
  getToken(): string | null {
    return localStorage.getItem("accessToken");
  },

  setToken(token: string) {
    localStorage.setItem("accessToken", token);
  },

  clearToken() {
    localStorage.removeItem("accessToken");
  },

  isAuthenticated(): boolean {
    return !!localStorage.getItem("accessToken");
  },
};