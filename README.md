<div align="center">

<img src="docs/media/banner.jpg" alt="Pirate Crew — The Curse of the Sunken Compass" width="100%">

<h3>An online co-op pirate mystery you play in the browser with up to 8 friends.</h3>

<p>Pick a job, keep the ship afloat, fight sea monsters, solve star-chart riddles —<br>and figure out which of your shipmates has been whispering fake orders.</p>

<p>
  <img alt="Node.js 18+" src="https://img.shields.io/badge/node-%3E%3D18-3c873a?logo=node.js&logoColor=white">
  <img alt="Three.js r160" src="https://img.shields.io/badge/three.js-r160-000000?logo=three.js&logoColor=white">
  <img alt="WebSocket" src="https://img.shields.io/badge/realtime-WebSocket-ff9f1c">
  <img alt="Players 1–8" src="https://img.shields.io/badge/players-1%E2%80%938-e74c3c">
  <img alt="No build step" src="https://img.shields.io/badge/build%20step-none-2ecc71">
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-blue"></a>
  <img alt="PRs welcome" src="https://img.shields.io/badge/PRs-welcome-9b59b6">
</p>

<p>
  <a href="#-quick-start"><b>Quick start</b></a> ·
  <a href="#-screenshots"><b>Screenshots</b></a> ·
  <a href="#-the-crew"><b>The crew</b></a> ·
  <a href="#-the-voyage"><b>The voyage</b></a> ·
  <a href="#-how-it-works"><b>How it works</b></a> ·
  <a href="#-write-your-own-voyage"><b>Write a voyage</b></a>
</p>

</div>

---

## 🎬 Trailer

<div align="center">

<a href="docs/media/trailer.mp4">
  <img src="docs/media/trailer-poster.jpg" alt="Watch the Pirate Crew trailer" width="80%">
</a>

**[▶ Watch the 50-second trailer (MP4 · narrated, with music)](docs/media/trailer.mp4)**

<img src="docs/media/gameplay.gif" alt="Gameplay: the crew lines up, patches leaks in a storm, fights the Kraken and sails into the fog" width="80%">

<sub>Real gameplay, captured from a 6-player session.</sub>

</div>

---

## ✨ Features

|  |  |
|---|---|
| 🧑‍🤝‍🧑 **Instant rooms** | One player creates a ship and gets a 4-letter code; friends type it in and they're aboard. Late joiners can hop on mid-voyage. |
| ⚓ **Four real jobs** | Captain, Navigator, Builder and Soldier each have something only they do well — the crew has to split up and talk. |
| 🧱 **Toy-brick pirates** | Chunky block bodies, stud-topped heads and big cartoon eyes, with a hat and tool for every job. |
| 🌩️ **Living sea** | Animated ocean, calm / storm / fog / night weather, rain, lightning, lanterns and a deck that floods when you fall behind. |
| 🐙 **Set-piece battles** | The Kraken, a Ghost Ship and Morgana the Sea Witch — all fought from four deck cannons. |
| 🕵️ **A real whodunit** | Four suspects, four clues, twists in every chapter, and a final accusation that **branches the ending**. |
| ⚖️ **Scales to your crew** | Play solo or with eight. Missing a job? Anyone can do it, just slower. Enemy health scales with crew size. |
| 🪶 **Zero build step** | Plain Node + browser ES modules. `npm install`, `npm start`, done. MIT-licensed. |

---

## 📸 Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/media/screens/01-lobby.jpg" alt="Lobby with ship code, job cards and crew list"><br><sub><b>Lobby</b> — share the ship code, pick a job, set sail.</sub></td>
    <td width="50%"><img src="docs/media/screens/03-crew.jpg" alt="The six-person crew lined up on deck"><br><sub><b>The crew</b> — toy-brick pirates with a hat and tool per job.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/media/screens/05-storm.jpg" alt="Builders patching leaks during a night storm"><br><sub><b>The Whispering Storm</b> — Builders race to patch leaks.</sub></td>
    <td><img src="docs/media/screens/06-riddle.jpg" alt="Star-chart riddle modal"><br><sub><b>Star charts</b> — only the Navigator can read them.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/media/screens/07-kraken.jpg" alt="Kraken tentacles rising around the ship while cannons fire"><br><sub><b>The Kraken's Toll</b> — Soldiers on the cannons.</sub></td>
    <td><img src="docs/media/screens/09-ghost.jpg" alt="The crew on deck in thick green fog"><br><sub><b>Fog of Lies</b> — a ghost ship and a voice that isn't the Captain's.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/media/screens/08-clue.jpg" alt="Clue found: Message in a Bottle"><br><sub><b>Clues</b> — each one changes who you suspect.</sub></td>
    <td><img src="docs/media/screens/10-board.jpg" alt="Mystery Board with all clues and four suspects"><br><sub><b>Mystery Board</b> — the crew suggests, the Captain decides.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/media/screens/02-chapter-card.jpg" alt="Chapter 1 title card over the deck"><br><sub><b>Five chapters</b>, each with its own weather and twist.</sub></td>
    <td><img src="docs/media/screens/12-ending.jpg" alt="Ending screen: The Real Treasure"><br><sub><b>Two endings</b> — depending on who you accuse.</sub></td>
  </tr>
