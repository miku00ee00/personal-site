import { shuffle } from "es-toolkit";
import { useEffect, useState } from "react";

const greetings = [
  "你好",
  "Bonjour",
  "Ciao",
  "Hola",
  "こんにちは",
  "Hallo",
  "Ciallo~",
];

const firstWordDelay = 350;
const wordDuration = 150;
export const greetingDuration =
  firstWordDelay + greetings.length * wordDuration;

export const Greeting = () => {
  const [word, setWord] = useState("Hello");
  useEffect(() => {
    const timers = shuffle(greetings).map((greeting, index) =>
      setTimeout(
        () => setWord(greeting),
        firstWordDelay + index * wordDuration,
      ),
    );
    return () => timers.forEach(clearTimeout);
  }, []);
  return word;
};
