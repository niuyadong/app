# 至禾装饰后台管理系统

基于 Vue 3 + Hono + tRPC + Drizzle ORM 的轻量 CMS 后台，用于管理官网内容、案例、合作商、媒体库与发布版本。

## 技术栈

- **前端**：Vue 3（Composition API）+ Vue Router + Element Plus
- **后端 API**：Hono + tRPC + SuperJSON
- **数据库**：MySQL 8 + Drizzle ORM + drizzle-kit
- **构建工具**：Vite 7 + esbuild
- **类型**：TypeScript 5.9

## 快速开始

```bash
# 安装依赖
npm install

# 复制环境变量并填写
 cp .env.example .env
```

`.env` 中至少填写以下字段：

```
APP_ID=your-app-id
APP_SECRET=your-app-secret
DATABASE_URL=mysql://user:password@host:3306/dbname
KIMI_AUTH_URL=https://auth.kimi.com
KIMI_OPEN_URL=https://open.kimi.com
```

```bash
# 开发模式（同时启动前端 Vite 与 Hono dev server）
npm run dev

# 类型检查
npm run check

# 生产构建
npm run build

# 启动生产服务（Linux/macOS）
npm run start

# 启动生产服务（Windows）
npm run start:win
```

## 主要脚本

| 脚本                  | 说明                                                  |
| --------------------- | ----------------------------------------------------- |
| `npm run dev`         | Vite 开发服务器，代理 `/api/*` 到 Hono 后端           |
| `npm run build`       | 构建前端到 `dist/public`，并打包后端为 `dist/boot.js` |
| `npm run start`       | 生产模式启动后端（默认端口 3000）                     |
| `npm run check`       | 运行 `vue-tsc -b` 类型检查                            |
| `npm run format`      | Prettier 格式化                                       |
| `npm run db:push`     | 使用 drizzle-kit 同步数据库结构                       |
| `npm run db:generate` | 生成 Drizzle 迁移文件                                 |
| `npm run db:migrate`  | 执行数据库迁移                                        |

## 项目结构

```
├── api/              # Hono + tRPC 后端
│   ├── boot.ts       # 应用入口
│   ├── router.ts     # tRPC 路由聚合
│   ├── auth-router.ts
│   ├── content-router.ts
│   ├── project-router.ts
│   ├── partner-router.ts
│   ├── media-router.ts
│   ├── init-db.ts    # 启动时建表与种子数据
│   └── queries/      # 数据库查询封装
├── src/              # Vue 前端
│   ├── pages/        # 页面组件
│   ├── components/   # 可复用组件
│   ├── layout/       # 后台布局
│   ├── lib/          # trpc 客户端、上传工具
│   ├── App.vue
│   └── main.ts
├── contracts/        # 前后端共用类型与常量
├── db/               # Drizzle schema 与迁移
│   ├── schema.ts
│   └── migrations/
└── uploads/          # 上传的媒体文件
```

## 默认账号

首次启动时，系统会自动创建本地管理员账号：

- 用户名：`admin`
- 密码：`admin123456`

登录后请尽快在“修改密码”中更换密码。

## 环境变量说明

| 变量             | 说明                               |
| ---------------- | ---------------------------------- |
| `APP_ID`         | 应用 ID，用于会话 JWT 签名         |
| `APP_SECRET`     | 应用密钥，用于会话 JWT 签名        |
| `DATABASE_URL`   | MySQL 连接串                       |
| `KIMI_AUTH_URL`  | 保留字段，保持为合法 URL 即可      |
| `KIMI_OPEN_URL`  | 保留字段，保持为合法 URL 即可      |
| `OWNER_UNION_ID` | 平台保留字段，本地账号登录无需配置 |

## 注意事项

- 生产启动默认监听 `process.env.PORT` 或 `3000`。
- 上传文件默认保存到 `./uploads`，并通过 `/api/uploads/*` 提供静态访问。
- 数据库初始化在 `api/boot.ts` 启动时自动执行，空库会自动导入官网初始内容与默认管理员。
