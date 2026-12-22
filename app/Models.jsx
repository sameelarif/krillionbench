'use client';

import { useState } from 'react';
import useReorder from './useReorder';

const providers = {
  anthropic: ['Anthropic', 'anthropic'],
  deepseek: ['DeepSeek', 'deepseek-color'],
  google: ['Gemini', 'gemini-color'],
  spacexai: ['Grok', 'xai'],
  moonshotai: ['Moonshot AI', 'kimi'],
  openai: ['OpenAI', 'openai'],
  alibaba: ['Qwen', 'qwen-color'],
  zai: ['Z.ai', 'zai'],
};

function brand(model) {
  return providers[model.split('/')[0]] ?? ['Other', null];
}

export function provider(model) {
  return brand(model)[0];
}

const tones = {
  'One in a Krillion': '#ffd166',
  'Deep Cut': '#9d7bff',
  Rare: '#ff5252',
  Schooler: '#4de3ff',
  'Too Clever': '#ff9f43',
  Plankton: '#8fa3c4',
  'Nothing Landed': '#3d4f6e',
  Blank: '#5d739c',
};

const bands = [
  [550, '550+', 'One in a Krillion'],
  [500, '500–549', 'Deep Cut'],
  [450, '450–499', 'Rare'],
  [400, '400–449', 'Schooler'],
  [350, '350–399', 'Too Clever'],
  [0, 'Below 350', 'Plankton'],
];

export function ScoreBands() {
  return (
    <div id="score-bands" aria-label="Average score color scale">
      <span className="minor">Mean score</span>
      {bands.map(([lower, label, tier]) => (
        <span key={lower} title={tier + ' color'}>
          <i aria-hidden="true" className="dot" style={{ '--tone': tones[tier] }} />{label}
        </span>
      ))}
    </div>
  );
}

function Movement({ row }) {
  const delta = row.previous_rank - row.rank;
  const direction = delta > 0 ? 'up' : delta < 0 ? 'down' : 'unchanged';
  return (
    <>
      <span className={'rank-change ' + direction} aria-hidden="true">
        {delta === 0 ? '–' : <>
          <svg width="11" height="13" viewBox="0 0 12 14" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 12V2M2 6l4-4 4 4" />
          </svg>
          {Math.abs(delta)}
        </>}
      </span>
      <span className="rank-tip" id={'prior-' + row.rank} role="tooltip">
        Previous score <b>{row.previous_score.toFixed(2)}</b> · #{row.previous_rank} → #{row.rank}
      </span>
    </>
  );
}

function Breakdown({ row }) {
  const [day, setDay] = useState(0);
  return (
    <>
      <div className="rarities">
        <div className="row">
          <strong>Answer rarity · {row.rarities[0].slots} prompts</strong>
          <span>Shares include blanks.</span>
        </div>
        <div className="bins" role="group" aria-label="Answer counts by rarity">
          {row.rarities.map(({ rarity, points, share, count, corrections }) => (
            <div key={rarity} className="bin" style={{ '--tone': tones[rarity] }}
              title={count + ' answers · ' + corrections + ' corrected'}>
              <span className="bin-name"><i aria-hidden="true" className="dot" />{rarity}</span>
              <span className="tier-points">{points} pts</span>
              <span className="bin-track" aria-hidden="true">
                <i style={{ width: (share * 100) + '%', minWidth: count ? 1 : 0 }} />
              </span>
              <b>{count}</b>
              <span className="bin-percent">{(share * 100).toFixed(1)}%</span>
            </div>
          ))}
        </div>
      </div>
      <div className="row">
        <select aria-label="Daily Dive" value={day} onChange={e => setDay(Number(e.target.value))}>
          {row.days.map((score, i) => (
            <option key={i} value={i}>Dive #{105 + i} · {score} pts</option>
          ))}
        </select>
        <b aria-live="polite">{row.days[day]} / 700</b>
        <span className="help">95% interval for the mean · {row.ci_low.toFixed(1)}–{row.ci_high.toFixed(1)}</span>
      </div>
    </>
  );
}

