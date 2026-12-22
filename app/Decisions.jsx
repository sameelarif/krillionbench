'use client';

import { Fragment } from 'react';
import useReorder from './useReorder';

const names = {
  'typesafe-ai': 'TypeSafe AI', 'nace-ai': 'Nace AI', openai: 'OpenAI',
  subquadratic: 'Subquadratic', convaiinnovations: 'Convai Innovations',
  liquid: 'Liquid AI', heygen: 'HeyGen', scaledown: 'ScaleDown', langchain: 'LangChain',
};
const colors = ['#7389aa', '#9bacc7', '#86baff', '#47dfa5', '#4de3ff', '#ff6578', '#bf8aff', '#ffd166'];
const scoreColors = ['#ffd166', '#9d7bff', '#ff5252', '#4de3ff', '#ff9f43', '#8fa3c4'];
const pct = value => (100 * value).toFixed(1) + '%';
const fmt = value => value.toLocaleString('en-US');

export function DecisionControls({ study, games, sort, setSort }) {
  return (
    <div className="kd-judge-controls">
      <div className="kd-head">
        <h2>{games ? 'Answer selection' : 'Rarity prediction'}</h2>
        <select id="kd-sort" aria-label="Sort decision models" value={sort} onChange={e => setSort(e.target.value)}>
          {games && <option value="score">Score · highest</option>}
          <option value="macro_f1">Macro F1 · highest</option>
          <option value="accuracy">Accuracy · highest</option>
          <option value="point_mae">Point error · lowest</option>
          <option value="usd">Cost · lowest</option>
        </select>
      </div>
      <div className="kd-controls">
        <span id="kd-callout">{study.models.length} endpoints · {fmt(study.n_predictions)} predictions · ${study.cost.toFixed(2)} total</span>
      </div>
    </div>
  );
}

export function DecisionCaption({ games }) {
  return (
    <div className="kd-judge-controls kd-muted">
      {games ? 'Mean final score across 50 dives.' : 'Macro F1 weights all six observed tiers equally.'}{' '}
      <a href="#kd-method">How it works</a>
    </div>
  );
}

function Details({ study, games, model: m }) {
  const tiers = study.labels.map((label, i) => ({
    label, i, actual: study.support[i],
    predicted: m.matrix.reduce((sum, row) => sum + row[i], 0),
    recall: study.support[i] ? m.matrix[i][i] / study.support[i] : null,
  })).reverse();
  return (
    <div className="kd-info">
      <div className="kd-break kd-muted">
        <span>Tier</span><span className="kd-spacer" /><span>Actual</span><span>Pred.</span><span>Recall</span>
      </div>
      {tiers.map(({ label, i, actual, predicted, recall }) => (
        <div key={label} className="kd-break" style={{ '--accent': colors[i] }}>
          <span>{label}</span>
          <div className="kd-line"><span style={{ width: pct(recall ?? 0) }} /></div>
          <span>{fmt(actual)}</span><span>{fmt(predicted)}</span><span>{recall === null ? '—' : pct(recall)}</span>
        </div>
      ))}
      {games && <>
        <p>Game awards{tiers.filter(({ i }) => m.awards[i]).map(({ label, i }) => (
          <Fragment key={label}> · <span style={{ whiteSpace: 'nowrap', color: colors[i] }}>{fmt(m.awards[i])} {label}</span></Fragment>
        ))}</p>
        <p>{m.games} games · {m.corrections} corrected answers · {m.ties} of 350 prompts tied for top prediction · {m.point_mae.toFixed(2)} mean absolute point error</p>
      </>}
      <p>{fmt(m.hits)} correct {games ? 'tier predictions' : 'nonblank · ' + pct(m.all_accuracy) + ' accuracy including blanks'}
        {m.ci_low != null && <> · 95% F1 interval {pct(m.ci_low)}–{pct(m.ci_high)}</>}
      </p>
      <p>{m.model} · {fmt(m.requests)} batches · {(1000 * m.api_seconds / m.requests).toFixed(0)} ms per batch · ${m.usd.toFixed(5)} total</p>
    </div>
  );
}

