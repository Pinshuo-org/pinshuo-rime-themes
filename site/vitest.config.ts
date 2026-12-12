// 编辑器组件测试(React,需要 DOM)。引擎和脚本的测试仍用 node --test(见 package.json 的 test 脚本)。
import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
    // The deploy workflow exports NODE_ENV=production for the build. React's production build has no
    // `act`, which the editor's component tests need, so the tests always run against React's development build.
    env: { NODE_ENV: "test" },
  },
})
