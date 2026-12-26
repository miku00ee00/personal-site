import { defineCommand } from "./command.helper";
import { noInput } from "./input.helper";

export const miku = defineCommand({
  name: "miku",
  description: "Say hello to Miku",
  input: noInput(),
  run: () => "∬(˶ᵔᴗᵔ˶)∬  39! ♪",
});
