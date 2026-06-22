export const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) {
    const err = new Error("请求失败") as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return res.json();
};

export async function api(
  url: string,
  method: string,
  body?: unknown
): Promise<{ ok: boolean; status: number; data: any }> {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    /* 可能没有 body */
  }
  return { ok: res.ok, status: res.status, data };
}

// 后端错误码 → 中文提示
export const ERROR_TEXT: Record<string, string> = {
  INVALID_PASSCODE: "团队口令不正确",
  NO_SESSION: "请先输入团队口令",
  INVALID_MEMBER: "身份无效，请重新选择",
  INVALID_NAME: "名字需为 1~12 个字符",
  NAME_EXISTS: "名字已存在",
  LAST_OWNER: "至少保留 1 名负责人",
  HAS_PENDING_TASKS: "该成员仍有未完成任务，请先转派",
  INVALID_PROJECT: "项目无效",
  INVALID_TITLE: "请填写任务标题（1~40 字）",
  INVALID_ASSIGNEE: "请指定执行人",
  DUE_IN_PAST: "截止日不能早于今天",
  DESC_TOO_LONG: "说明过长",
  FORBIDDEN: "没有权限",
  ALREADY_DONE: "任务已是完成状态",
  NOT_FOUND: "对象不存在",
};

export function errText(code?: string, fallback = "操作失败，请重试") {
  if (code && ERROR_TEXT[code]) return ERROR_TEXT[code];
  return fallback;
}
