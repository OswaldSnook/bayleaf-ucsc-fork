/**
 * Property-based differential tests for IP parsing and rate-limit bucketing
 * (issue #181). The properties are the theorem first proposed for a Lean proof
 * of `bucketKey`, stated instead as fast-check oracles against ipaddr.js, an
 * independent parser. They re-run for free when the code changes.
 *
 *   P1  bucketKey never throws, and returns malformed input unchanged.
 *   P2  address() accepts exactly what ipaddr.js accepts as a strict literal.
 *   P3  well-formed IPv6 a, b: bucketKey(a) === bucketKey(b) iff same /64.
 *   P4  IPv4-mapped IPv6 buckets as its dotted IPv4 address.
 *   P5  no key churn: for well-formed, unmapped addresses the key equals the
 *       previous implementation's, so existing KV counters keep their names.
 *   P6  campusAddressStatus agrees with ipaddr.js CIDR matching.
 */
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import fc from 'fast-check';
import ipaddr from 'ipaddr.js';
import campusNetworks from '../src/utils/campus-networks.json' with { type: 'json' };

const bundle = await build({
  stdin: {
    contents: "export { bucketKey } from './src/utils/ip'; export { address, campusAddressStatus } from './src/utils/ipRanges.js';",
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, format: 'esm', platform: 'neutral',
});
const { bucketKey, address, campusAddressStatus } = await import(
  `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`
);

const RUNS = Number(process.env.FC_RUNS ?? 2000);
const opts = { numRuns: RUNS };

// The pre-#181 implementation, kept verbatim as the P5 reference.
function legacyBucketKey(ip) {
  if (!ip.includes(':')) return ip;
  const doubleColonIndex = ip.indexOf('::');
  let parts;
  if (doubleColonIndex !== -1) {
    const before = ip.slice(0, doubleColonIndex).split(':').filter(p => p !== '');
    const after = ip.slice(doubleColonIndex + 2).split(':').filter(p => p !== '');
    const missing = 8 - before.length - after.length;
    parts = [...before, ...Array(missing).fill('0'), ...after];
  } else {
    parts = ip.split(':');
  }
  if (parts.length < 4) return ip;
  return parts.slice(0, 4).map(p => parseInt(p || '0', 16).toString(16)).join(':');
}

// Strict reference: four-part decimal IPv4 without leading zeros, or IPv6
// without a zone ID. ipaddr.js accepts legacy IPv4 shorthands we reject.
function referenceValid(ip) {
  if (!ip.includes(':')) {
    return ipaddr.IPv4.isValidFourPartDecimal(ip) && ip.split('.').every(p => p === '0' || !p.startsWith('0'));
  }
  if (ip.includes('%') || !ipaddr.IPv6.isValid(ip)) return false;
  // Embedded IPv4 tails follow the same strict decimal rule.
  const tail = ip.slice(ip.lastIndexOf(':') + 1);
  return !tail.includes('.') || referenceValid(tail);
}

const hextet = fc.integer({ min: 0, max: 0xffff });
const bytes = fc.array(hextet, { minLength: 8, maxLength: 8 });
// Spell one address several legitimate ways.
const spell = (parts, style) => {
  const addr = new ipaddr.IPv6(parts);
  const s = style === 0 ? addr.toString() : style === 1 ? addr.toNormalizedString() : addr.toFixedLengthString();
  return style === 3 ? addr.toString().toUpperCase() : s;
};
const style = fc.integer({ min: 0, max: 3 });
const ipv6 = fc.tuple(bytes, style).map(([p, s]) => spell(p, s));
const notMapped = bytes.filter(p => !(p.slice(0, 5).every(h => h === 0) && p[5] === 0xffff));
// Near-miss strings: valid addresses with one character mutated or doubled.
const nearMiss = fc.tuple(fc.oneof(ipv6, fc.ipV4(), fc.ipV4Extended()), fc.nat(), fc.constantFrom(':', '::', '.', 'g', '', '0', '%eth0', ' '))
  .map(([s, i, c]) => { const k = i % (s.length + 1); return s.slice(0, k) + c + s.slice(k + (c === '' ? 1 : 0)); });

// Issue #181 regression table.
for (const [input, expected] of [
  ['1:2:3:4:5:6:7:8::9', '1:2:3:4:5:6:7:8::9'],
  ['::ffff:192.0.2.1', '192.0.2.1'],
  ['::ffff:198.51.100.9', '198.51.100.9'],
  ['::ffff:c000:201', '192.0.2.1'],
  ['zz::1', 'zz::1'],
  ['1::2::3', '1::2::3'],
  ['2001:DB8::1', '2001:db8:0:0'],
  ['2607:f5f0:0:0:abcd::1', '2607:f5f0:0:0'],
  ['203.0.113.7', '203.0.113.7'],
  ['', ''],
]) assert.equal(bucketKey(input), expected, `bucketKey(${JSON.stringify(input)})`);

// P1
fc.assert(fc.property(fc.oneof(fc.string(), fc.string({ unit: 'binary' }), nearMiss), s => {
  const key = bucketKey(s);
  if (address(s) === null) assert.equal(key, s);
}), opts);

// P2
fc.assert(fc.property(fc.oneof(nearMiss, ipv6, fc.ipV4(), fc.ipV4Extended(), fc.string()), s => {
  assert.equal(address(s) !== null, referenceValid(s), JSON.stringify(s));
}), opts);

// P3: pairs that share a /64 by construction, and independent pairs.
const sameSlash64 = fc.tuple(notMapped, bytes, style, style)
  .map(([a, low, sa, sb]) => [spell(a, sa), spell([...a.slice(0, 4), ...low.slice(4)], sb)]);
fc.assert(fc.property(fc.oneof(sameSlash64, fc.tuple(ipv6, ipv6)), ([a, b]) => {
  const pa = ipaddr.IPv6.parse(a), pb = ipaddr.IPv6.parse(b);
  if (pa.isIPv4MappedAddress() || pb.isIPv4MappedAddress()) return;
  const same = pa.match(pb, 64);
  assert.equal(bucketKey(a) === bucketKey(b), same, `${a} vs ${b}`);
}), opts);

// P4
fc.assert(fc.property(fc.ipV4(), fc.boolean(), (v4, hex) => {
  const mapped = hex ? ipaddr.IPv4.parse(v4).toIPv4MappedAddress().toString() : `::ffff:${v4}`;
  assert.equal(bucketKey(mapped), bucketKey(v4));
  assert.equal(bucketKey(mapped), v4);
}), opts);

// P5
fc.assert(fc.property(fc.tuple(notMapped, style), ([p, s]) => {
  const ip = spell(p, s);
  assert.equal(bucketKey(ip), legacyBucketKey(ip), ip);
}), opts);

// P6: addresses drawn near the campus ranges, plus anywhere.
const ranges = campusNetworks.map(c => ipaddr.parseCIDR(c));
const near = fc.tuple(fc.nat({ max: ranges.length - 1 }), fc.array(fc.integer({ min: 0, max: 255 }), { minLength: 16, maxLength: 16 }), fc.nat({ max: 8 }))
  .map(([i, rnd, slack]) => {
    const [base, len] = ranges[i];
    const b = base.toByteArray(), keep = Math.max(0, len - slack);
    const out = b.map((x, j) => {
      const lo = Math.max(0, Math.min(8, keep - j * 8));
      const mask = (0xff << (8 - lo)) & 0xff;
      return (x & mask) | (rnd[j] & ~mask & 0xff);
    });
    return ipaddr.fromByteArray(out).toString();
  });
fc.assert(fc.property(fc.oneof(near, fc.ipV4(), ipv6), ip => {
  const parsed = ipaddr.parse(ip);
  const expected = ranges.some(([base, len]) => base.kind() === parsed.kind() && parsed.match(base, len));
  assert.equal(campusAddressStatus(ip), expected, ip);
}), opts);

console.log(`test-ip: regression table + P1-P6 passed (${RUNS} runs each)`);
