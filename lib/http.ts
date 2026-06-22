// 防御式读取 JSON body：空 body / 畸形 JSON 一律当作空对象，避免抛错变成 500。
export async function readBody<T = Record<string, unknown>>(
  req: Request
): Promise<T> {
  try {
    const text = await req.text();
    return text ? (JSON.parse(text) as T) : ({} as T);
  } catch {
    return {} as T;
  }
}
