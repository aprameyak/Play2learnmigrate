# Play2Learn

Play2Learn turns any topic into a short arcade quiz. You type a topic, pick one of three mini-games, and answer AI-generated questions about that topic by playing the game.

![Play2Learn logo](public/logo.png)

Built at Hack@Brown 2025.

Live demo: https://play2learn.aprameyakannan.com/

## Features

- Free-text topic input on the home page, passed to each game as a `topic` query parameter.
- True or False (`app/game1`): pick True or False to move a paddle; a correct answer blocks the ball.
- Multiple Choice (`app/game2`): a highlight cycles through the answer choices every second; press Space or click a choice to shoot the ball at it. Ten questions per round.
- Right or Wrong (`app/game3`): move left and right with the arrow keys and catch the falling missile that carries the right answer. You have three lives and win at 10 points.
- Score tracking and a game-over screen with the final score in every game.

## Tech stack

- Next.js 15 (App Router), React 19, TypeScript
- Tailwind CSS
- axios for API calls
- Question generation: a Cloudflare Worker (`worker.js`) that calls Gemini, sitting in front of the static export
- Deployed on Cloudflare Workers

## Getting started

Prerequisites: Node.js 18 or newer.

```bash
npm install
npm run dev      # http://localhost:3000
```

Other scripts:

```bash
npm run build
npm run start
npm run lint
```

Question generation needs a `GEMINI_API_KEY` set as a Cloudflare Worker secret (`wrangler secret put GEMINI_API_KEY`) — without it, the games load but fail to fetch questions. There are no automated tests.

## How it works

`app/page.tsx` is the arcade-themed landing page with the topic input and the three game buttons. Each game page reads the topic from the URL and, on load, POSTs it to its own route, served by `worker.js`:

- `app/game1/page.tsx` calls `/api/truefalseopenai`
- `app/game2/page.tsx` calls `/api/multiplechoiceopenai`
- `app/game3/page.tsx` calls `/api/rightorwrongopenai`

`worker.js` sits in front of the static build: it handles those three routes itself (calling Gemini and shaping the response each game expects), and falls through to the static assets for everything else. Each route returns a `questions` array with the question text, answer choices, and the correct answer. The rest of the game state (score, animation, lives) is handled client-side with React state. Images for the arcade theme are in `public/`.

## Contributing

Issues and pull requests are welcome. Run `npm run lint` and `npm run build` before opening a PR.

## License

MIT, see [LICENSE](LICENSE).
