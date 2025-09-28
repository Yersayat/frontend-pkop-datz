import {createRouter, createWebHashHistory} from "vue-router";
import { useAuth } from "../composables/useAuth";
import LoginView from "../views/LoginView.vue";
import ReportsView from "../views/ReportsView.vue";
import ReportFormView from "../views/ReportFormView.vue";

const routes = [
  { path: "/login", name: "login", component: LoginView, meta: { public: true } },
  { path: "/", name: "reports", component: ReportsView },
  { path: "/report/:key", name: "report", component: ReportFormView, props: true }
];

const router = createRouter({
  history: createWebHashHistory(),
  routes
});

router.beforeEach((to) => {
  const { isAuthenticated, hasAccess } = useAuth();

  // доступ только для авторизованных (кроме публичных маршрутов)
  if (!to.meta.public && !isAuthenticated.value) {
    return { name: "login", query: { redirect: to.fullPath } };
  }

  // запрещаем заход на отчёт без доступа
  if (to.name === "report") {
    const key = to.params.key;
    if (!hasAccess(String(key))) {
      return { name: "reports", query: { denied: String(key) } };
    }
  }

  // если уже залогинен и идёт на /login — отправим на список
  if (to.name === "login" && isAuthenticated.value) {
    return { name: "reports" };
  }
});

export default router;
