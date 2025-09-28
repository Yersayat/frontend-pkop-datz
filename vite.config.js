// vite.config.js
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    // включите, если нужно тестировать по сети: `npm run dev -- --host`
    // host: true
  }
});
