import { describe, it, expect } from "vitest";
import { isPrivateAddress } from "@/server/safe-fetch";

describe("isPrivateAddress", () => {
  it.each([
    "127.0.0.1", // loopback
    "10.1.2.3", // 10/8
    "172.20.0.1", // 172.16/12
    "192.168.1.1", // 192.168/16
    "169.254.169.254", // link-local + cloud metadata
    "0.0.0.0", // unspecified
    "100.64.0.1", // CGNAT 100.64/10
    "::1", // IPv6 loopback
    "::", // IPv6 unspecified
    "::ffff:127.0.0.1", // IPv4-mapped loopback
    "::ffff:169.254.169.254", // IPv4-mapped metadata
    "::ffff:7f00:1", // IPv4-mapped loopback, hex form (= 127.0.0.1)
    "::ffff:a9fe:a9fe", // IPv4-mapped metadata, hex form (= 169.254.169.254)
    "64:ff9b::7f00:1", // NAT64 of 127.0.0.1
    "224.0.0.1", // multicast
    "239.255.255.254", // multicast (top of 224/4)
    "240.0.0.1", // reserved
    "255.255.255.255", // broadcast
    "fd00::1", // fc00::/7 unique-local
    "fe80::1", // link-local
  ])("%s is private", (ip) => {
    expect(isPrivateAddress(ip)).toBe(true);
  });

  it.each([
    "8.8.8.8",
    "1.1.1.1",
    "2606:4700::1111",
    "172.32.0.1", // just outside 172.16/12
    "100.128.0.1", // just outside CGNAT
    "11.0.0.1", // just outside 10/8
  ])("%s is public", (ip) => {
    expect(isPrivateAddress(ip)).toBe(false);
  });

  it("treats non-IP strings as private (unsafe)", () => {
    expect(isPrivateAddress("not-an-ip")).toBe(true);
  });
});
