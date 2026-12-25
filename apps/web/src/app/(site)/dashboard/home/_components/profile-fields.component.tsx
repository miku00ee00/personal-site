import type { SiteConfig } from "#lib/shared/config";
import { SocialIcon } from "#site/components/ui/social-icon.component";

import { PaperField } from "./paper-field.component";

const socialFields = [
  { kind: "github", label: "GitHub URL" },
  { kind: "email", label: "Email link (mailto:you@example.com)" },
  { kind: "x", label: "X URL" },
  { kind: "bilibili", label: "Bilibili URL" },
] as const;

export function ProfileFields({
  site,
  change,
  errors,
}: Readonly<{
  site: SiteConfig;
  change: (value: SiteConfig) => void;
  errors: Readonly<Record<string, string>>;
}>) {
  return (
    <>
      {(
        [
          ["name", "Personal name"],
          ["greeting", "Greeting"],
          ["role", "Role"],
          ["introduction", "Introduction"],
        ] as const
      ).map(([key, label]) => (
        <PaperField
          key={key}
          label={label}
          value={site[key]}
          onValueChange={(value) => change({ ...site, [key]: value })}
          multiline={key === "introduction"}
          maxLength={4000}
          error={errors[key]}
        />
      ))}
      {socialFields.map(({ kind, label }) => (
        <PaperField
          key={kind}
          label={label}
          icon={<SocialIcon kind={kind} size={16} />}
          value={site.links[kind] ?? ""}
          maxLength={2048}
          error={errors[`links.${kind}`]}
          onValueChange={(value) =>
            change({
              ...site,
              links: { ...site.links, [kind]: value || null },
            })
          }
        />
      ))}
    </>
  );
}
