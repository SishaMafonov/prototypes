# Twerkshop

Run `npm ci` and `npm run dev` from this directory using the Node version in
[`.nvmrc`](.nvmrc). Use `npm test` for the rules and `npm run build` for the
TypeScript check and Vite bundle.

## Sound

Music starts on the first click, tap or keyboard activation. The speaker in
the upper right mutes music and effects together, including during free rolls
and win presentations. The browser remembers this setting when local storage
is available. Switching tabs pauses the audio.

The base guitar and Code brown beat loop together at 96 BPM. Creamy lifts the
tempo and the bonus has a separate 112 BPM guitar track. The game loads that
track on bonus entry. Animation clocks drive effects in [sound.ts](src/sound.ts)
using [shared timings](src/soundTiming.ts). Keep the music and effects in
[`src/assets/audio/`](src/assets/audio/). Missing clips leave play and payouts
unaffected.

## GitHub Pages

Run `npm run build:pages` from `twerkshop/` to rebuild [docs/ts](../docs/ts/)
for `/prototypes/ts/`. This replaces the generated files in that folder.
The regular `npm run build` still writes to `dist/` for local preview.

## Feature demos

Open the game with `#demo` or `?demo=true`. If the URL already has query
parameters, append `&demo=true`. Press **Demo** and choose a feature to spin
immediately. Closing the picker without a selection leaves the game unchanged.

**Creamy feature** and **Code brown feature** guarantee the selected feature
with random cells, symbols, lines and multipliers. **Bonus feature** places
three Scatter cakes on columns 1, 3 and 5. Further cakes can still upgrade
the award. Refills and free rolls use their normal random draws.

Demo spins count in the session statistics, so the displayed RTP includes
forced triggers. Spin and reel taps always use the normal odds.

## Base game

Press **Spin** or tap the reels to play a 1.00 round. Three or more consecutive
symbols anywhere along a row or column pay their longest match. Crossing wins
add together. Each winning tile bursts once after 2.5 seconds, the survivors
fall, and the empty spaces refill. Every new win belongs to the same round.

The cinnamon bun celebrates once at the highest tier reached by the final
round win, including any free-roll prize. On bonus rounds the celebration
plays before the bonus result screen. The counter shows the amount already
credited. Tap, click or press Escape to skip the five-second scene.
Reduced motion shows a short still.

| Round win divided by bet | Celebration | Animation |
| --- | --- | --- |
| 8× to under 12× | Big Win | Five cream splashes |
| 12× to under 15× | Mega Win | Eleven rapid splashes |
| 15× or more | Super Mega Win | A stream of cream coats the dancing bun from top to bottom |

| Tier | Chance per symbol per draw | 3 | 4 | 5 |
| --- | ---: | ---: | ---: | ---: |
| Dough, sugar, sweeteners, recipe | 11.60% | 0.20 | 0.50 | 1.50 |
| Baguette, sandwich, cookie, loaf | 7.80% | 0.40 | 1.00 | 3.00 |
| Croissant, cinnamon bun, muffin, semla | 4.40% | 0.80 | 2.00 | 6.00 |

The Wild stereo (3.97%) substitutes for any paying symbol. Two muffins, a Wild
and two cookies pay both three-symbol matches. An isolated all-Wild run pays
the top tier once. The Scatter cake (about 0.862% per eligible draw) triggers free
rolls and has no base payout.

Every paid spin makes one feature draw. Regular spins account for 90%,
Creamy for 5% and Code brown for 5%. The two features are mutually
exclusive. Avalanches never trigger another feature.

## Creamy

The reels start immediately. Each paid round has a 5% chance to trigger
Creamy while they spin. The title grows for one second, pulses for two and
shrinks for one. The game randomly chooses 5 to 10 distinct cells and coats
them in reading order over five seconds. Those cells spin together for three
seconds and lock on the same randomly chosen high symbol. The remaining
reels then slow to a stop. The game checks for wins once all five reels stop.

All symbols then pay and fall normally. Each winning cell loses its cream
when it bursts, before the refill. Unused cream stays in place through
avalanches and fades away when the next round starts.
With reduced motion enabled, unresolved cells stay empty until their symbols
are revealed.

## Code brown

The four-second title plays over moving reels. The game selects one to three
distinct rows or one to three distinct columns. A dancing chocolate muffin
crosses each row from the left or each column from the top, placing a brownie
Wild in every cell it passes. One path appears 80.2% of the time, two paths
17.8% and three paths 2%. Each path independently draws one pendant for all
five brownies, with a 75% chance of ×2, 20% of ×3 and 5% of ×5. The remaining
reels start braking only after the last path fills.

