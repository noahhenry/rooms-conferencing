export function generateLinkCode() {
  return Math.random().toString(36).substring(2, 10).toUpperCase();
}
