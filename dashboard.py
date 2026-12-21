"""Generate a self-contained, offline score explorer from the public CSVs."""
from collections import defaultdict
from html import escape
from pathlib import Path

from verify import DAYS, TIERS, rows

COLORS = ["#ffd05b", "#bf8aff", "#ff6578", "#48e3ef",
          "#47dfa5", "#86baff", "#9aadc8", "#617795"]


def model_row(row, games, tiers):
    model = escape(row["model"])
    rank = int(row["rank"])
    score = float(row["score"])
    floor = "≥" if int(row["cost_unreported_count"]) else ""
    color = COLORS[min(5, int((rank - 1) * 6 / 38))]
    daily = []
    for day in DAYS:
        points = int(games[day])
        label = f'Dive #{day[6:]} · {points} points'
        daily.append(f'<i title="{label}" aria-label="{label}" style="height:{points / 7:.2f}%"></i>')
    counts = []
    for tier, color_code in zip(TIERS, COLORS):
        count = int(tiers[tier]["count"])
        share = float(tiers[tier]["share"])
        counts.append(f'<div class="bin"><span>{tier}</span>'
                      f'<b style="background:{color_code};width:{share:.4%}"></b>'
                      f'<span>{count}</span></div>')
    return f"""
    <details style="--ink:{color}">
      <summary class="row">
        <span class="rank">{rank:02}</span><strong>{model}</strong>
        <div class="track"><b style="width:{score / 700:.3%}"></b></div>
        <em>{score:.1f}</em><span>{float(row["seconds"]):.1f}s</span>
        <span>{floor}${float(row["cost"]):.5f}</span>
      </summary>
      <div class="panels">
        <section>
          <h2>Final scores · out of 700</h2>
          <div class="series">{''.join(daily)}</div>
          <div class="axis"><span>#105</span><span>#154</span></div>
          <p>95% interval for the mean &nbsp; {float(row["ci_low"]):.1f} – {float(row["ci_high"]):.1f}</p>
        </section>
        <section><h2>Rarity · 350 slots</h2>{''.join(counts)}</section>
      </div>
    </details>"""


PAGE = """<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>KrillionBench · Scores</title>
<style>
*{box-sizing:border-box}
body{background:#070f1d;color:#ecf4ff;font:15px/1.5 system-ui,sans-serif;margin:auto;
  padding:5vw 4vw 8vw;max-width:1180px;font-variant-numeric:tabular-nums}
header{margin-bottom:36px}
h1{font:700 clamp(38px,7vw,80px)/1.05 Georgia,serif;letter-spacing:-.05em;margin:12px 0}
p,.axis,.rank{color:#adbed5}
.kicker,h2,.labels{font:600 12px/1.5 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.09em}
.kicker,h2{color:#66e8f4}
.row{display:grid;grid-template-columns:34px minmax(260px,1fr) 24% 74px 80px 105px;gap:10px;
  align-items:center;text-align:right;padding:13px 12px}
.row :nth-child(-n+2){text-align:left}
.labels{color:#adbed5;border-bottom:1px solid #68778b}
summary{cursor:pointer;list-style:none}
summary::-webkit-details-marker{display:none}
summary:hover,details[open]{background:#101f36}
details{border-bottom:1px solid #243249;overflow-wrap:anywhere}
strong{font-size:14px;font-weight:550}
.track{background:#22314b}
b{display:block;height:8px;background:var(--ink)}
em{color:var(--ink);font:700 19px ui-monospace,monospace}
.panels{display:grid;grid-template-columns:1fr 1fr;gap:4%;padding:4px 22px 24px;font-size:13px}
h2{margin:12px 0}
.series{display:flex;gap:2px;align-items:end;height:130px;border-bottom:1px solid #657592;
  background:repeating-linear-gradient(#34435a 0 1px,transparent 1px 25%)}
i{background:var(--ink);flex:1}i:hover{background:white}
.axis,.bin{display:flex;align-items:center;justify-content:space-between}
.bin{display:grid;grid-template-columns:128px 1fr 32px;line-height:1.9}
.bin :last-child{text-align:right}
footer{font-size:13px;margin-top:26px}
@media(max-width:850px){.row{grid-template-columns:26px 1fr 62px 72px 96px}.track,.row :nth-child(3){display:none}}
@media(max-width:680px){
 .row{grid-template-columns:24px 1fr 66px 90px;font-size:13px;gap:4px 7px;padding:12px 4px}
 .row strong{grid-column:2/4}.row em{grid-area:1/4}.row .track{display:block;grid-area:2/1/3/3}
 .row span:nth-last-child(2){grid-area:2/3}.row span:last-child{grid-area:2/4}
 .labels{display:none}.panels{display:block;padding:0 12px 18px}
 summary.row span{white-space:nowrap}
 summary.row span:nth-last-child(2)::before{content:'API ';font-size:10px;color:#adbed5}
}
</style>
<header><div class="kicker">38 LLMs / 5 selectors / 50 dives</div>
<h1>KrillionBench</h1>
<p>LLMs generated their own answers. Decision models chose from shuffled lists with scores hidden. Both groups played the same 50 dives without tools or search.</p></header>
<main>
<div class="kd-context">
 <div class="kd-game-controls"><h2>Leaderboard</h2></div>
 <!--kd-controls-->
</div>
<div class="kd-bar" id="kd-game-bar">
 <div class="kd-legend">
  <div class="kd-game-controls kd-muted">Mean final score out of 700. Expand any model for daily scores and rarity counts.</div>
  <!--kd-caption-->
 </div>
 <!--kd-tabs-->
</div>
<div class="row labels"><span>#</span><span>Model</span><span>Mean score</span>
<span>/ 700</span><span>API</span><span>USD</span></div>
<!-- models -->
</main>
<footer id="game-footer"><p>API time and model cost are averages per game. ≥ marks a lower bound where usage was missing.
Each bar in the daily chart represents one game. Hover for its score.</p></footer></html>"""


def render():
    games = {r["model"]: r for r in rows("game_scores.csv")}
    tiers = defaultdict(dict)
    for item in rows("rarity.csv"):
        tiers[item["model"]][item["rarity"]] = item
    body = "".join(model_row(r, games[r["model"]], tiers[r["model"]])
                   for r in rows("leaderboard.csv"))
    page = PAGE.replace("<!-- models -->", body)
    summary = Path(__file__).resolve().parent / "data/decisions.json"
    if summary.is_file():
        from decision_view import attach
        page = attach(page, summary, '<div class="row labels">', '</main>')
    return page


if __name__ == "__main__":
    output = Path("leaderboard.html")
    output.write_text(render(), encoding="utf-8")
    print(output.resolve().as_uri())
