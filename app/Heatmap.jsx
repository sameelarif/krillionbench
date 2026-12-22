"use client";

import { useEffect, useState, useRef } from "react";
import useReorder from "./useReorder";

const dayFormat = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", timeZone: "UTC",
});
const dives = Array.from({ length: 50 }, (_, i) => ({
  number: 105 + i, date: dayFormat.format(Date.UTC(2026, 9, 28 + i)),
}));

function tile(score) {
  const level = (score / 700) ** 2;
  const rgb = [18, 39, 53].map((start, i) =>
    Math.round(start + ([105, 232, 237][i] - start) * level));
  return { background: "rgb(" + rgb.join(",") + ")" };
}

// One persistent set of guides moves between cells without re-rendering the table.
// Include each cell's padding in its hit area so the gutters never drop the tooltip.
function bindHeatmap(grid, tip) {
  const guides = tip.previousElementSibling;
  const lines = guides.children;
  let active, pointer, dismissed = false;
  function label(cell, enabled) {
    const row = cell.parentElement;
    row.classList.toggle("heat-row", enabled);
    row.closest("table").tHead.rows[0].cells[cell.cellIndex].classList.toggle("heat-col", enabled);
  }
  function clear() {
    if (active?.isConnected) label(active, false);
    active = pointer = null;
    tip.hidden = guides.hidden = true;
  }
  function move(element, x, y) {
    element.style.transform = "translate3d(" + x + "px," + y + "px,0)";
  }
  function place(cell, slide) {
    const button = cell.querySelector("button");
    const box = cell.getBoundingClientRect();
    const bounds = grid.getBoundingClientRect();
    const [model, date, dive, score] = button.getAttribute("aria-label").split(" · ");
    tip.firstElementChild.textContent = model;
    tip.querySelector("span").textContent = date + " · " + dive;
    tip.querySelector("strong").textContent = score;
    tip.classList.toggle("heat-slide", slide);
    guides.classList.toggle("heat-slide", slide);
    tip.hidden = guides.hidden = false;
    const x = box.left + (box.width - tip.offsetWidth) / 2;
    const y = box.top < tip.offsetHeight + 18 ? box.bottom + 9 : box.top - tip.offsetHeight - 9;
    move(tip, Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, x)), y);
    guides.style.left = bounds.left + "px";
    guides.style.top = bounds.top + "px";
    guides.style.width = grid.clientWidth + "px";
    guides.style.height = grid.clientHeight + "px";
    guides.style.setProperty("--cell-w", box.width + "px");
    guides.style.setProperty("--cell-h", box.height + "px");
    const left = box.left - bounds.left, top = box.top - bounds.top;
    move(lines[0], 0, top);
    move(lines[1], left, 0);
    move(lines[2], left, top);
  }
  function show(event) {
    if (event.pointerType === "touch") return;
    if (dismissed && event.type !== "pointermove") return;
    dismissed = false;
    if (event.pointerType === "mouse") pointer = [event.clientX, event.clientY];
    else if (event.type === "focusin" || event.pointerType === "touch") pointer = null;
    const cell = event.target.closest("td");
    if (cell === active) return;
    if (!cell?.querySelector("button")) return clear();
    const slide = !!active?.isConnected;
    if (slide) label(active, false);
    active = cell;
    label(cell, true);
    place(cell, slide);
  }
  function key(event) {
    if (event.key === "Escape") {
      dismissed = true;
      return clear();
    }
    dismissed = false;
    const cell = event.target.closest("td");
    if (!cell) return;
    const row = cell.parentElement;
    const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    const next = row.parentElement.rows[row.sectionRowIndex + move[0]]?.cells[cell.cellIndex + move[1]];
    next?.querySelector("button")?.focus();
  }
  function scroll() {
    if (!active) return;
    if (pointer) {
      // A stationary mouse can cross cells when the user scrolls.
      const target = document.elementFromPoint(...pointer);
      if (!target || !grid.contains(target)) return clear();
      if (target.closest("td") !== active) return show({target});
    } else {
      const box = active.getBoundingClientRect();
      const target = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      if (!active.contains(target)) return clear();
    }
    place(active, false);
  }
  const controller = new AbortController();
  const options = { signal: controller.signal };
  for (const type of ["pointerover", "pointermove", "focusin"]) grid.addEventListener(type, show, options);
  grid.addEventListener("click", e => {
    const button = e.target.closest("td")?.querySelector("button");
    if (!button) return;
    // Route gutter clicks through the native button, just like Enter or a tap.
    if (!button.contains(e.target)) {
      e.stopPropagation();
      button.click();
      return;
    }
    dismissed = true;
    clear();
    button.focus({ preventScroll: true });
  }, { ...options, capture: true });
  grid.addEventListener("focusout", e => {
    if (!grid.contains(e.relatedTarget)) clear();
  }, options);
  grid.addEventListener("pointerleave", e => {
    if (e.pointerType !== "touch") clear();
  }, options);
  grid.addEventListener("keydown", key, options);
  window.addEventListener("scroll", scroll, { ...options, capture: true });
  window.addEventListener("resize", clear, options);
  document.addEventListener("pointerdown", e => {
    if (!grid.contains(e.target)) clear();
  }, options);
  return () => { controller.abort(); clear(); };
}

