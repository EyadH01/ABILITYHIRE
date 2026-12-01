function safeReturnPath(value: string | null) {
  return value && /^\/(?![/\\])/.test(value) ? value : null;
}

export function destinationAfterSignIn(returnPath: string | null) {
  return safeReturnPath(returnPath) ?? "/dashboard";
}
