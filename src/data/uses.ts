export const trackpadNote = "I prefer a trackpad to a mouse.";

export const tools = [
  [
    "Zed",
    "Code editor",
    "Zed is where I work on code and the documentation that goes with it.",
    "code",
    [249, 0, 650, 313],
  ],
  [
    "Rex",
    "Terminal",
    "Rex is my terminal. I use zsh for the shell and Oh My Posh for the prompt.",
    "shell",
    [251, 0, 650, 313],
  ],
  [
    "Amp",
    "Coding harness",
    "I switch between Amp and T3 Code. I also use Amp with Grok Bot.",
    "agents",
    [236, 0, 680, 328],
  ],
  [
    "T3 Code",
    "Coding harness",
    "I switch between T3 Code and Amp. I used T3 Code to work on this portfolio.",
    "agents",
    [236, 0, 680, 328],
  ],
  [
    "reMarkable 2",
    "For reading and notes",
    "I take notes, read and review plans from my coding agents on the reMarkable 2.",
    "code",
    [-215, 92, 820, 395],
  ],
  [
    "MacBook Air",
    "My main machine",
    "My 15-inch MacBook Air has an M5 chip, 24 GB of memory and 1 TB of storage.",
    "code",
    [32, 12, 1076, 518],
  ],
  ["Magic Trackpad", "White"],
  ["Nothing Headphone (1)", "White"],
  ["HomePod mini", "Blue"],
  ["Nespresso Vertuo Pop", "Liquorice Black"],
  ["Double Espresso Dolce", "Vertuo"],
] as const;
export const inventory = [
  [
    "On the desk",
    "Displays, keyboard, microphone and more",
    [
      ["Samsung S27A800U", "27-inch landscape monitor"],
      ["BenQ PD2705U", "27-inch portrait monitor"],
      ["AULA F75 Pro", "Mechanical keyboard"],
      ["FIFINE A6T", "USB microphone and boom arm"],
      ["AnkerWork C310", "4K webcam"],
      ["iTek wireless charger", "iPhone and AirPods"],
      ["Digital clock", "Shows your local time"],
      ["TYUTE corner lamp", "LED corner lamp"],
      ["Phone stand", "Folding stand"],
      ["Books", ""],
      ["Succulent", ""],
      ["Electric desk", "Height adjustable"],
    ],
  ],
  [
    "Code and terminal",
    "Zed, Rex and my shell",
    [
      [0, "Code editor"],
      [1, "Terminal"],
      ["zsh", "Interactive shell"],
      ["Oh My Posh", "Prompt theme"],
      ["nano", "Terminal editor"],
    ],
  ],
  [
    "Coding harnesses",
    "Amp and T3 Code",
    [
      [2, "I use Amp with Grok Bot."],
      [3, "I used T3 Code to build this portfolio."],
    ],
  ],
  [
    "Models",
    "Opus 5.5, GPT-6 Luna and GPT-6.3 Astra",
    [
      ["Opus 5.5", "My default model."],
      ["GPT-6 Luna", "My smaller model."],
      [
        "GPT-6.3 Astra",
        "My most capable model. I switch between medium and high reasoning.",
      ],
    ],
  ],
  [
    "Personal agents",
    "Grok Bot and Poke",
    [
      ["Grok Bot", "I give each bot a specific job."],
      ["Poke", "My personal assistant in iMessage."],
    ],
  ],
  [
    "Machines and notes",
    "Two Macs, a Linux server and a reMarkable",
    [
      [5, "Main machine · 15-inch M5 · 24 GB memory · 1 TB storage"],
      ["MacBook Pro", "M5 Pro"],
      [
        "Lenovo X13 Gen 2",
        "Home server · Ubuntu Server · Intel Core i5 · 256 GB storage",
      ],
      [6, trackpadNote],
      [4, "Taking notes, reading and reviewing agent plans."],
    ],
  ],
  [
    "Audio",
    "Nothing Headphone (1) and HomePod mini",
    [
      [7, "Over-ear headphones"],
      [8, "Open the speaker and tap the top to play music."],
    ],
  ],
  [
    "Coffee",
    "Vertuo Pop and Double Espresso Dolce",
    [
      [9, "My coffee machine in Liquorice Black."],
      [10, "The Vertuo capsules I use."],
    ],
  ],
  [
    "Network",
    "Tailscale, NordVPN and NextDNS",
    [
      ["Tailscale", "Connects my devices on a private network."],
      ["NordVPN", "For privacy on public networks."],
      ["NextDNS", "DNS filtering."],
    ],
  ],
] as const;