</table>

---

## 🚀 Quick start

**Requirements:** [Node.js](https://nodejs.org) 18 or newer and a modern desktop browser with WebGL.

```bash
git clone https://github.com/Guruprasads04/Pirate-Crew.git
cd Pirate-Crew
npm install
npm start
```

Open **http://localhost:3000**, enter a pirate name, and click **⚓ Create a Ship**.

### Play with friends

| Where are your friends? | What to do |
|---|---|
| **Same Wi-Fi / LAN** | They open `http://<your-PC-IP>:3000` and enter your ship code. On Windows, allow Node through the firewall when asked. |
| **Over the internet** | Expose port 3000 with any HTTPS tunnel or host the server on a VPS. The client switches to `wss://` automatically on HTTPS. |
| **Custom port** | `PORT=8080 npm start` (PowerShell: `$env:PORT=8080; npm start`) |

Tip: the URL updates to `…/#CODE` once you're in a room — send that link and the code is pre-filled.

### Controls

| Key | Action |
|---|---|
| `W` `A` `S` `D` / arrows | Move |
| Mouse drag | Look around |
| `Space` | Jump · skip dialogue |
| `E` | Interact — **hold** to keep patching a leak or firing a cannon |
| `Enter` | Chat |
| `Esc` | Close a window |

---

## 🏴‍☠️ The crew

| Job | Slots | Superpower | Hat & tool |
|---|:---:|---|---|
| 🎩 **Captain** | 1 | Turns the wheel to lock in the Navigator's heading, and makes the **final accusation** | Tricorn hat |
| 🧭 **Navigator** | 1 | The only one who can read the **star-chart riddles** | Bandana & spyglass |
| 🔨 **Builder** | 2 | Patches leaks **4× faster** | Hard hat & hammer |
| ⚔️ **Soldier** | 8 | Reloads cannons fast and hits **90%** of shots | Helmet & sword |

> **Short-handed?** If nobody holds a job, anyone can do that work — just more slowly. If the hull hits zero, the ship is wrecked and the chapter restarts with the hull at 70%.

---

## 🗺️ The voyage

| # | Chapter | Weather | What happens |
|:-:|---|:-:|---|
| 1 | **Setting Sail from Barnacle Bay** | ☀️ | Load supplies, leave port — and discover the Captain gave orders in the night while fast asleep. |
| 2 | **The Whispering Storm** | ⛈️ | Leaks spring everywhere while the Navigator solves the first star chart. Someone has sabotaged the compass. |
| 3 | **The Kraken's Toll** | ☀️ | A cannon battle with the Kraken — which turns out to be delivering a warning. Then thread a reef. |
| 4 | **Fog of Lies** | 🌫️ | A Ghost Ship attacks while a fake Captain's voice lures you toward the wrong lighthouse. |
| 5 | **The Captain's Call** | 🌙 | The crew studies the Mystery Board and the Captain names the traitor. Right or wrong, Morgana the Sea Witch rises. |

<details>
<summary><b>🕵️ Spoilers — the mystery solution and both endings</b></summary>

<br>

The traitor is **Polly the Parrot**, cursed by Morgana to imitate the Captain's voice.

| Clue | What it proves |
|---|---|
| The Night Log | Someone can copy the Captain's voice |
| The Sabotaged Compass | Tiny gripping claws — not a cat's paw |
| Message in a Bottle | Morgana is working with a "feathered little spy" |
| Grimsby's Lost Ring | Found in the crow's nest with a green feather — clears Salty Sam and Mister Whiskers |

- **Accuse Polly →** the curse breaks, you fight a normal Sea Witch, and get **"The Real Treasure"**.
- **Accuse anyone else →** Polly flies off with the map, you face an **empowered** witch in a storm, and get **"Treasure… Mostly"**.

</details>

---

## 🧠 How it works

The server holds the game state and runs the rules; browsers render it and predict only their own movement.

```mermaid
flowchart LR
  subgraph Browser["Browser (each player)"]
    UI["Lobby · HUD · modals<br/>index.html / style.css"]
    R["Three.js scene<br/>game.js · characters.js"]
    I["Input + local movement<br/>prediction"]
  end
  subgraph Node["Node server · server.js"]
    H["HTTP<br/>static files + /vendor/three"]
    WS["WebSocket rooms<br/>(4-letter codes, 8 max)"]
    L["Game loop · 10 Hz<br/>leaks · enemies · water · hull"]
    S["story.js<br/>chapters · clues · riddles · endings"]
  end
  I -- "pos / use / answer / vote" --> WS
  WS -- "state (2.5 Hz + on change)<br/>pos (10 Hz) · fx · story" --> R
  WS --> L
  L --> WS
  S --> L
  H --> UI
```

- **Story as data.** Chapters are lists of *steps*; a step finishes when all its *objectives* are done. Objective types: `collect`, `sail`, `repair`, `riddle`, `battle`, `clue`, `accuse`, `story`.
- **Branching.** A step can declare `branch: { right, wrong }`; the server picks one based on the accusation.
- **Fair scaling.** Enemy HP = `hp × min(1, 0.55 + 0.15 × players)`, so a solo run stays winnable.
- **No build tooling.** Three.js is served straight from `node_modules` through an import map.

<details>
<summary><b>Network messages</b></summary>

<br>

| Direction | Messages |
|---|---|
| Client → server | `create` `join` `role` `look` `start` `pos` `use` `answer` `vote` `chat` |
| Server → client | `hello` `joined` `error` `state` `pos` `toast` `chat` `story` `chapter` `clue` `riddle` `board` `verdict` `fx` |

All messages are JSON with a `t` field, e.g. `{ "t": "use", "id": "helm" }`.

</details>

### Project structure

```
pirate-crew/
├── server.js            # HTTP + WebSocket server, rooms, game loop, interactions
├── story.js             # chapters, riddles, clues, suspects, endings  ← edit me
├── public/
│   ├── index.html       # lobby, HUD, dialogue and modal markup
│   ├── style.css        # UI styling
│   ├── game.js          # scene, ship, weather, enemies, networking, input, camera
│   └── characters.js    # the toy-brick pirates, parrot and cat
├── test/
│   └── playthrough.js   # headless bot that plays the whole game
├── storyboard.html      # illustrated storyboard of every scene
└── docs/media/          # README screenshots, GIF and trailer
```

---

## ✍️ Write your own voyage

Everything narrative lives in [`story.js`](story.js) — no engine changes needed. A new step is just data:

```js
{
  weather: 'storm',                       // calm | storm | fog | night
  story: [
    { who: 'Narrator', text: 'A waterspout spins toward the ship!' },
  ],
  objectives: [
    { type: 'repair', count: 3, every: 4 },                  // 3 leaks, one every 4s
    { type: 'battle', enemy: 'kraken', name: 'the Kraken', hp: 8, attackEvery: 6 },
  ],
}
```

Add riddles to `riddles`, clues to `clues`, and point `culprit` at any suspect to write a whole new mystery.

---

## 🧪 Testing

A headless bot joins as Captain and plays the entire game against a running server, printing every step:

```bash
npm start                  # terminal 1
npm run playtest           # terminal 2 — accuses Polly → "The Real Treasure"
npm run playtest:wrong     # accuses Salty Sam → "Treasure… Mostly"
```

It exits with `RESULT {...}` on success, or `TIMEOUT` if the voyage gets stuck.

---

## 🛣️ Roadmap

- [ ] Gamepad and touch controls
- [ ] Reconnect to your seat after a dropped connection
- [ ] More voyages (new suspects, monsters and islands)
- [ ] Spectator mode for full rooms
- [ ] One-click deploy guide

## 🤝 Contributing

Issues and pull requests are welcome. For a change to gameplay, run both playtests before opening a PR so both endings are still reachable.

1. Fork the repo and create a branch: `git checkout -b feature/my-idea`
2. Make your change and run `npm run playtest`
3. Open a pull request describing what changed and why

## 📄 License

Released under the [MIT License](LICENSE) — free to play, fork, mod and share.

## 🙏 Built with

[Three.js](https://threejs.org) for 3D · [ws](https://github.com/websockets/ws) for real-time networking · [Lilita One](https://fonts.google.com/specimen/Lilita+One) & [Nunito](https://fonts.google.com/specimen/Nunito) for type. Every model and sound effect in the game is generated in code; the trailer music is synthesized too, and the trailer narration was voiced with [OmniVoice](https://github.com/k2-fsa/OmniVoice) (k2-fsa, Apache-2.0) using a designed — not cloned — narrator voice.

<div align="center">
<br>
<b>⛵ Grab your crew. Catch the traitor. Find the real treasure.</b>
<br><br>
</div>
