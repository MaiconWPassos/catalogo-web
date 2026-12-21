import dns from "node:dns";
import { Agent, fetch as undiciFetch, type RequestInit as UndiciRequestInit } from "undici";

const localhostAgent = new Agent({
  connect: {
    lookup(hostname, options, callback) {
      if (!String(hostname).endsWith(".localhost")) {
        dns.lookup(hostname, options, callback);
        return;
      }
      if (options.all) {
        callback(null, [{ address: "127.0.0.1", family: 4 }]);
        return;
      }
      callback(null, "127.0.0.1", 4);
    },
  },
});

export function serverFetch(url: string, init?: UndiciRequestInit) {
  const hostname = new URL(url).hostname;
  if (!hostname.endsWith(".localhost")) return fetch(url, init as RequestInit);
  return undiciFetch(url, { ...init, dispatcher: localhostAgent });
}
