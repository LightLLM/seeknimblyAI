/**
 * In-memory contact inbox for local mode (no Resend).
 * Lets E2E / unit tests assert the message was actually accepted.
 */

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  company: string;
  message: string;
  created_at: string;
};

const inbox: ContactMessage[] = [];

export function storeContactLocally(input: {
  name: string;
  email: string;
  company: string;
  message: string;
}): ContactMessage {
  const row: ContactMessage = {
    id: `contact_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    name: input.name,
    email: input.email,
    company: input.company,
    message: input.message,
    created_at: new Date().toISOString(),
  };
  inbox.push(row);
  return row;
}

export function listContactLocal(): ContactMessage[] {
  return [...inbox];
}

/** Test-only reset. */
export function __resetContactStoreForTests(): void {
  inbox.length = 0;
}