A brownie can substitute for any paying pastry or ingredient. A match with a
brownie needs at least one regular paying symbol. Brownies alone, or combined
only with stereo Wilds, pay nothing.

Each match counts each contributing path once and adds the multipliers of
different paths. For example, a three-muffin match made from one muffin and
two brownies from a ×2 and a ×3 path pays 0.80 × (2 + 3) = 4.00. Winning
brownies burst. Other brownies fall with their original path and multiplier
intact, so two brownies from the same path still count once after a fall.

## Scatters and free rolls

Each column can hold one Scatter, anywhere in the column. Regular spins,
Creamy, Code brown and avalanche refills all use this rule. The table above
gives the weights while a column is eligible. Once a cake lands, further
draws in that column exclude Scatter and retain the other relative weights.

After two cakes land, each remaining eligible reel gets a gold spotlight
and extra spin time. Scatters survive avalanches. Count the cakes once on
the settled board, so a new cake on a refill can upgrade the award.

| Scatters anywhere | Free rolls |
| ---: | ---: |
| 3 | 10 |
| 4 | 15 |
| 5 | 20 |

## Bonus game

**Continue** starts the free rolls. Each menu item draws a fresh prize
independently on every roll. Teal badges show cash and gold numbers show
multipliers.

| Prize per matching pastry | Chance per prize | Group chance |
| --- | ---: | ---: |
| 1.00, 2.00, 5.00, 10.00 | 17.5% each | 70% |
| ×2, ×3 | 10% each | 20% |
| ×5 | 7% | 7% |
| ×8 | 3% | 3% |

One uniformly chosen pastry sits out the roll. Each of the 36 cells draws
from the other four with equal probability. The drum picks independently
from all five. Each copy of the selected pastry pays its listed prize.
An absent pastry adds zero and skips the bite. This happens about 20.003%
of the time, including the small chance that the grid happens to miss a
second pastry. The exact miss probability is 1/5 + (4/5) × (3/4)³⁶.

Cash and multipliers accumulate separately. The bonus pays all collected
cash plus the sum of the multipliers times the settled base win. A zero
base win uses the 1.00 bet for that multiplication.

For example, four pastries worth 5.00 add 20.00 in cash. Two more at ×3
add ×6. With a 0.50 base win the bonus pays 20.00 + 0.50 × 6 = 23.00,
bringing the round to 23.50. The footer updates as each pastry lands.
Free rolls never charge another bet or increment the round count.

After each collection, a customer takes a bite in a five-second animation.
The next roll starts automatically. Reduced motion uses shorter stills.
The final screen shows the bonus amount and calculation. **Continue** restores
the triggering board, including any unused cream.

## Checking the return

The long-run target is **97% of paid stakes**. The intended split is 67
percentage points from the base game, including both features and all
avalanches, and 30 from the bonus. All stakes and prizes are in cents.
Only paid spins enter the denominator. The footer tracks this session and
resets on reload.

Run the [simulator](tools/simulate.mjs) from this directory. The two numbers
are paid rounds and a seed.

```sh
npm run simulate -- 5000000 20261230 --precision
```

The first pass plays the actual [base](src/game.ts) and [bonus](src/bonusRules.ts)
rules. A few large awards can move the result even across millions of spins.
Omit `--precision` for this pass alone.

The optional second pass estimates bonus RTP independently. It samples
Scatters at 9% on eligible draws and weights each outcome by the likelihood
of those same draws under the game's Scatter weight. A blocked column has the same
distribution in both runs. The estimate includes refills and keeps the
triggering win paired with its awarded roll count.

The uniform drum gives each cell a 1/5 chance of matching, for a mean of
7.2 matches per roll including misses. Each match contributes an average of
3.15 in cash and 1.09 to the multiplier. The second pass uses the resulting
mean of 22.68 in cash plus 7.848 times the triggering win or fallback bet
per free roll. The browser always plays the individual rolls.

The command above produced these percentages of total paid stakes. The
precision check reuses the first pass for base wins.

| Component | Target | 5M played rounds | Precision check | Approx. 95% interval for check |
| --- | ---: | ---: | ---: | ---: |
| Base including features | 67% | 66.84% | 66.84% | 66.62–67.06% |
| Extra bonus prize | 30% | 30.75% | 30.17% | 30.09–30.25% |
| Combined | 97% | 97.59% | 97.01% | 96.77–97.25% |

The replay triggered 4,562 bonuses. Of 46,090 free rolls, 9,082 collected
nothing (19.70%). The weighted trigger estimate was one in 1,125 paid rounds.
