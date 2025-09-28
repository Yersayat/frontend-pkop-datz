import { ref, computed } from "vue";
import { findUser } from "../data/users";

const _user = ref(JSON.parse(localStorage.getItem("user") || "null"));

export function useAuth() {
  const isAuthenticated = computed(() => !!_user.value);

  function login({ username, password }) {
    // проверка по конфигу пользователей
    const match = findUser(username, password);
    if (!match) throw new Error("Неверный логин или пароль");
    // псевдо-токен (для демо)
    const token = btoa(`${match.username}:${Date.now()}`);
    _user.value = {
      username: match.username,
      token,
      allowedReports: Array.from(new Set(match.reports || []))
    };
    localStorage.setItem("user", JSON.stringify(_user.value));
  }

  function logout() {
    _user.value = null;
    localStorage.removeItem("user");
  }

  function hasAccess(reportKey) {
    const allow = _user.value?.allowedReports || [];
    return allow.includes(reportKey);
  }

  function getAllowedReports() {
    return _user.value?.allowedReports || [];
  }

  return { user: _user, isAuthenticated, login, logout, hasAccess, getAllowedReports };
}
