// UTF-8 安全的演示数据种子（通过 HTTP 走真实接口，中文写在本文件里，不经 shell 传递）
// 用法：先启动 dev 服务器，再 `node scripts/seed-demo.mjs`
const B = process.env.BASE_URL || "http://localhost:3000";
let cookies = {};

function cookieHeader() {
  return Object.entries(cookies)
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
}

async function call(path, method = "GET", body, attempt = 1) {
  const res = await fetch(B + path, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(Object.keys(cookies).length ? { Cookie: cookieHeader() } : {}),
      Connection: "close", // 每请求独立连接，规避 dev 服务器 keep-alive 冷编译丢 body
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  for (const sc of res.headers.getSetCookie?.() ?? []) {
    const [pair] = sc.split(";");
    const idx = pair.indexOf("=");
    cookies[pair.slice(0, idx)] = pair.slice(idx + 1);
  }
  let data = null;
  try {
    data = await res.json();
  } catch {}
  // dev 首次编译路由时偶发 5xx，重试几次即可
  if (res.status >= 500 && attempt < 4) {
    await new Promise((r) => setTimeout(r, 250 * attempt));
    return call(path, method, body, attempt + 1);
  }
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${JSON.stringify(data)}`);
  return data;
}

const asMember = (id) => call("/api/session", "POST", { member_id: id });

async function main() {
  await call("/api/auth", "POST", { passcode: process.env.TEAM_PASSCODE || "duanju2026" });
  await asMember(1); // 负责人

  // 成员
  const a = (await call("/api/members", "POST", { name: "小A" })).id;
  const b = (await call("/api/members", "POST", { name: "小B" })).id;
  const c = (await call("/api/members", "POST", { name: "小C" })).id;

  // 项目
  const p = (
    await call("/api/projects", "POST", {
      name: "《赘婿归来》第3季",
      description: "团队当前主力项目",
    })
  ).id;

  // 任务（负责人派单）
  const mk = (title, assignee_id, due_date) =>
    call("/api/tasks", "POST", { project_id: p, title, assignee_id, due_date }).then((r) => r.id);
  const t1 = await mk("剧本 第1集", a, "2026-06-25");
  const t2 = await mk("剧本 第2集", a, "2026-06-27");
  const t3 = await mk("配音 第1集", b, "2026-06-28");
  const t4 = await mk("剪辑 第1集", c, "2026-06-30");
  await mk("分镜设计", a); // 留作待办

  // 各自提交（切换身份后提交自己的任务）
  await asMember(a);
  await call(`/api/tasks/${t1}/submit`, "POST");
  await call(`/api/tasks/${t2}/submit`, "POST");
  await asMember(b);
  await call(`/api/tasks/${t3}/submit`, "POST");
  await asMember(c);
  await call(`/api/tasks/${t4}/submit`, "POST");

  console.log("✓ 演示数据已写入（小A 完成2 / 小B 完成1 / 小C 完成1 / 待办1）");
}

main().catch((e) => {
  console.error("种子失败：", e.message);
  process.exit(1);
});
