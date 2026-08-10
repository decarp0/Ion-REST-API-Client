import { describe, expect, it } from "vitest";
import { CookieJar } from "../src/modules/cookies/jar";

describe("CookieJar", () => {
  it("stores and matches response cookies by domain and path", () => {
    const jar = new CookieJar();
    jar.setFromResponse("https://api.example.test/auth/login", [
      "session=abc; Path=/; HttpOnly",
      "admin=yes; Path=/admin",
    ]);

    expect(jar.headerForRequest("https://api.example.test/users")).toBe("session=abc");
    expect(jar.headerForRequest("https://api.example.test/admin/users")).toBe("session=abc; admin=yes");
  });

  it("replaces cookies and excludes secure cookies from HTTP", () => {
    const jar = new CookieJar();
    jar.setFromResponse("https://api.example.test/", ["token=one; Path=/; Secure"]);
    jar.setFromResponse("https://api.example.test/", ["token=two; Path=/; Secure"]);

    expect(jar.headerForRequest("http://api.example.test/")).toBe("");
    expect(jar.headerForRequest("https://api.example.test/")).toBe("token=two");
  });
});
