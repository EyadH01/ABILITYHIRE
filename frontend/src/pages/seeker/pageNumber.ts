export function readPage(parameters: URLSearchParams) {
  return Math.max(Number.parseInt(parameters.get("page") ?? "", 10) || 1, 1);
}

export function withPage(parameters: URLSearchParams, page: number) {
  const next = new URLSearchParams(parameters);
  if (page > 1) next.set("page", String(page));
  else next.delete("page");
  return next;
}