export default function Heatmap({ rows, onOpen }) {
  const [sort, setSort] = useState({ day: null, direction: -1 });
  const [jump, setJump] = useState("");
  const headers = useRef([]);
  const grid = useRef(null);
  const tip = useRef(null);
  const listRef = useReorder(sort.day + ":" + sort.direction);
  useEffect(() => bindHeatmap(grid.current, tip.current), [sort]);
  const scores = rows.flatMap(row => row.days);
  const average = scores.reduce((sum, n) => sum + n, 0) / scores.length;
  const peak = Math.max(...scores);
  const high = scores.filter(score => score >= 600).length;
  const ordered = sort.day === null ? rows : [...rows].sort(
    (a, b) => sort.direction * (a.days[sort.day] - b.days[sort.day]),
  );

  function sortDay(i) {
    setSort({ day: i, direction: sort.day === i ? -sort.direction : -1 });
    setJump(i);
  }

  function jumpTo(event) {
    const i = Number(event.target.value);
    setJump(i);
    headers.current[i].focus({ preventScroll: true });
    headers.current[i].scrollIntoView({ inline: "center", block: "nearest" });
  }

  return (
    <section id="chapters">
      <div className="row">
        <h2>LLM Daily Dive scores</h2>
        <div id="chapter-nav">
          <button id="reset-sort" disabled={sort.day === null}
            onClick={() => setSort({ day: null, direction: -1 })}>Sort by mean</button>
          <label>Jump to dive
            <select id="jump" value={jump} onChange={jumpTo}>
              <option disabled value="">Choose dive</option>
              {dives.map(({ number, date }, i) => (
                <option key={number} value={i}>#{number} · {date}</option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <dl className="heat-stats">
        <div><dt>Average</dt><dd>{average.toFixed(1)}<small>of 700</small></dd></div>
        <div><dt>Best score</dt><dd>{peak}<small>of 700</small></dd></div>
        <div><dt>600+ points</dt><dd>{high}<small>games</small></dd></div>
      </dl>
      <div className="row help">
        <span>Hover for scores. Select a square to open the run or a date to sort.</span>
        <span aria-label="Scores range from zero to seven hundred">0<i className="scale" />700</span>
      </div>
      <div className="scroll daily" id="chapter-grid" role="region" tabIndex={0} ref={grid}
        aria-label="Scores by model and Daily Dive">
        <table aria-label="All recorded dive scores">
          <thead><tr>
            <th scope="col">Model</th>
            {dives.map(({ number, date }, i) => {
              const sorted = sort.day === i;
              const [month, day] = date.split(" ");
              return (
                <th key={number} scope="col"
                  aria-sort={sorted ? (sort.direction > 0 ? "ascending" : "descending") : undefined}>
                  <button ref={el => { headers.current[i] = el; }} onClick={() => sortDay(i)}
                    aria-label={"Sort by Daily Dive #" + number + " · " + date} title={date + " · Dive #" + number}>
                    {(i === 0 || day === "1") && <span className="month">{month}</span>}{day}
                  </button>
                </th>
              );
            })}
          </tr></thead>
          <tbody ref={listRef}>
            {ordered.map((row, j) => (
              <tr key={row.model} data-reorder={row.model}>
                <th scope="row" title={row.name}>{row.name}</th>
                {row.days.map((score, i) => (
                  <td key={i}>
                    <button type="button" tabIndex={!i && !j ? 0 : -1} aria-haspopup="dialog"
                      onClick={() => onOpen(row.model, i)}
                      aria-label={[row.name, dives[i].date, "Dive #" + dives[i].number, score + " / 700"].join(" · ")}
                      style={tile(score)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="heat-guides" hidden aria-hidden="true">
        <div className="heat-row"/><div className="heat-column"/><div className="heat-cell"/>
      </div>
      <div className="heat-tip" ref={tip} hidden role="tooltip"><div/><span/><strong/></div>
    </section>
  );
}
