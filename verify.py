"""Recompute the published statistics from daily game totals, offline."""
import csv
import json
import random
from collections import Counter, defaultdict
from itertools import combinations
from pathlib import Path

DATA = Path(__file__).resolve().parent / "data"
DAYS = [f"daily-{day}" for day in range(105, 155)]
N = len(DAYS)
TIERS = {"One in a Krillion": 100, "Deep Cut": 85, "Rare": 60, "Schooler": 30,
         "Too Clever": 15, "Plankton": 10, "Nothing Landed": 0, "Blank": 0}


def rows(name):
    with (DATA / name).open(encoding="utf-8", newline="") as stream:
        return list(csv.DictReader(stream))


def check(condition, message):
    if not condition:
        raise ValueError(message)


def draws():
    # Paired models share the same day indices in each replicate.
    rng = random.Random(42137)
    return [rng.choices(range(N), k=N) for _ in range(5000)]


def interval(values, samples):
    sums = sorted(sum(map(values.__getitem__, indices)) for indices in samples)
    tail = len(sums) // 40
    return sums[tail] / N, sums[-tail - 1] / N


def sign_flip(diffs):
    """Count every sign assignment by its sum, including ties."""
    counts = {0: 1}
    for delta in diffs:
        updated = defaultdict(int)
        for total, count in counts.items():
            updated[total + delta] += count
            updated[total - delta] += count
        counts = updated
    cutoff = abs(sum(diffs))
    extreme = sum(count for total, count in counts.items() if abs(total) >= cutoff)
    return extreme / (2 ** len(diffs))


def compare(row, **expected):
    for column, value in expected.items():
        check(float(row[column]) == value, f"{row.get('model', row.get('a'))} "
              f"{column} was {row[column]}, expected {value}")


def verify_runs(scores, bins):
    """Validate the seven numeric awards in each LLM game without any answer text."""
    columns = ["model", "day", "p1", "p2", "p3", "p4", "p5", "p6", "p7"]
    allowed = {str(value) for value in TIERS.values()}
    totals = {(model, day.removeprefix("daily-")): value
              for model, values in scores.items() for day, value in zip(DAYS, values)}
    counts = defaultdict(Counter)
    with (DATA / "run_scores.csv").open(encoding="utf-8", newline="") as stream:
        records = csv.reader(stream, strict=True)
        check(next(records, []) == columns, "Unexpected run score columns")
        for record in records:
            check(len(record) == len(columns), "Unexpected run score field count")
            model, day, *awards = record
            check((model, day) in totals, "Duplicate or unknown model and day")
            check(all(value in allowed for value in awards), "Unexpected point value")
            points = list(map(int, awards))
            check(sum(points) == totals.pop((model, day)), "Daily score mismatch")
            counts[model].update(points)
    check(not totals and len(scores) * N == 1900, "Expected 1,900 unique games")
    for model, tiers in bins.items():
        expected = Counter()
        for tier in tiers:
            # Blank answers and invalid submissions both earn zero.
            expected[int(tier["points"])] += int(tier["count"])
        check(counts[model] == expected, "Award counts disagree with rarity counts")


def verify():
    games = rows("game_scores.csv")
    scores = {r["model"]: [int(r[d]) for d in DAYS] for r in games}
    check(len(scores) == len(games) == 38, "Expected 38 unique models")
    check(all(0 <= s <= 700 for v in scores.values() for s in v), "Score out of range")
    for r in games:
        compare(r, games=N, mean_700=sum(scores[r["model"]]) / N)

    samples = draws()
    order = sorted(scores, key=lambda m: (-sum(scores[m]), m))
    board = rows("leaderboard.csv")
    check([r["model"] for r in board] == order, "Leaderboard order mismatch")
    totals = [sum(scores[m]) for m in order]
    by_model = {r["model"]: r for r in games}
    for row in board:
        model = row["model"]
        game = by_model[model]
        values = scores[model]
        low, high = interval(values, samples)
        compare(row, rank=totals.index(sum(values)) + 1, rounds=N, unique_rounds=N,
                live=N, score=sum(values) / N, ci_low=low, ci_high=high,
                seconds=float(game["seconds_per_game"]), cost=float(game["usd_per_game"]),
                elapsed_seconds=float(game["game_elapsed_seconds"]),
                cost_unreported_count=int(game["cost_unreported_count"]))

    bins = defaultdict(list)
    for r in rows("rarity.csv"):
        bins[r["model"]].append(r)
        compare(r, points=TIERS[r["rarity"]], slots=N * 7, share=int(r["count"]) / (N * 7))
    check(set(bins) == set(scores), "Rarity roster mismatch")
    for row in board:
        model = row["model"]
        tiers = bins[model]
        check(Counter(r["rarity"] for r in tiers) == Counter(TIERS.keys()), model)
        check(sum(int(r["count"]) for r in tiers) == N * 7, model)
        check(sum(int(r["count"]) * int(r["points"]) for r in tiers) == sum(scores[model]), model)
        compare(row, corrections=sum(int(r["corrections"]) for r in tiers))

    verify_runs(scores, bins)
    pairs = rows("pairwise.csv")
    keys = {(r["a"], r["b"]) for r in pairs}
    check(len(pairs) == len(keys) and keys == set(combinations(sorted(scores), 2)),
          "Missing or duplicate model pairs")
    for row in pairs:
        diffs = [a - b for a, b in zip(scores[row["a"]], scores[row["b"]])]
        low, high = interval(diffs, samples)
        compare(row, n=N, boards=N, diff=sum(diffs) / N, ci_low=low, ci_high=high,
                wins_a=sum(d > 0 for d in diffs), wins_b=sum(d < 0 for d in diffs),
                ties=diffs.count(0), p=sign_flip(diffs))

    # Holm step-down correction across the full family of comparisons.
    adjusted = 0
    for i, row in enumerate(sorted(pairs, key=lambda r: float(r["p"]))):
        adjusted = max(adjusted, min(1, (len(pairs) - i) * float(row["p"])))
        compare(row, p_adjusted=adjusted)
    print(f"Verified {len(scores)} models, {N * len(scores):,} games and {len(pairs)} pairs.")


