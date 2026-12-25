import type { Thing, WithContext } from "schema-dts";

export const JsonLd = ({ data }: Readonly<{ data: WithContext<Thing> }>) => (
  <script
    type="application/ld+json"
    dangerouslySetInnerHTML={{
      __html: JSON.stringify(data).replaceAll("<", "\\u003c"),
    }}
  />
);
