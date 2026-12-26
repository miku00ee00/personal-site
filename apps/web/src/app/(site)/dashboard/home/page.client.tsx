"use client";

import * as stylex from "@stylexjs/stylex";
import { ExternalLink, RotateCcw, Save } from "lucide-react";

import { PageShell } from "#dashboard/components/page-shell.component";
import type { AudioTrack } from "#modules/audio/audio.schema";
import { type SiteConfig } from "#modules/config";
import { ROUTES } from "#modules/routes/routes.const";
import { Button } from "#site/components/ui/button.component";

import { useHomepageEditor } from "./_components/homepage-editor.hook";
import { editorStyles as styles } from "./_components/homepage-editor.style";
import { PaperField } from "./_components/paper-field.component";
import { ProfileFields } from "./_components/profile-fields.component";
import { RecordEditor } from "./_components/record/editor.component";

export default function HomepageEditor({
  initial,
  assets,
}: Readonly<{
  initial: SiteConfig;
  assets: readonly AudioTrack[];
}>) {
  const editor = useHomepageEditor(initial);
  const site = editor.draft;
  return (
    <PageShell
      title="Homepage"
      actions={
        <div {...stylex.props(styles.toolbar)}>
          <a
            href={ROUTES.HOME}
            target="_blank"
            rel="noreferrer"
            {...stylex.props(styles.link)}
          >
            View homepage <ExternalLink size={13} aria-hidden />
          </a>
          <Button
            onClick={editor.discard}
            disabled={!editor.dirty || editor.busy}
          >
            <RotateCcw size={16} aria-hidden />
            Discard changes
          </Button>
          <Button
            type="submit"
            form="homepage-editor"
            loading={editor.pending}
            disabled={!editor.dirty || editor.busy}
          >
            <Save size={16} aria-hidden />
            Save changes
          </Button>
        </div>
      }
    >
      <form
        id="homepage-editor"
        noValidate
        aria-busy={editor.pending}
        onSubmit={(event) => {
          event.preventDefault();
          editor.save();
        }}
        {...stylex.props(styles.form)}
      >
        <fieldset disabled={editor.pending} {...stylex.props(styles.section)}>
          <legend {...stylex.props(styles.heading)}>Site</legend>
          {(
            [
              ["title", "Site title"],
              ["description", "Site description"],
              ["publicDescription", "Public description"],
            ] as const
          ).map(([key, label]) => (
            <PaperField
              key={key}
              label={label}
              value={site[key]}
              maxLength={4000}
              error={editor.errors[key]}
              onValueChange={(value) =>
                editor.update({ ...site, [key]: value })
              }
            />
          ))}
        </fieldset>
        <fieldset disabled={editor.pending} {...stylex.props(styles.section)}>
          <legend {...stylex.props(styles.heading)}>Profile</legend>
          <ProfileFields
            site={site}
            change={editor.update}
            errors={editor.errors}
          />
        </fieldset>
        <fieldset disabled={editor.pending} {...stylex.props(styles.section)}>
          <legend {...stylex.props(styles.heading)}>Music</legend>
          <RecordEditor assets={assets} library={editor.library} />
        </fieldset>
      </form>
    </PageShell>
  );
}
