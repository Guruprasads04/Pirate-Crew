# Pirate Crew — The Curse of the Sunken Compass

Online co-op pirate mystery for 1–8 players. Toy-brick style 3D crew (Three.js) on one ship, Node + WebSocket rooms.

## Run
```
npm install
node server.js
```
Open http://localhost:3000. Friends on your network open `http://<your-PC-IP>:3000` and join with the 4-letter ship code (allow Node through Windows Firewall when asked).

## Controls
WASD move · drag mouse to look · Space jump · **E** use (hold to patch leaks / keep firing) · Enter chat

## Jobs
| Job | Max | Does |
|---|---|---|
| Captain | 1 | Turns the wheel to lock in headings; makes the final accusation |
| Navigator | 1 | Only one who can read the star-chart riddles |
| Builder | 2 | Patches leaks 4× faster |
| Soldier | 8 | Fast, accurate cannon fire |

If nobody has a job, anyone can do that work more slowly. Enemy health scales with crew size.

## Files
- `server.js` — rooms, game loop, interactions
- `story.js` — chapters, riddles, clues, suspects, endings (edit this to write new voyages)
- `public/` — client (`game.js` world/HUD/net, `characters.js` the brick figures)
- `storyboard.html` — the game storyboard
- `test/playthrough.js` — bot that plays the whole game: `node test/playthrough.js polly` (or `sam` for the wrong-guess ending)
