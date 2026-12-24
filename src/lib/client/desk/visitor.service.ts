export function postOptions(body: unknown) {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export async function recordVisit(path: string) {
  await fetch("/api/desk/visit", postOptions({ path }));
}
