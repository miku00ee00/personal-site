import { CONFIG_KEYS, configsSchema } from "#modules/config";
import type { CmsBlock } from "#modules/content/blocknote.schema";
import { type PostInput, postSaveSchema } from "#modules/content/post.schema";
import {
  type ThoughtInput,
  thoughtSaveSchema,
} from "#modules/content/thought.schema";

export type Dataset = "init" | "dev";
type PublicUrl = (key: string) => string;

const heading = (content: string, level: 1 | 2 | 3 = 2): CmsBlock => ({
  type: "heading",
  props: { level },
  content,
});
const paragraph = (content: string): CmsBlock => ({
  type: "paragraph",
  content,
});
const id = (family: number, n: number) =>
  `f${family}000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const post = (
  n: number,
  published_at: string,
  title: string,
  body: CmsBlock[],
  status: PostInput["status"] = "show",
): PostInput => ({
  id: n === 1 ? "81b3c675-2b76-4a94-b83a-7b768997e046" : id(1, n),
  published_at,
  status,
  content: [heading(title, 1), ...body],
});
const thought = (
  n: number,
  published_at: string,
  body: string | CmsBlock[],
  status: ThoughtInput["status"] = "show",
): ThoughtInput => ({
  id: n === 1 ? "9e31da1e-723a-4e08-9801-7abd5eea8055" : id(2, n),
  published_at,
  status,
  content: typeof body === "string" ? [paragraph(body)] : body,
});

const welcome: CmsBlock[] = [
  paragraph(
    "Write in blocks, keep the original language, and share when ready.",
  ),
  { type: "bulletListItem", content: "Keep things simple." },
];
const initialPosts = [
  post(1, "2026-09-13T09:00:00Z", "Welcome to the new editor", welcome),
  post(2, "2026-09-12T12:00:00Z", "A short tour of the desk", [
    paragraph(
      "Try the lamp first. Open a letter, read for a minute, then come back. The desk will still be lit the way you left it.",
    ),
    heading("A shelf for slow reading"),
    paragraph(
      "Posts are filed by year. Thoughts are closer to the slips of paper I tuck inside books, with the newest on top.",
    ),
    heading("Something to listen to"),
    paragraph(
      "Choose a recording on the player and follow a link to a story. You can keep listening while you read.",
    ),
  ]),
  post(3, "2026-09-10T16:35:00Z", "Reading the site from a prompt", [
    paragraph(
      "The little terminal has its own way into the archive. A post looks like a file there, and a folder holds a whole year of rainy afternoons.",
    ),
    heading("Find the way in"),
    paragraph(
      "Open the terminal and press the colon key for a shell. Try these commands one at a time.",
    ),
    {
      type: "codeBlock",
      props: { language: "bash" },
      content: "ls posts\ncat help.txt\nwc -l help.txt",
    },
    heading("Back to the shelves"),
    paragraph(
      "Type tree to browse again. The words in the terminal come from the same pages as the ones on the desk.",
    ),
  ]),
  post(4, "2026-09-06T23:30:00Z", "The last table by the window", [
    paragraph(
      "At closing time the librarian turned off the lights in rows. I watched the long tables disappear from the far end of the room until my notebook was an island.",
    ),
    paragraph(
      "She left the last lamp on while I copied the name of a book. Outside, the rain had stopped. The empty bike racks held perfect little strings of water.",
    ),
    paragraph(
      "I found the book in my bag the next morning. I had already borrowed it.",
    ),
  ]),
];
const initialThoughts = [
  thought(1, "2026-09-13T09:00:00Z", [
    heading("A new space to write"),
    ...welcome,
  ]),
  thought(
    2,
    "2026-09-12T14:05:00Z",
    "Moved the desk six inches to the left. Now the sun lands on the notebook instead of the screen.",
  ),
  thought(3, "2026-09-11T17:14:00Z", [
    paragraph("For the next free afternoon"),
    {
      type: "checkListItem",
      content: "Return the library books",
      props: { checked: true },
    },
    {
      type: "checkListItem",
      content: "Find the path behind the station",
      props: { checked: false },
    },
  ]),
  thought(4, "2026-09-09T20:08:00Z", [
    paragraph("Found a note in my own handwriting at the back of the drawer."),
    { type: "quote", content: "Buy a smaller notebook." },
  ]),
  thought(5, "2026-09-07T11:55:00Z", "First cool morning. Windows open."),
  thought(6, "2026-09-02T21:08:00Z", [
    heading("On the windowsill"),
    paragraph(
      "The basil has a second pair of leaves. I marked the day on the pot in pencil.",
    ),
  ]),
];

const crossings = [
  [
    "The blue light",
    "Five in the morning and the ticket machine was already warm. A cleaner tapped the blue button with the end of a mop. The drawer opened and she took out a receipt that seemed to be mostly blank paper.",
  ],
  [
    "Platform one",
    "There was no departure board on this side. A person in a yellow jacket brought a little sign out through a door and hooked it over the rail. It had a single word on each face. Today we were going to the river.",
  ],
  [
    "A missing street",
    "My folded map showed a bakery between the school and the old gym. Outside the window the two buildings shared a wall. I spent the next two stops looking for the date in the tiny type along the bottom of the map.",
  ],
  [
    "Tickets",
    "A child handed the conductor a rectangle of green cardboard. He punched it with exactly the same care he had given my ticket, then handed it back through the gap between the seats.",
  ],
  [
    "The river",
    "The sound went hollow as we crossed the bridge. I could see a rower in each square of water between the girders. For the first time that morning I could tell which way the wind was blowing.",
  ],
  [
    "Bread",
    "The bakery had moved down to the embankment. The new shop stood on legs as tall as a person and sold rolls through a sliding window to people waiting on the raised platform.",
  ],
  [
    "An unexpected stop",
    "A delivery van had left one door hanging over the rail. The driver rang his bell and everybody looked in the direction of the sound, including the dog sitting very straight under the seat opposite.",
  ],
  [
    "Between two signs",
    "The two stops called Market are only a block apart. At the first one you can buy fish and at the second you can get a haircut. A man carrying a bucket stayed aboard for both.",
  ],
  [
    "Lunch",
    "I changed cars at the depot, found the sunny side and unwrapped a roll. The piece of paper underneath it was the back of a printed menu from a restaurant on the other side of town.",
  ],
  [
    "The shortcut",
    "For six minutes we ran along a wall of corrugated iron. A narrow gate every twenty metres revealed a different square of garden. Somebody had painted the number of each gate in the same careful hand.",
  ],
  [
    "The river",
    "The return track crossed on a much older bridge. The car slowed to the pace of a cyclist who rode beside us, both hands tucked into the pockets of a large brown coat.",
  ],
  [
    "Rain on the points",
    "The conductor raised the windows in order, starting at the back. Each one made a small wooden clack. By the time he reached the front it was raining hard enough to drown out the motor.",
  ],
  [
    "Things left behind",
    "An umbrella, a pair of work gloves and a single clean spoon rode back to the city in a shallow tray. Nobody claimed the spoon. Somebody recognized the gloves.",
  ],
  [
    "The switch",
    "At the turn in the line the driver stepped out with a long bar, leaning on it like a gardener for a moment before the rails slid sideways and the whole car shivered.",
  ],
  [
    "Evening shift",
    "A second crew climbed in by the depot. They exchanged a pencil, a key on a piece of string and three or four remarks about the weather. The first crew took the seats behind me.",
  ],
  [
    "The tunnel",
    "For one long curve the window held the inside of the carriage. I watched a passenger I had thought was asleep count the stops on a strip of paper folded into an accordion.",
  ],
  [
    "Lights",
    "Every other bulb came on at once. In the dim spaces between them people gathered the things they had spread over empty seats and put coats back on.",
  ],
  [
    "A familiar corner",
    "The yellow front room of the barber shop was still lit. Someone had closed the blinds halfway, leaving the turning feet of a very small customer visible from the street.",
  ],
  [
    "The blue light",
    "Back where I started, the ticket machine was wearing a plastic bag. A woman at the window wrote tomorrow’s first departure on the white margin of my map.",
  ],
  [
    "At home",
    "I spread the damp map over the kitchen table. The new bakery was four creases away from the old one. I put a small pencil mark there and left the paper out to dry.",
  ],
];

const tied = "2026-11-01T01:30:00-04:00";
const samplePosts = (url: PublicUrl) => [
  post(5, "2026-12-23T13:00:00Z", "Every stop on the river line", [
    paragraph(
      "I kept a paper ticket and wrote a line for every place the tram slowed down.",
    ),
    ...crossings.flatMap(([name, body], i) => [
      heading(name, i % 3 === 0 ? 2 : 3),
      paragraph(body),
    ]),
  ]),
  post(6, tied, "One route, two timetables", [
    {
      type: "table",
      content: {
        type: "tableContent",
        headerRows: 1,
        rows: [
          ["Stop", "Weekday", "Sunday"],
          ["Pier", "07:15", "08:30"],
          ["Library", "07:27", "08:42"],
          ["Mill", "07:45", "09:00"],
        ].map((cells) => ({ cells })),
      },
    },
    { type: "quote", content: "The ferry waits for the last bus on Sundays." },
    {
      type: "file",
      props: { name: "timetable.csv", url: url("samples/timetable.csv") },
    },
    { type: "divider" },
    {
      type: "linkCard",
      props: {
        title: "Field notes",
        url: "https://example.org/",
        description: "Six short walks along the river.",
        siteName: "River line",
      },
    },
  ]),
  post(7, tied, "Picture and sound checks", [
    paragraph("Two small drawings at their original proportions."),
    {
      type: "columnList",
      props: {
        mediaLayout: "equalHeight",
        mediaFit: "contain",
        mediaHeight: 160,
      },
      children: [
        {
          type: "column",
          children: [
            {
              type: "image",
              props: {
                url: url("samples/lumi-reading.avif"),
                intrinsicWidth: 432,
                intrinsicHeight: 648,
                caption: "At the desk",
              },
            },
          ],
        },
        {
          type: "column",
          children: [
            {
              type: "image",
              props: {
                url: url("samples/hungry-bird.png"),
                intrinsicWidth: 80,
                intrinsicHeight: 80,
                caption: "A visitor",
              },
            },
          ],
        },
      ],
    },
    heading("Motion and sound"),
    {
      type: "video",
      props: {
        name: "motion.webm",
        url: url("samples/motion.webm"),
        showPreview: true,
        caption: "Two seconds of moving colour bars.",
      },
    },
    {
      type: "audio",
      props: {
        name: "track.wav",
        url: url("audio/pink-noise/track.wav"),
        showPreview: true,
        caption: "A short test at low volume.",
      },
    },
  ]),
  post(
    8,
    "2026-01-01T00:20:00Z",
    "How to keep a folder of field notes in order when the labels on all the envelopes have faded",
    [
      {
        type: "numberedListItem",
        content: "Sort by year.",
        props: { start: 3 },
      },
      {
        type: "numberedListItem",
        content: "Group by trip.",
        children: [
          {
            type: "bulletListItem",
            content: "River walk",
            children: [
              {
                type: "checkListItem",
                content: "Scan the map",
                props: { checked: false },
              },
            ],
          },
        ],
      },
      {
        type: "toggleListItem",
        content: "Inside the last envelope",
        children: [
          paragraph("A dried leaf, two bus tickets and the missing labels."),
        ],
      },
    ],
  ),
  post(9, "2025-03-09T03:00:00-04:00", "駅前の雨 & 一张旧车票", [
    paragraph(
      "雨停以后，站台上的钟还是慢了五分钟。翻到旧车票的背面，发现去年也记下了同一件事。",
    ),
    heading("帰り道"),
    paragraph("駅前のパン屋さんが、今日からまた夜まで開いている。"),
    {
      type: "file",
      props: {
        name: "雨上がり #1 + 100%.txt",
        url: url("samples/雨上がり #1 + 100%.txt"),
      },
    },
  ]),
  post(10, "2024-02-29T12:00:00Z", "Notes for a kettle timer", [
    {
      type: "paragraph",
      content: [
        { type: "text", text: "One button", styles: { bold: true } },
        {
          type: "text",
          text: " starts a four-minute wait.",
          styles: { italic: true },
        },
      ],
    },
    {
      type: "codeBlock",
      props: { language: "typescript" },
      content:
        "const steep = (minutes: number) => minutes * 60_000\nconst wait = steep(4)",
    },
    {
      type: "paragraph",
      content: [
        {
          type: "link",
          href: "https://example.org/",
          content: [
            { type: "text", text: "Notes on the second version", styles: {} },
          ],
        },
      ],
    },
  ]),
  post(
    11,
    "2026-12-24T16:00:00Z",
    "An unfinished route",
    [paragraph("DRAFT-POST-CANARY")],
    "hide",
  ),
  post(12, "2024-05-01T05:32:00Z", "The unwritten chapter", [], "hide"),
];
const sampleThoughts = [
  thought(
    7,
    "2026-12-22T17:40:00Z",
    "The rain made a little drawing on my ticket. 🌧️",
  ),
  thought(8, tied, "The clock says half past one."),
  thought(9, tied, "The same minute, on the opposite bank."),
  thought(
    10,
    "2026-11-01T01:30:00-05:00",
    "Half past one again, an hour later.",
  ),
  thought(
    11,
    "2026-03-08T03:00:00-04:00",
    "The kitchen clock still needs winding.",
  ),
  thought(12, "2026-01-01T05:00:00Z", "Midnight."),
  thought(13, "2026-01-01T04:59:59Z", "One second left in the year."),
  thought(
    14,
    "2025-11-21T09:00:00Z",
    "在河边等船的时候，把路过的白鸟又数了一遍。",
  ),
  thought(15, "2025-03-05T16:22:00Z", [
    heading("A folded timetable"),
    paragraph("The fold goes straight through the name of my stop."),
    paragraph("The driver knows it anyway."),
  ]),
  thought(16, "2024-02-29T17:05:00Z", [
    {
      type: "codeBlock",
      props: { language: "bash" },
      content: "wc -l walks.txt",
    },
  ]),
  thought(17, "2026-12-25T08:00:00Z", "DRAFT-THOUGHT-CANARY", "hide"),
  thought(18, "2026-10-03T03:02:00Z", [heading("Behind the library")], "hide"),
  thought(19, "2025-10-13T12:05:00Z", "Remember the spare key.", "hide"),
  thought(20, "2024-11-09T04:27:00Z", "未寄出的信。", "hide"),
];

export const dataset = (mode: Dataset, url: PublicUrl) => {
  const dev = mode === "dev";
  const settings = configsSchema.parse(
    dev
      ? {
          [CONFIG_KEYS.LIKES]: 9999,
          [CONFIG_KEYS.VISITS]: 1234567,
          [CONFIG_KEYS.SITE]: {
            introduction:
              "I keep a notebook for long walks and a second one for very small programs. Lately the two have been trading places. A train timetable becomes a table in a post, and a few lines of code find their way into a note about dinner. Most of what you see here started in the margin of one of those books.",
            links: {
              github: "https://example.org/github",
              email: "mailto:hello@example.org",
              x: "https://example.org/x",
              bilibili: "https://example.org/bilibili",
            },
          },
        }
      : {},
  );
  return {
    configs: Object.entries(settings).map(([key, value]) => ({ key, value })),
    posts: [...initialPosts, ...(dev ? samplePosts(url) : [])].map((row) =>
      postSaveSchema.parse(row),
    ),
    thoughts: [...initialThoughts, ...(dev ? sampleThoughts : [])].map((row) =>
      thoughtSaveSchema.parse(row),
    ),
  };
};
