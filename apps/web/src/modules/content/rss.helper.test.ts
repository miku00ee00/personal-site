import { expect, test } from "bun:test";

import { renderPostFeed } from "./rss.helper";

test("RSS includes every published post in query order with escaped excerpts", () => {
  const posts = Array.from({ length: 25 }, (_, index) => ({
    id: String(index),
    title: `Post ${index}`,
    published_at: "2026-09-16T00:00:00Z",
    excerpt: "A < B",
  }));
  const xml = renderPostFeed(posts, "https://example.org", "A & B");
  expect(xml).toContain("<title>A &amp; B</title>");
  expect(xml.match(/<item>/gu)).toHaveLength(posts.length);
  expect(xml).toContain("<title>Post 24</title>");
  expect(xml.indexOf("Post 0")).toBeLessThan(xml.indexOf("Post 24"));
  expect(xml).toContain("<description>A &amp;lt; B</description>");
  expect(xml).toContain('href="https://example.org/rss.xml"');
});
