# Quackback

The rubber duck that asks back. You explain your bug to Morris, he asks one short question at a time, and somewhere in your own answer you hear it. Then you keep what you learned in a bug diary on BOT Chain.

## How a question is made

1. **Hide.** The browser finds private keys, seed phrases, API keys, passwords, tokens, emails, wallet addresses and user names in paths, and swaps them for grey blocks. You see what was hidden, you can hide more, and you can show an address or a user name again. A likely key or seed phrase stops everything.
2. **Ask.** Only the hidden version goes to the Worker. It looks for secrets a second time, then asks Claude for one question of one of five types.
3. **Check.** The answer is thrown away if it holds code, names the cause, tells you what to do, or repeats an earlier question. Claude gets one more try. After that Morris uses one of ten classic questions, which are written into the site and also work without any AI.
4. **Hints.** After five questions, or after three times "just tell me", you can ask for a nudge (where to look) and then a bigger one (the likely cause, in words). Never code.

The Worker stores no talk and no code. Danger and self-harm never reach the AI: Morris stops being a duck and shows phone numbers.

## Try it on your computer

    npm install
    npm test                  # masking, question rules, twenty talks, Worker and contract
    npm run test:e2e          # everything together with a local chain, a stand-in wallet and a stand-in AI
    npm run test:ui           # the preview on a wide screen, a phone, 380 px, a slow line, without motion, by keyboard
    npm run build:preview     # a version with the wallet and the chain acted out
    npm run talks             # the twenty talks with the real AI and your key, about two dollars

## Go live

You need MetaMask with a little BOT, a free Cloudflare account, an Anthropic API key and a place for the website.

1. **Twenty talks.** Run `npm run talks` with your key and read the questions. This is the check that nobody could do without a key.
2. **Contract.** `npm run deploy` opens a page on your computer. Deploy to the testnet (968) first, then to BOT Chain (677). Write down the address. The contract has no owner, so nobody can change it later.
3. **Worker.** Put your website address into `ALLOWED_ORIGINS` in `worker/wrangler.toml`, then run
   `npx wrangler login`, `npx wrangler secret put ANTHROPIC_API_KEY --config worker/wrangler.toml` and `npm run worker`.
   The key lives only at Cloudflare. Never put it into a file. Set a monthly spending limit in the Anthropic Console too.
4. **Website.** On GitHub, set the repository variables `VITE_CONTRACT`, `VITE_WORKER` (and `VITE_BASE` when the site isn't at the root of a domain), then choose "GitHub Actions" under Settings, Pages. `.github/workflows/pages.yml` does the rest. Any other host works with `npm run build` and the folder `dist`.
5. **Domain.** Add it under Settings, Pages, and use the same address in `ALLOWED_ORIGINS`.
6. **Last look.** Solve one real bug, keep it with MetaMask, open your diary, and say "same here" from a second wallet.

`GET /health` on the Worker says whether the key is set.

## What it costs

About 1 cent a question with `claude-opus-5-6`, so roughly 7 cents for a talk of five questions and the diary draft. This is worked out from the length of the texts and the list price, not measured. The limit of 1,500 questions a day in `wrangler.toml` then means about $15 a day at most, or twice that if every question needed a second try. `MODEL = "claude-haiku-5-5"` costs a small fraction; run `npm run talks` with both before you switch. Opus 5.6 needs an account that allows 30 days of data retention.

Keeping an entry costs the writer the gas for about 230,000 units, "same here" about 63,000.

## What the tests showed

- **Not giving the answer away.** Twenty talks about twenty real kinds of bugs, five questions each, then both hints. There was no API key, so another AI played Morris. It saw only what the live AI would see, not the causes. Three rounds, with the rules improved after the first two. In the last one: 100 questions, 3 thrown away by the filter, no code, no repeats, 99 in the programmer's own words. By the stand-in's own count, 5 of the 100 still come close to the answer and 8 more lean that way. All three rounds are in `test/talks/runs`. After the third, three false alarms in the filter were fixed and one sentence was added to the rules.
- **Secrets.** 2,560 realistic secrets in code, logs and .env files: all hidden. 1,140 harmless texts: all left alone. A larger run of 32,000 first found 10 misses; they were fixed. These are kinds of secrets we thought of. No filter is perfect, and the site says so.
- **Contract:** 11 tests, two of them with 500 random inputs each. Nobody outside has checked it.
- **Worker:** 13 tests with a stand-in AI. **Whole site:** 24 checks with a local chain and a stand-in wallet. **Screens:** 12 checks on seven screen sizes.

Not tested yet: the live AI, a real MetaMask, the real BOT Chain, a real phone, speaking instead of typing, and the PRD's real go or no-go: five developers with a real bug, three of them solving it before the big hint.

## What differs from the PRD

- **Colors and pictures.** Misty grey, a rubber-duck yellow and pond teal instead of the sampled greys and blue, and our own 3D pictures as desk photos, so it doesn't look like a copy of the reference.
- **Private is the default.** You choose public on purpose, because a chain doesn't forget.
- **Salted fingerprints.** A private entry gets a random salt before it is hashed. Otherwise anyone could guess short lessons from the hash. The salt is in the export file.
- **Contract.** It refuses a public text that doesn't fit its hash, and counts all "same here"s for the footer.
- **A bug to borrow.** For visitors without a bug at hand.
- **Limits.** 60 questions per visitor and hour, so nobody can run up your bill.

## Pictures and letters

The photos (pond, mug, bug, night, meeting) are 3D scenes made for this project with Blender (`tools/pictures/render.py`). Morris is a real Rive file, written by code (`npm run morris`), with a view model of six values: state, typing, idleSeconds, hour, lookX and lookY. The logo is ours. Inter and Geist Mono are under the SIL Open Font License. The word list for seed phrases is the public BIP-39 list.
