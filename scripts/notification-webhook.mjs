import { lookup } from "node:dns/promises";
import { Agent, request as httpsRequest } from "node:https";
import { isIP } from "node:net";
import { Readable } from "node:stream";

// Verify all system DNS answers, then reuse exactly those addresses at connection
// time. Keep the original URL hostname for SNI, certificate checks and Host.
export const previewWebhookTransport = {
  async resolve(host) {
    const answers = await lookup(host, { all: true, verbatim: true });
    return answers.map(({ address }) => address);
  },
  async fetch(request, addresses) {
    const body = await request.text();
    const records = addresses.map(address => ({ address, family: isIP(address) }));
    return new Promise((resolve, reject) => {
      const outgoing = httpsRequest(new URL(request.url), {
        method: request.method,
        headers: Object.fromEntries(request.headers),
        // A proxy would choose the destination IP independently of our DNS check.
        agent: new Agent({ keepAlive: false, proxyEnv: {} }),
        rejectUnauthorized: true,
        signal: request.signal,
        lookup(_name, options, callback) {
          const matches = records.filter(record => !options.family || record.family === options.family);
          if (!matches.length) return callback(new Error("No verified address"));
          if (options.all) callback(null, matches);
          else callback(null, matches[0].address, matches[0].family);
        },
      }, incoming => {
        const status = incoming.statusCode;
        const empty = [204, 205, 304].includes(status);
        if (empty) incoming.resume();
        resolve(new Response(empty ? null : Readable.toWeb(incoming), { status }));
      });
      outgoing.once("error", reject);
      outgoing.end(body);
    });
  },
};
