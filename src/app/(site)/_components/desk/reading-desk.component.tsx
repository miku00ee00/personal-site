"use client";
import * as stylex from "@stylexjs/stylex";
import { useAtom } from "jotai";
import type { ReactNode } from "react";

import { lampOff } from "#design/tokens.stylex";
import type {
  DeskConfiguration,
  DeskItemType,
} from "#lib/shared/desk/desk-configuration.schema";

import { useWideDesk } from "../../_hooks/use-wide-desk.hook";
import { CompactHome } from "./compact-home.component";
import { DeskItemFrame } from "./desk-item.component";
import { renderDeskItem } from "./desk-item.registry";
import { lampOnAtom } from "./lamp.atom";
import { desk } from "./reading-desk.style";

const readingOrder = [
  "intro",
  "books",
  "letter",
  "display",
  "record",
  "lamp",
  "coffee",
  "pencil",
] as const satisfies readonly DeskItemType[];

export function ReadingDesk({
  items,
  programs,
}: Readonly<
  DeskConfiguration & {
    programs: Readonly<{ stats: ReactNode; guestbook: ReactNode }>;
  }
>) {
  const [lampOn, setLampOn] = useAtom(lampOnAtom);
  const wide = useWideDesk();
  const intro = items.find((item) => item.type === "intro")?.config;
  const hasLamp = items.some((item) => item.type === "lamp");
  const orderedItems = readingOrder.flatMap((type) =>
    items.filter((item) => item.type === type),
  );
  return (
    <div {...stylex.props(desk.scene, !lampOn && lampOff)}>
      <div {...stylex.props(desk.glow)} aria-hidden="true" />
      <div {...stylex.props(desk.grid)} data-desk-scene>
        {wide !== true && <CompactHome config={intro} hasLamp={hasLamp} />}
        {orderedItems
          .filter((item) => wide !== false || item.type === "lamp")
          .map((item) => (
            <DeskItemFrame key={item.id} item={item}>
              {renderDeskItem(item, {
                ...programs,
                lampOn,
                toggleLamp: () => setLampOn((on) => !on),
              })}
            </DeskItemFrame>
          ))}
      </div>
    </div>
  );
}
