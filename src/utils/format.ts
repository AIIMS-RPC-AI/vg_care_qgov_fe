/** "04 Dec 2026, 10:32" in the user's language. */
export function formatDateTime(value: string, locale: string): string {
  return new Date(value).toLocaleString(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function personName(user: {
  first_name: string;
  last_name: string;
  username: string;
}): string {
  return `${user.first_name} ${user.last_name}`.trim() || user.username;
}
