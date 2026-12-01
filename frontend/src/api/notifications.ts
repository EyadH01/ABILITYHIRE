import { request } from "./client";

export async function getUnreadCount() {
  const { unread_count } = await request<{ unread_count: number }>("/notifications/count");
  return unread_count;
}
