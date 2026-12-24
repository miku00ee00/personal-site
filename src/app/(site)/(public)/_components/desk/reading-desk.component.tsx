"use client";
import * as stylex from "@stylexjs/stylex";
import { useAtom } from "jotai";
import { useState } from "react";

import { lampOnAtom } from "#atoms/desk/lamp.atom";
import type {
  DeskConfiguration,
  DeskItemType,
} from "#lib/shared/desk/desk-configuration.schema";

import { useWideDesk } from "../../_hooks/wide-desk.hook";
import { CompactTerminalButton } from "../display/retro-computer.component";
import { CompactHome } from "./compact-home.component";
import { DeskItemFrame } from "./desk-item.component";
import { renderDeskItem } from "./desk-item.registry";
import { lampOff } from "./lamp.stylex";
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

export function ReadingDesk({ items }: Readonly<DeskConfiguration>) {
  const [lampOn, setLampOn] = useAtom(lampOnAtom);
  const wide = useWideDesk();
  const [powered, setPowered] = useState(false);
  const powerOn = () => setPowered(true);
  const intro = items.find((item) => item.type === "intro")?.config;
  const hasTerminal = items.some((item) => item.type === "display");
  const hasLamp = items.some((item) => item.type === "lamp");
  const orderedItems = readingOrder.flatMap((type) =>
    items.filter((item) => item.type === type),
  );
  return (
    <div {...stylex.props(desk.scene, !lampOn && lampOff)}>
      <div {...stylex.props(desk.glow)} aria-hidden="true" />
      <div {...stylex.props(desk.grid)} data-desk-scene>
        {wide !== true && (
          <CompactHome
            config={intro}
            hasLamp={hasLamp}
            terminalAction={
              hasTerminal && <CompactTerminalButton powerOn={powerOn} />
            }
          />
        )}
        {orderedItems
          .filter(
            (item) =>
              wide !== false || item.type === "lamp" || item.type === "display",
          )
          .map((item) => (
            <DeskItemFrame key={item.id} item={item}>
              {renderDeskItem(item, {
                lampOn,
                terminal: { powered, powerOn },
                toggleLamp: () => setLampOn((on) => !on),
              })}
            </DeskItemFrame>
          ))}
      </div>
    </div>
  );
}
