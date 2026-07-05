# 短剧进度板

为一支 3~5 人的 AI 短剧团队定制的**极简进度看板**。
负责人建项目、派任务，成员一键提交即完成，所有人在总览页看到一条条实时进度条。

> 设计原则：让负责人一眼看到「整体到哪了、谁卡住了」，让成员一眼看到「我该干什么、干完点哪」。
> 刻意**不做**复杂流程、审核、文件上传、注册——保持简单是这个项目的生命线。

## 技术栈1

- **Next.js 15（App Router）** + React 19 + TypeScript
- **Tailwind CSS v4**
- **libSQL（@libsql/client）** —— 本地用 `file:` 本地库零配置直接跑；生产用 [Turso](https://turso.tech) 云端 libSQL，同一套代码
- **SWR 轮询**（每 12s + 操作后即时刷新）代替 WebSocket
- 团队口令 + httpOnly Cookie 会话（30 天）

## 本地运行

```bash
npm install
npm run dev
# 打开 http://localhost:3000
```

- 默认团队口令：`duanju2026`（在 `.env.local` 的 `TEAM_PASSCODE` 修改）。
- 首次启动会自动建库并种入一名负责人「负责人」。
- 进入流程：输入口令 → 选择身份 → 负责人进「管理」页，成员进「我的任务」页。

## 角色与功能

| 角色 | 能做什么 |
|------|---------|
| 负责人 owner | 建项目、建任务并派单、改派、撤回、删除、标记项目完成/归档、管理成员（增删 / 升降级） |
| 成员 member | 看派给自己的任务、一键「提交」即完成 |

### 页面
- `/` 进入页（口令 → 身份选择，按角色自动跳转）
- `/overview` 进度总览（所有人可见，进度条 + 逾期红点）
- `/me` 我的任务（成员：待办 / 已完成 + 提交）
- `/admin` 管理（负责人：项目 / 成员两个面板）
- `/admin/projects/[id]` 项目详情（任务列表、建任务派单、改派、撤回）

### 关键规则
- **进度 = 该项目 `done` 任务数 / 总任务数**，查询时实时聚合，不落库（避免不一致）。
- 任务 100% 不会自动改项目状态，由负责人手动「标记完成」（避免误判）。
- 成员「提交」即把任务置为 `done` 并记录提交人/时间，无需负责人确认。
- 截止日不能早于今天；逾期未完成任务在总览页对应项目显示红点。
- 删除成员为软删除（`is_active=0`），保留历史任务归属；仍有未完成任务时会拦截，提示先转派。
- 至少保留 1 名负责人，不能把最后一个 owner 降级或删除。

## 上线（Turso + GitHub + Vercel）

本地用 `file:` 本地 SQLite 零配置跑；生产把同一套代码指向 **Turso**（云端 libSQL，serverless 可持久），无需改代码，只配环境变量。

### 1. 建 Turso 数据库

```bash
# 安装 Turso CLI（或用网页控制台 turso.tech）
curl -sSfL https://get.tur.so/install.sh | bash
turso auth signup            # 首次登录/注册
turso db create duanju-board # 建库
turso db show duanju-board --url        # 得到 TURSO_DATABASE_URL（libsql://...）
turso db tokens create duanju-board     # 得到 TURSO_AUTH_TOKEN
```

> 表结构无需手动建：应用首次启动会自动 `CREATE TABLE IF NOT EXISTS` 并种入一名负责人。

### 2. 推到 GitHub

```bash
git init
git add -A
git commit -m "短剧进度板 MVP"
# 在 GitHub 新建一个空仓库后：
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git branch -M main
git push -u origin main
```

> `.gitignore` 已排除 `node_modules`、`.next`、`.env*.local`、本地 `data/*.db`，不会把密钥或本地库传上去。

### 3. 在 Vercel 导入并配置

1. 打开 [vercel.com](https://vercel.com) → **Add New… → Project** → 选刚才的 GitHub 仓库（自动识别为 Next.js）。
2. 展开 **Environment Variables**，加三个（Production + Preview 都勾）：

   | Name | Value |
   |------|-------|
   | `TEAM_PASSCODE` | 你们的团队口令 |
   | `TURSO_DATABASE_URL` | 第 1 步的 `libsql://...` |
   | `TURSO_AUTH_TOKEN` | 第 1 步的 token |

3. 点 **Deploy**。完成后访问分配的 `xxx.vercel.app`。

### 4. 首次使用

打开线上域名 → 输入团队口令 → 选「负责人」（首次自动种入）→ 在 **管理 → 成员** 添加真人，开始建项目派任务。
以后 `git push` 到 main 即自动重新部署。

> 想给线上灌一份演示数据：
> `BASE_URL=https://xxx.vercel.app TEAM_PASSCODE=你的口令 node scripts/seed-demo.mjs`

## 数据模型

```
members  (id, name, role[owner|member], is_active, created_at)
projects (id, name, description, status[active|done|archived], created_at)
tasks    (id, project_id, title, description, assignee_id,
          status[todo|doing|done], due_date, submitted_at, submitted_by, created_at)
```
