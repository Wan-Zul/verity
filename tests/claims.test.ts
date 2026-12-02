// A1: token matching — the same units on both sides, never substrings.
import { describe, it, expect } from "vitest";
import { tokens, numberTokens, tokenSet, unproven } from "@/server/claims";

describe("token matcher", () => {
  it("Java is unproven against JavaScript developer", () => {
    expect(unproven(["java"], tokenSet("JavaScript developer"))).toEqual(["java"]);
  });
  it("4 is unproven against 14 REST endpoints", () => {
    expect(unproven(["4"], tokenSet("14 REST endpoints"))).toEqual(["4"]);
  });
  it("git is unproven against Koperasi Digital Malaysia", () => {
    expect(unproven(["git"], tokenSet("Koperasi Digital Malaysia"))).toEqual(["git"]);
  });
  it("tool. is proven against an internal tool, used daily", () => {
    expect(unproven(tokens("tool."), tokenSet("an internal tool, used daily"))).toEqual([]);
  });
  it("4,000 users is proven against 4000 users", () => {
    expect(unproven(tokens("4,000 users"), tokenSet("4000 users"))).toEqual([]);
  });
  it("Python/Django is proven against Python, Django", () => {
    expect(unproven(tokens("Python/Django"), tokenSet("Python, Django"))).toEqual([]);
  });
  it("c++ is proven against C++ and C#", () => {
    expect(unproven(tokens("C++/C#"), tokenSet("C++ and C#"))).toEqual([]);
  });
});
