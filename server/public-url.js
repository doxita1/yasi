import { bytesLimited, fail } from "./api-shared.js";

// URL canonicalizes IPv4 shorthand and numeric hosts before this check.
function publicAddress(input) {
  if (typeof input !== "string" || !/^[a-f0-9:.]+$/i.test(input)) return false;
  let host;
  try {
    host = new URL(input.includes(":") ? "https://[" + input + "]" : "https://" + input).hostname;
  } catch {
    return false;
  }
  if (host.startsWith("[")) {
    // Only global unicast. Exclude transition/tunnel, documentation and special-purpose ranges.
    const [first, second = "0"] = host.slice(1, -1).split(":");
    const group = parseInt(second || "0", 16);
    return /^[23][a-f0-9]{3}$/.test(first) &&
      !(first === "2001" && (group < 0x200 || group === 0xdb8)) &&
      first !== "2002" && !(first === "3fff" && group < 0x1000);
  }
  if (!/^\d+\.\d+\.\d+\.\d+$/.test(host)) return false;
  const [a, b, c] = host.split(".").map(Number);
  return a !== 0 && a !== 10 && a !== 127 && a < 224 &&
    !(a === 100 && b >= 64 && b < 128) && !(a === 169 && b === 254) &&
    !(a === 172 && b >= 16 && b < 32) && !(a === 192 && b === 168) &&
    !(a === 192 && b === 0 && (c === 0 || c === 2)) &&
    !(a === 192 && b === 88 && c === 99) && !(a === 198 && (b === 18 || b === 19)) &&
    !(a === 198 && b === 51 && c === 100) && !(a === 203 && b === 0 && c === 113) &&
    host !== "168.63.129.16";
}

async function publicDns(host) {
  // The resolver receives only the hostname. Paths and query strings can contain credentials.
  const replies = await Promise.all(["A", "AAAA"].map(async (type) => {
    const url = new URL("https://cloudflare-dns.com/dns-query");
    url.search = new URLSearchParams({ name: host, type });
    const response = await fetch(new Request(url, {
      headers: { Accept: "application/dns-json" }, redirect: "manual", signal: AbortSignal.timeout(5000),
    }));
    if (!response.ok) throw Error("dns");
    const data = JSON.parse(new TextDecoder().decode(await bytesLimited(response, 65536)));
    if (data.Status !== 0 || data.TC) throw Error("dns");
    return (data.Answer || []).filter(row => row.type === 1 || row.type === 28).map(row => row.data);
  }));
  return replies.flat();
}

export async function checkedPublicUrl(value, transport, errors) {
  const rejectTarget = () => fail(400, errors.invalidCode, { message: errors.invalidMessage });
  if (typeof value !== "string" || value.length > 4096 || !/^https:\/\//i.test(value) ||
      /[\s\\\x00-\x1f\x7f]/.test(value)) rejectTarget();
  let url;
  try { url = new URL(value); } catch { rejectTarget(); }
  if (url.protocol !== "https:" || url.username || url.password || url.hash) rejectTarget();
  const host = url.hostname.replace(/\.$/, "");
  let addresses;
  if (host.startsWith("[") || /^\d+(\.\d+){3}$/.test(host)) {
    addresses = [host.replace(/^\[|\]$/g, "")];
  } else {
    if (!host.includes(".") || !host.split(".").every(label => /^[a-z0-9](?:[-a-z0-9]{0,61}[a-z0-9])?$/.test(label)) ||
        /\.(?:localhost|local|internal|lan|home|localdomain|onion|test|invalid|arpa)$/.test(host)) rejectTarget();
    try { addresses = await (transport?.resolve || publicDns)(host); }
    catch { fail(400, errors.dnsCode, { message: errors.dnsMessage }); }
  }
  if (!Array.isArray(addresses) || !addresses.length || !addresses.every(publicAddress)) rejectTarget();
  return { url, addresses };
}