function DecisionRow({ study, games, model: m, labels }) {
  const lab = m.model.split('/')[0];
  const accent = games
    ? scoreColors[[550, 500, 450, 400, 350, 0].findIndex(limit => m.score >= limit)]
    : colors[7 - Math.floor((m.rank - 1) * 6 / study.models.length)];
  return (
    <details data-model={m.model} data-reorder={m.model} style={{ '--accent': accent }}>
      <summary className="kd-grid">
        <span className="kd-rank">{m.rank}</span>
        <strong>
          <img className="kd-logo" src={'/decision-logos/' + lab + '.png'} width="34" height="34" alt="" />
          <span>{m.name}<small>{names[lab] || lab[0].toUpperCase() + lab.slice(1)}</small></span>
        </strong>
        <span className="kd-rate">
          <span className="kd-tag">{labels[0]}</span>
          <span className="kd-line"><span style={{ width: pct(games ? m.score / 700 : m.macro_f1) }} /></span>
          {games ? m.score.toFixed(2) : pct(m.macro_f1)}
        </span>
        <span className="kd-acc"><span className="kd-tag">{labels[1]}</span>{pct(games ? m.macro_f1 : m.accuracy)}</span>
        <span className="kd-mae"><span className="kd-tag">{labels[2]}</span>{games ? pct(m.accuracy) : m.point_mae.toFixed(2)}</span>
        <span className="kd-price"><span className="kd-tag">Cost</span>${m.usd.toFixed(3)}</span>
        <span className="kd-arrow" aria-hidden="true">⌄</span>
      </summary>
      <Details study={study} games={games} model={m} />
    </details>
  );
}

export function DecisionBoard({ study, games, setGames, sort }) {
  const listRef = useReorder(sort);
  const labels = games ? ['Score / 700', 'Macro F1', 'Accuracy'] : ['Macro F1', 'Accuracy', 'Pt error'];
  const direction = ['usd', 'point_mae'].includes(sort) ? 1 : -1;
  const sorted = [...study.models].sort((a, b) => direction * (a[sort] - b[sort]));
  function switchStudy() {
    setGames(!games);
    requestAnimationFrame(() => {
      document.getElementById('kd-sort')?.focus({ preventScroll: true });
      document.querySelector('.kd-context')?.scrollIntoView();
    });
  }
  return (
    <>
      <div className="kd-grid kd-labels">
        <div>#</div><div>Model</div>{labels.map(label => <div key={label}>{label}</div>)}<div>Cost</div><div />
      </div>
      <div id="kd-list" ref={listRef}>
        {sorted.map(m => <DecisionRow key={m.model} model={m} games={games} study={study} labels={labels} />)}
      </div>
      <div id="kd-method">
        {games ? (
          <div id="kd-selection-method">
            <h2>Choosing an answer</h2>
            <p>Models rated the same shuffled answer lists without seeing scores or using tools or search. Each batch held up to 38 candidates, or 114 for SubQ. Krillion scored the first answer tied for the highest predicted points.</p>
            <p>The score averages 50 final game totals. LLMs generated their own answers, while decision models chose from lists.</p>
          </div>
        ) : (
          <div id="kd-legacy-method">
            <h2>Predicting rarity</h2>
            <p>Each endpoint predicted rarity for 13,300 answer slots across 350 prompts. Models saw shuffled answers without scores, corrections, model names, tools or search.</p>
            <p>Rankings cover 13,015 submissions, using the final tiers Krillion awarded. Expanded counts include 285 blanks. Point error measures the average absolute difference on the 0–100 scale.</p>
          </div>
        )}
        <p>Macro F1 averages the F1 scores for the six observed tiers equally. Accuracy measures the share of correct tier predictions. Cost covers all model requests and excludes browser fees.</p>
        <p id="kd-baseline">Always guessing Deep Cut gets {pct(study.baseline.accuracy)} accuracy and {pct(study.baseline.macro_f1)} macro F1.</p>
        <button type="button" id="kd-switch" onClick={switchStudy}>
          {games ? 'View original rarity predictions · 29 endpoints' : 'View game scores · 5 models'}
        </button>
      </div>
    </>
  );
}
