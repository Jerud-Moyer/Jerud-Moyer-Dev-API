// The mail endpoint is public, so the recipient must never come from the
// request: otherwise anyone can use our Gmail account to email anyone. Instead
// each site sends its `clientName` and the recipient is looked up here.
//
// MAIL_CLIENTS   JSON, keyed by the clientName each site's contact form sends:
//   {"example.com":{"to":"owner@example.com","origins":["https://example.com","https://www.example.com"]}}

export interface MailClient {
  to: string;
  origins: string[];
}

const isMailClient = (value: any): value is MailClient =>
  typeof value?.to === 'string' && value.to.length > 0
  && Array.isArray(value.origins)
  && value.origins.every((origin: unknown) => typeof origin === 'string');

// Anything missing or malformed is dropped, so bad config blocks mail rather
// than opening the endpoint up.
const loadClients = (): Map<string, MailClient> => {
  const clients = new Map<string, MailClient>();
  try {
    const parsed = JSON.parse(process.env.MAIL_CLIENTS || '{}');
    for(const [name, client] of Object.entries(parsed ?? {})) {
      if(isMailClient(client)) clients.set(name, client);
      else console.error(`MAIL_CLIENTS: ignoring invalid entry "${name}"`);
    }
  } catch {
    console.error('MAIL_CLIENTS is not valid JSON');
  }
  if(!clients.size) console.error('MAIL_CLIENTS has no clients: all contact form mail will be rejected');
  return clients;
};

const clients = loadClients();

// The Origin header is set by browsers and can't be changed by page scripts, but
// a bot outside a browser can fake it. It filters out casual abuse; the fixed
// recipient and the rate limit are what contain the rest.
export const findMailClient = (clientName: unknown, origin?: string): MailClient | undefined => {
  if(typeof clientName !== 'string' || !origin) return undefined;
  const client = clients.get(clientName);
  return client?.origins.includes(origin) ? client : undefined;
};
