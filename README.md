# KrillionBench

**38 LLMs · 5 decision models · 50 shared Daily Dives · 2,150 games**

How well can language models find answers that are both valid and unusual? In [Krillion](https://krillion.io/), rarer answers earn more points. Each model played the same 50 daily games with seven questions per game. The leaderboard ranks models by their average final game score out of 700.

**Gemini 4 Neon** led with **571.0** points. Its 2.8-point lead over Gemini 4 Hydrogen was within sampling uncertainty. Hydrogen won 18 days, Neon won 15, and they tied on 17.

[Leaderboard](data/leaderboard.csv) · [Daily scores](data/game_scores.csv) · [Answer rarity](data/rarity.csv) · [Paired comparisons](data/pairwise.csv)

## Choosing answers

Five decision models played the same 50 dives by choosing from shuffled lists of answers. They saw no scores or original ordering and had no tools or web search. Each model predicted a rarity tier for each candidate. The runner submitted the first answer with the highest predicted point value to Krillion. This measures selection from a list, a different task from generating an answer.

| Rank | Model | Mean / 700 | Macro F1 | Model cost |
| ---: | --- | ---: | ---: | ---: |
| 1 | Perplexity Decider V1.2 27B | 592.70 | 21.65% | $9.24 |
| 2 | Drex Max v2 | 588.60 | 23.13% | $18.49 |
| 3 | SubQ Snap 1.3 | 588.50 | 16.99% | $0.00 |
| 4 | Jev 1.16.0 | 587.30 | 15.67% | $13.60 |
| 5 | Liquid d1.3 Ultra | 585.80 | 14.40% | $15.43 |

[Decision game scores](data/selection_games.csv) · [Five-model results](data/selection.csv)

These rankings use the mean final game score. Macro F1 measures rarity prediction across the full candidate lists. The common shuffle broke ties for 1,659 of 1,750 selections. Requests contained up to 38 candidates, or up to 114 for SubQ after service errors. The 24 games affected by an outage were played again with identical picks. Each first completed replacement counted. Model cost covers all 50 dives and excludes browser time.

## Original rarity prediction study

The [decision leaderboard](data/decisions.csv) ranks 29 endpoints on how well they predicted the tiers awarded by Krillion. **Gemini Decision 2** led with **38.75% macro F1**. Drex Max v2 had the highest exact accuracy at 62.42%.

Macro F1 gives equal weight to the six tiers observed among 13,015 nonblank submissions. For each tier, precision measures how often a prediction of that tier was right. Recall measures how many examples of that tier the model found. F1 is their harmonic mean. We average the six F1 scores. Always predicting Deep Cut gets 68.51% accuracy and just 13.55% macro F1.

Each endpoint made 13,300 predictions with no tools or search. Questions were grouped by prompt, with up to 38 shuffled answers per request and a limit of ten for Raven. Models saw the original submissions without the source model or outcome. Confirmed corrections count at the final awarded tier. The 285 blanks count only in all-slot accuracy and the full tier counts. Decision intervals use 2,000 whole-day bootstrap samples.

## Run the Next.js leaderboard

The [live leaderboard](https://krillionbench-nine.vercel.app/) opens on the 38 LLMs. Select **Decision model** for the answer-selection study. Click a score, time or cost header to sort. Hover or focus a heatmap square for the daily score. Select it to see the seven point awards and rank for that game. Use the arrow keys to move between squares.

With Node.js 22 and npm installed, run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000/). The app reads the score files from this repository and requires no API keys or environment variables. `npm run build` writes a static export to `out/`. The Vercel configuration publishes only that directory.

## Explore offline

Clone this repository and run the following commands from its root with Python 3.11 or newer. Both scripts use only the standard library.

```sh
python3 dashboard.py
python3 verify.py
```

Open the simplified standalone `leaderboard.html` and expand a model for its 50 daily scores and rarity counts. Select **Decision model** for the five-model scores and expand a row for recall by tier. The original 29-endpoint study is available below the table. The verifier recomputes the rankings, intervals and paired tests from the daily scores. It also checks that each model’s rarity counts reproduce its total points across all 50 games. Verifying individual submissions would require the original game records.

## LLM results

API time sums the durations of the seven retained responses per game, including recorded transport waits. It can differ from elapsed time when calls overlap. USD per game covers model usage for those responses. A ≥ marks a lower bound because some usage went unreported. Browser costs are excluded.

| Rank | Model | Mean / 700 | 95% interval | API s/game | USD/game |
| ---: | :--- | ---: | ---: | ---: | ---: |
| 1 | `google/gemini-4-neon` | 571.0 | 560.1–580.2 | 124.4 | $0.12105 |
| 2 | `google/gemini-4-hydrogen` | 568.2 | 556.3–578.5 | 76.8 | $0.04758 |
| 3 | `google/gemini-helium` | 564.6 | 553.1–575.4 | 35.7 | ≥$0.03850 |
| 4 | `alibaba/qwen4-max` | 563.9 | 551.5–575.0 | 90.3 | ≥$0.02632 |
| 5 | `spacexai/grok-4.7` | 562.1 | 550.3–573.5 | 235.5 | ≥$0.10175 |
| 6 | `openai/gpt-6.3-astra` | 559.7 | 549.0–569.4 | 20.3 | $0.01268 |
| 7 | `openai/gpt-6-sol` | 559.5 | 546.5–571.4 | 28.3 | $0.01138 |
| 8 | `openai/gpt-6-astra` | 557.9 | 544.3–570.3 | 36.4 | $0.03777 |
| 9 | `google/gemini-3.6-flash` | 555.1 | 543.0–566.2 | 55.9 | $0.02125 |
| 10 | `openai/gpt-6.1-terra` | 555.0 | 541.7–567.3 | 44.2 | ≥$0.00553 |
| 11 | `openai/gpt-6.1-sol` | 551.2 | 536.5–565.5 | 51.9 | $0.00990 |
| 12 | `anthropic/claude-opus-5.5` | 545.9 | 534.4–556.9 | 25.4 | $0.03595 |
| 13 | `deepseek/deepseek-v4-pro-0813` | 541.4 | 527.5–554.3 | 198.7 | $0.07820 |
| 14 | `spacexai/grok-4.6` | 534.6 | 520.2–548.1 | 123.0 | ≥$0.04212 |
| 15 | `deepseek/deepseek-v4.1-flash-1017` | 534.1 | 516.4–549.7 | 23.1 | ≥$0.00521 |
| 16 | `deepseek/deepseek-v4.1-flash-1214` | 531.8 | 514.7–548.2 | 27.3 | ≥$0.00446 |
| 17 | `google/gemini-3.1-pro-preview` | 529.9 | 516.4–542.8 | 123.0 | ≥$0.08305 |
| 18 | `openai/gpt-6-luna` | 527.4 | 511.4–542.0 | 25.7 | $0.00067 |
| 19 | `google/gemini-3.5-flash-lite` | 521.1 | 505.8–535.4 | 49.9 | $0.01462 |
| 20 | `moonshotai/kimi-k3.1-pro` | 516.7 | 495.8–536.2 | 36.9 | $0.03580 |
| 21 | `spacexai/grok-4.5` | 516.1 | 503.0–529.0 | 115.8 | ≥$0.03261 |
| 22 | `openai/gpt-6.2-astra` | 514.4 | 495.0–533.1 | 15.1 | $0.00736 |
| 23 | `zai/glm-5.4` | 511.5 | 491.5–530.0 | 13.5 | ≥$0.00328 |
| 24 | `google/gemini-3.8-flash` | 511.3 | 493.7–528.2 | 64.2 | $0.01498 |
| 25 | `spacexai/grok-4.3` | 502.9 | 486.3–519.4 | 93.1 | ≥$0.01592 |
| 26 | `zai/glm-5.3` | 488.8 | 463.1–511.4 | 10.7 | ≥$0.00368 |
| 27 | `alibaba/qwen3.7-plus` | 482.6 | 462.2–502.1 | 130.0 | ≥$0.01175 |
| 28 | `google/gemini-4-carbon` | 480.6 | 462.1–498.3 | 36.4 | ≥$0.00838 |
| 29 | `openai/gpt-6.2-sol` | 470.9 | 451.7–489.1 | 9.5 | $0.00164 |
| 30 | `zai/glm-5.3-flash` | 439.9 | 418.5–460.3 | 10.3 | ≥$0.00030 |
| 31 | `alibaba/qwen4-35b-a3b` | 437.9 | 414.2–460.3 | 81.3 | ≥$0.00237 |
| 32 | `alibaba/qwen3.8-flash` | 428.0 | 401.4–453.2 | 62.2 | ≥$0.00268 |
| 33 | `alibaba/qwen3.8-omni-flash` | 422.3 | 402.6–441.2 | 115.4 | ≥$0.00319 |
| 34 | `spacexai/grok-4.20-reasoning` | 419.7 | 402.9–435.9 | 182.2 | ≥$0.05301 |
| 35 | `anthropic/claude-fable-5.2` | 400.6 | 372.9–429.6 | 23.4 | $0.03146 |
| 36 | `anthropic/claude-sonnet-5.5` | 322.6 | 298.7–345.5 | 9.8 | $0.00482 |
| 37 | `anthropic/claude-haiku-5.5` | 307.6 | 281.5–333.5 | 6.8 | $0.00029 |
| 38 | `spacexai/grok-4.20-non-reasoning` | 275.2 | 250.3–301.4 | 8.3 | ≥$0.00155 |

## How the games ran

- Every model received the same 350 distinct questions from Daily Dives #105–154. Each request included one question with the same instructions. Models had no tools, search or conversation history.
- The runner submitted responses through the game interface and recorded the final score shown by Krillion. Invalid responses scored zero. Accepted corrections counted at the displayed value.
- The evaluation ran in batches. Valid late responses counted. When output limits cut off a response, the runner retried with a higher limit and replayed the affected game. This also covered two ambiguous replies at the limit. The replacement game counted even when its score fell. Kimi joined later with the higher limit from the start. The rolling Chat Latest alias is excluded.
- The results describe these model endpoints and these 50 games. Provider behavior, game scoring and pricing can change.

## Reading the data

| File | Rows | Contents |
| --- | ---: | --- |
| [leaderboard.csv](data/leaderboard.csv) | 38 | Mean scores, intervals, rank, time, usage and outcome counts. The separate total_cost field includes recorded superseded attempts. |
| [game_scores.csv](data/game_scores.csv) | 38 | One row per model with a column for each daily score. |
| [rarity.csv](data/rarity.csv) | 304 | Eight tiers per model. Shares include all 350 slots, including blanks. |
| [pairwise.csv](data/pairwise.csv) | 703 | Matched score differences, wins, ties, intervals and raw and adjusted p-values. Positive differences favor model A. |
| [decisions.csv](data/decisions.csv) | 29 | Macro F1, exact accuracy, point error, timings and cost per endpoint. |
| [decisions.json](data/decisions.json) | 29 + 5 | Aggregate statistics and confusion matrices for both decision studies. Rows are actual tiers and columns are predicted tiers. |
| [selection.csv](data/selection.csv) | 5 | Game leaderboard, tier prediction metrics, timings and cost. |
| [run_scores.csv](data/run_scores.csv) | 1,900 | Seven point awards for each LLM and dive. |
| [standings.csv](data/standings.csv) | 38 | Model display names and previous LLM scores and ranks, when available. |
| [selection_games.csv](data/selection_games.csv) | 250 | One final score per model and day. |

Each game score interval uses 5,000 bootstrap samples of whole days with seed 42137. Pairwise comparisons use daily differences, exact two-sided sign-flip tests and Holm adjustment across all 703 comparisons. **398 pairs** met the adjusted 5% threshold. The intervals are unadjusted. Related topics across days may make the intervals too narrow.

## License

This independent, scores-only release includes the analysis code and aggregate score tables under the [MIT License](LICENSE). Krillion and provider names belong to their respective owners. Game prompts, individual responses, screen captures, recordings and account data are excluded.

The [LLM logos](public/logos/README.md), [decision provider logos](public/decision-logos/README.md), [Inter](public/fonts/Inter-LICENSE) and [VT323](public/fonts/OFL.txt) are covered by their respective licenses and trademark rights.
