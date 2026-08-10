import { describe, expect, it } from "vitest";
import { cleanupCompletedQuery, inferUrlParameters } from "../src/modules/requests/url-parameters";

describe("URL parameter inference", () => {
  it("finds path and query parameters while preserving existing definitions", () => {
    const result = inferUrlParameters(
      "https://example.test/items/{itemId}?limit=10&active={{isActive}}",
      [{ name: "itemId", required: true, active: true, value: "42" }],
      [],
    );

    expect(result.path).toBe("https://example.test/items/{itemId}");
    expect(result.pathParameters).toEqual([
      { name: "itemId", required: true, active: true, value: "42" },
    ]);
    expect(result.queryParameters).toEqual([
      { name: "limit", required: false, active: true, value: "10" },
      { name: "active", required: false, active: true, value: "{{isActive}}" },
    ]);
  });

  it("ignores empty query names and double-brace variables as path parameters", () => {
    const result = inferUrlParameters("{{baseUrl}}/items/{{itemId}}?=ignored&limit=");

    expect(result.pathParameters).toEqual([]);
    expect(result.queryParameters).toEqual([
      { name: "limit", required: false, active: true, value: "" },
    ]);
  });

  it("updates one query row while the name is being typed", () => {
    expect(inferUrlParameters("https://example.test/items?h").queryParameters).toEqual([
      { name: "h", required: false, active: true, value: "" },
    ]);
    expect(inferUrlParameters("https://example.test/items?he", [
      ],
      [{ name: "h", required: false, active: true, value: "" }],
    ).queryParameters).toEqual([
      { name: "he", required: false, active: true, value: "" },
    ]);
  });

  it("creates one row when the query name reaches its equals delimiter", () => {
    expect(inferUrlParameters("https://example.test/items?hello=").queryParameters).toEqual([
      { name: "hello", required: false, active: true, value: "" },
    ]);
  });

  it("updates the value of an existing query row while typing", () => {
    expect(inferUrlParameters(
      "https://example.test/items?hello=world",
      [],
      [{ name: "hello", required: false, active: true, value: "" }],
    ).queryParameters).toEqual([
      { name: "hello", required: false, active: true, value: "world" },
    ]);
  });

  it("updates one query row while its value is being typed", () => {
    const afterEquals = inferUrlParameters(
      "https://example.test/items?hello=",
    ).queryParameters;
    const afterFirstCharacter = inferUrlParameters(
      "https://example.test/items?hello=h",
      [],
      afterEquals,
    ).queryParameters;

    expect(inferUrlParameters(
      "https://example.test/items?hello=he",
      [],
      afterFirstCharacter,
    ).queryParameters).toEqual([
      { name: "hello", required: false, active: true, value: "he" },
    ]);
  });

  it("keeps the next query name in one temporary row after a completed query", () => {
    const afterFirstQuery = inferUrlParameters(
      "https://example.test/items?hello=world",
    ).queryParameters;
    const afterN = inferUrlParameters(
      "https://example.test/items?n",
      [],
      afterFirstQuery,
    ).queryParameters;

    expect(inferUrlParameters(
      "https://example.test/items?ne",
      [],
      afterN,
    ).queryParameters).toEqual([
      { name: "hello", required: false, active: true, value: "world" },
      { name: "ne", required: false, active: true, value: "" },
    ]);
  });

  it("does not reuse a completed query row when a later name reaches the same value", () => {
    const existingParameters = [
      { name: "test", required: false, active: true, value: "first" },
      { name: "tes", required: false, active: true, value: "" },
    ];

    expect(inferUrlParameters(
      "https://example.test/items?test",
      [],
      existingParameters,
    ).queryParameters).toEqual([
      { name: "test", required: false, active: true, value: "first" },
      { name: "test", required: false, active: true, value: "" },
    ]);
  });

  it("edits the row represented by the previous URL instead of creating another row", () => {
    expect(inferUrlParameters(
      "https://example.test/items?renamed=world",
      [],
      [{ name: "original", required: false, active: true, value: "world" }],
      "https://example.test/items?original=world",
    ).queryParameters).toEqual([
      { name: "renamed", required: false, active: true, value: "world" },
    ]);
  });

  it("does not rename a moved empty-value row when starting a new URL parameter", () => {
    expect(inferUrlParameters(
      "https://example.test/items?tes",
      [],
      [{ name: "test", required: false, active: true, value: "" }],
      "https://example.test/items?",
    ).queryParameters).toEqual([
      { name: "test", required: false, active: true, value: "" },
      { name: "tes", required: false, active: true, value: "" },
    ]);
  });

  it("keeps a new parameter separate when its name extends a moved parameter", () => {
    const afterA = inferUrlParameters(
      "https://example.test/items?a",
      [],
      [{ name: "asdf", required: false, active: true, value: "" }],
      "https://example.test/items",
    ).queryParameters;
    const afterAs = inferUrlParameters(
      "https://example.test/items?as",
      [],
      afterA,
      "https://example.test/items?a",
      [1],
    ).queryParameters;
    const afterAsd = inferUrlParameters(
      "https://example.test/items?asd",
      [],
      afterAs,
      "https://example.test/items?as",
      [1],
    ).queryParameters;

    expect(afterAsd).toEqual([
      { name: "asdf", required: false, active: true, value: "" },
      { name: "asd", required: false, active: true, value: "" },
    ]);
  });

  it("updates an in-progress path parameter instead of creating rows per character", () => {
    const result = inferUrlParameters(
      "https://example.test/items/{hello}",
      [{ name: "h", required: true, active: true, value: "" }],
    );

    expect(result.pathParameters).toEqual([
      { name: "hello", required: true, active: true, value: "" },
    ]);
  });

  it("keeps a new path parameter separate when its name shares a prefix", () => {
    const afterFirst = inferUrlParameters(
      "https://example.test/items/{asdf}",
    ).pathParameters;
    const afterSecond = inferUrlParameters(
      "https://example.test/items/{asdf}/{ayxc}",
      afterFirst,
      [],
      "https://example.test/items/{asdf}",
      [],
      [1],
    ).pathParameters;

    expect(afterSecond).toEqual([
      { name: "asdf", required: true, active: true, value: "" },
      { name: "ayxc", required: true, active: true, value: "" },
    ]);
  });

  it("does not reuse the previous path row while a second placeholder is being typed", () => {
    expect(inferUrlParameters(
      "https://example.test/items/{asdf}/{a}",
      [{ name: "asdf", required: true, active: true, value: "" }],
      [],
      "https://example.test/items/{asdf}",
      [0],
    ).pathParameters).toEqual([
      { name: "asdf", required: true, active: true, value: "" },
      { name: "a", required: true, active: true, value: "" },
    ]);
  });

  it("removes completed query segments while preserving an unfinished segment", () => {
    expect(cleanupCompletedQuery("https://example.test/items?hello=world&")).toBe(
      "https://example.test/items?",
    );
    expect(cleanupCompletedQuery("https://example.test/items?hello=world&next")).toBe(
      "https://example.test/items?next",
    );
  });
});
