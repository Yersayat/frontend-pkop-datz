// ДЕМО-КОНФИГ ПОЛЬЗОВАТЕЛЕЙ (клиентская часть)
// В проде замените на серверную аутентификацию/авторизацию.
export const USERS = [
  {
    username: "admin",
    password: "`12qwe",
    // имеет доступ ко всем (пример)
    reports: ["crude-supply-daily",  "stocks-closing-daily", "processing-monthly","units-utilization-daily", "products-passport-daily", "names-by-period-daily" ]
  },
  {
    username: "ainergaliyeva",
    password: "123456",
    // поставка сырья
    reports: ["crude-supply-daily", "processing-monthly"]
  },
  {
    username: "ezinovieva",
    password: "123456",
    // Остатки нефтепродуктов
    reports: ["stocks-closing-daily"]
  },
  {
    username: "dispatcher",
    password: "123456",
    // Сведения о работе тех.установок, Анализы по нефтепродуктам
    reports: ["units-utilization-daily", "lab-analysis"]
  },
  {
    username: "tburtubayeva",
    password: "123456",
    // Наличие ресурсов паспортной продукции
    reports: ["product-passport-resources"]
  },
  {
    username: "spiral",
    password: "123456",
    // Среднесуточная выроботка НП
    reports: ["production-avg-daily"]
  }


];

// утилита: найти пользователя по логину/паролю
export function findUser(username, password) {
  return USERS.find(
    (u) => u.username === String(username).trim() && u.password === String(password)
  );
}