def verify_decisions():
    """Reconstruct prediction scores from aggregate counts without individual answers."""
    data = json.loads((DATA / "decisions.json").read_text())
    table = rows("decisions.csv")
    labels = data["labels"]
    check(labels[0] == "Blank" and set(labels) == set(TIERS), "Unexpected tiers")
    support = Counter()
    for row in rows("rarity.csv"):
        support[row["rarity"]] += int(row["count"])
    counts = [support[t] for t in labels]
    check(counts == data["support"], "Mismatch with the game results")
    n = sum(counts[1:])
    check(len(table) == len(data["models"]) == len({r["model"] for r in table}) == 29,
          "Unexpected decision roster")
    last = 1
    for rank, (row, model) in enumerate(zip(table, data["models"]), 1):
        check(row["model"] == model["model"], "Model ID mismatch")
        matrix = model["matrix"]
        check([sum(line) for line in matrix] == counts and
              all(len(line) == len(labels) and all(isinstance(x, int) and x >= 0 for x in line)
                  for line in matrix), "Invalid confusion matrix")
        # The first row represents blank submissions. A blank prediction
        # on a real submission still counts as a miss.
        hits = sum(matrix[i][i] for i in range(1, len(labels)))
        predicted = list(map(sum, zip(*matrix[1:])))
        f1 = [2 * matrix[i][i] / (counts[i] + predicted[i])
              for i in range(1, len(labels)) if counts[i]]
        macro = sum(f1) / len(f1)
        check(macro <= last, "Decision ranking out of order")
        last = macro
        error = sum(value * abs(TIERS[labels[i]] - TIERS[labels[j]])
                    for i, line in enumerate(matrix[1:], 1) for j, value in enumerate(line))
        for record in (row, model):
            compare(record, rank=rank, n=sum(counts), hits=hits, macro_f1=macro,
                    accuracy=hits / n, all_accuracy=(hits + matrix[0][0]) / sum(counts),
                    point_mae=error / n)
    print(f"Verified {len(table)} decision endpoints and {sum(counts) * len(table):,} predictions.")


def verify_selection():
    """Verify the full-list study using only daily totals and aggregate tier counts."""
    data = json.loads((DATA / "decisions.json").read_text())["selection"]
    games = rows("selection_games.csv")
    table = rows("selection.csv")
    labels = data["labels"]
    check(data["points"] == [TIERS[t] for t in labels], "Tier point mismatch")
    check(len(table) == len(data["models"]) == 5, "Unexpected selection roster")
    ids = [r["model"] for r in table]
    check(len(set(ids)) == 5 and len(games) == 250, "Unexpected score count")
    totals = {(r["model"], int(r["day"])): int(r["score"]) for r in games}
    check(set(totals) == {(m, day) for m in ids for day in range(105, 155)},
          "Missing or duplicate score")
    check(all(0 <= score <= 700 for score in totals.values()), "Invalid final score")
    sums = {m: sum(totals[m, d] for d in range(105, 155)) for m in ids}
    means = {m: sums[m] / N for m in ids}
    check(ids == sorted(ids, key=lambda m: (-means[m], m)), "Selection order mismatch")
    counts = data["support"]
    n = sum(counts)
    check(n == data["slots"] == 3199333 and n * 5 == data["n_predictions"],
          "Incorrect full-list coverage")
    for row, model in zip(table, data["models"]):
        m = row["model"]
        check(m == model["model"] and row["name"] == model["name"], "Endpoint mismatch")
        matrix = model["matrix"]
        check([sum(r) for r in matrix] == counts and
              all(len(r) == len(labels) and all(type(v) is int and v >= 0 for v in r)
                  for r in matrix), "Invalid prediction counts")
        predicted = list(map(sum, zip(*matrix)))
        f1 = [2 * matrix[i][i] / (c + predicted[i]) for i, c in enumerate(counts) if c]
        hits = sum(matrix[i][i] for i in range(len(counts)))
        awards = model["awards"]
        check(len(awards) == len(labels) and sum(awards) == 350 and
              sum(x * pts for x, pts in zip(awards, data["points"])) == sums[m],
              "Award totals do not match game scores")
        for item in (row, model):
            compare(item, score=means[m], games=N, perfect_answers=awards[-1],
                    rank=1 + sum(v > means[m] for v in means.values()),
                    accuracy=hits / n, macro_f1=sum(f1) / len(f1))
    print(f"Verified 250 selection games and {n * len(ids):,} full-list predictions.")


if __name__ == "__main__":
    verify()
    verify_decisions()
    verify_selection()
