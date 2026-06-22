import { cookies } from "next/headers";
import { dbOne } from "./db";
import type { Member } from "./types";

export const SESSION_COOKIE = "session";
export const MEMBER_COOKIE = "member_id";
const SESSION_VALUE = "ok";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

export function getPasscode(): string {
  return process.env.TEAM_PASSCODE ?? "duanju2026";
}

export async function setSessionCookie() {
  const store = await cookies();
  store.set(SESSION_COOKIE, SESSION_VALUE, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: THIRTY_DAYS,
    path: "/",
  });
}

export async function setMemberCookie(memberId: number) {
  const store = await cookies();
  store.set(MEMBER_COOKIE, String(memberId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: THIRTY_DAYS,
    path: "/",
  });
}

export async function clearAuth() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  store.delete(MEMBER_COOKIE);
}

export async function hasSession(): Promise<boolean> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value === SESSION_VALUE;
}

/** 读取当前登录成员（会话有效 + 选过身份 + 成员仍可用）。 */
export async function getCurrentMember(): Promise<Member | null> {
  if (!(await hasSession())) return null;
  const store = await cookies();
  const raw = store.get(MEMBER_COOKIE)?.value;
  if (!raw) return null;
  const id = Number(raw);
  if (!Number.isInteger(id)) return null;
  const member = await dbOne<Member>(
    "SELECT * FROM members WHERE id = ? AND is_active = 1",
    [id]
  );
  return member ?? null;
}

export async function requireOwner(): Promise<Member | null> {
  const member = await getCurrentMember();
  if (!member || member.role !== "owner") return null;
  return member;
}
