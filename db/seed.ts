/**
 * 种子数据导入脚本（幂等，可重复执行）。
 * 执行前需先安装 tsx：npm i -D tsx
 * 然后运行：npx tsx db/seed.ts
 */
import { seedAll } from "../api/init-db";

seedAll()
  .then(() => {
    console.log("Seed 完成");
    process.exit(0);
  })
  .catch(err => {
    console.error("Seed 失败:", err);
    process.exit(1);
  });
