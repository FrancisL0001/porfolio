import { apiRequest } from "../data/client";
import { asArray, asNumber, asRecord, asString } from "../data/validate";

export interface AdminMessage {
  id: number;
  name: string;
  email: string;
  body: string;
  read: boolean;
  createdAt: string;
}

function parseMessage(value: unknown): AdminMessage {
  const r = asRecord(value, "message");
  if (typeof r.read !== "boolean") throw new TypeError("read must be a boolean");
  return {
    id: asNumber(r.id, "id"),
    name: asString(r.name, "name"),
    email: asString(r.email, "email"),
    body: asString(r.body, "body"),
    read: r.read,
    createdAt: asString(r.created_at, "created_at"),
  };
}

export function listMessages(signal?: AbortSignal): Promise<AdminMessage[]> {
  return apiRequest("/lfs/messages", (data) => asArray(data, "messages").map(parseMessage), { signal });
}

export function setMessageRead(id: number, read: boolean): Promise<AdminMessage> {
  return apiRequest(`/lfs/messages/${id}`, parseMessage, { method: "PATCH", body: { read } });
}

export function deleteMessage(id: number): Promise<void> {
  return apiRequest(`/lfs/messages/${id}`, () => undefined, { method: "DELETE" });
}