function ModelRow({ row, open, toggle }) {
  const [lab, icon] = brand(row.model);
  const colorIcon = icon?.endsWith('-color');
  const color = tones[bands.find(([lower]) => row.score >= lower)[2]];
  const first = row.rank === 1;
  const previous = row.previous_rank != null && row.previous_score != null;
  const digits = row.cost < 0.0001 ? 7 : row.cost < 0.01 ? 5 : 4;
  return (
    <>
      <tr data-reorder={row.model} className={['select', first && 'winner', open && 'open'].filter(Boolean).join(' ')}
        style={{ '--score-color': color, '--rank-color': color }} onClick={toggle}>
        <td>{row.rank}</td>
        <td className="left">
          <button className="model" aria-expanded={open}
            aria-describedby={previous ? 'prior-' + row.rank : undefined}
            title={previous ? undefined : row.model}>
            {icon && <span className={colorIcon ? 'tag color' : 'tag'} aria-hidden="true">
              <img src={'/logos/' + icon + '.svg'} width="22" height="22" alt=""
                style={colorIcon ? undefined : { filter: 'brightness(0) invert(1)' }} />
            </span>}
            <span className="model-name">
              {row.name}{previous && <Movement row={row} />}
              <small>{lab}{row.corrections > 0 && ' · ' + row.corrections + ' corrected'}</small>
            </span>
            {first && <img className="champion" src="/champion.svg" alt="Top score · crowned krill" />}
          </button>
        </td>
        <td className="judge"><div className="grade">
          <span className="track"><i style={{ width: (row.score / 7) + '%' }} /></span>
          <b>{row.score.toFixed(2)}</b>
        </div></td>
        <td><span className="mini-label">{row.rounds} dives · </span>{row.seconds.toFixed(2)}s</td>
        <td>{row.cost_unreported_count > 0 && '≥'}${row.cost ? row.cost.toFixed(digits) : '0'}</td>
        <td>{row.rounds}</td>
        <td className="arrow" aria-hidden="true">{open ? '−' : '+'}</td>
      </tr>
      {open && <tr data-reorder={row.model + "-detail"}><td className="detail" colSpan={7}><Breakdown row={row} /></td></tr>}
    </>
  );
}

const columns = { score: 'Score / 700', seconds: 'Time', cost: 'Cost / USD' };

export function Models({ rows, filter = 'All' }) {
  const [sort, setSort] = useState('score');
  const [ascending, setAscending] = useState(false);
  const [selected, setSelected] = useState(null);
  const listRef = useReorder(sort + ':' + ascending);
  const visible = rows
    .filter(row => filter === 'All' || provider(row.model) === filter)
    .sort((a, b) => ascending ? a[sort] - b[sort] : b[sort] - a[sort]);

  function sortBy(field) {
    setAscending(sort === field ? !ascending : field !== 'score');
    setSort(field);
  }

  return (
    <div className="scroll">
      <table id="board" className="with-bars" aria-label="Language model results">
        <thead><tr>
          <th scope="col">#</th>
          <th scope="col" className="left">Model</th>
          {Object.entries(columns).map(([field, label]) => (
            <th key={field} scope="col" className={field === 'score' ? 'judge' : undefined}
              data-sort={field} aria-sort={sort === field ? (ascending ? 'ascending' : 'descending') : undefined}>
              <button onClick={() => sortBy(field)}>
                {label}{sort === field && (ascending ? ' ↑' : ' ↓')}
              </button>
            </th>
          ))}
          <th scope="col" id="board-count">Dives</th>
          <th scope="col" aria-label="Details" />
        </tr></thead>
        <tbody ref={listRef}>{visible.map(row => (
          <ModelRow key={row.model} row={row} open={selected === row.model}
            toggle={() => setSelected(selected === row.model ? null : row.model)} />
        ))}</tbody>
      </table>
    </div>
  );
}
