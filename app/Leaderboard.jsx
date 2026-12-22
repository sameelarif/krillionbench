'use client';

import {useState, useEffect} from 'react';
import {Models, ScoreBands, provider} from './Models';
import Heatmap from './Heatmap';
import {DecisionControls, DecisionCaption, DecisionBoard} from './Decisions';

export default function Leaderboard({rows, selection, legacy}) {
  const [decision, setDecision] = useState(false);
  const [filter, setFilter] = useState('All');
  const [games, changeStudy] = useState(true);
  const [sort, setSort] = useState('score');
  const filters = ['All', ...new Set(rows.map(r => provider(r.model)).sort())];
  const controls = {study: games ? selection : legacy, games, sort, setSort,
    setGames(next) {
      changeStudy(next);
      setSort(next ? 'score' : 'macro_f1');
    }
  };

  useEffect(() => {
    function sync() {
      if (location.hash === '#combined') history.replaceState(history.state, '', '#games');
      const judging = ['#decisions', '#kd-method'].includes(location.hash);
      setDecision(judging);
      if (location.hash === '#kd-method' || location.hash === '#chapters') {
        requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
      }
    }
    sync();
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);

  const description = games
    ? 'Five decision models chose answers from shuffled lists with scores hidden. Each played 50 Daily Dives without tools or web search.'
    : '29 decision models predicted the rarity of 13,300 LLM answers across 350 prompts without tools or web search.';

  return (
    <main data-decisions={decision ? '' : undefined}>
      <header>
        <div>
          <div className="eyebrow">Testing niche intelligence</div>
          <h1>Krillion<i>Bench</i></h1>
          <p id="introduction" className="kd-intro">
            <span className="kd-game-controls">38 LLMs played the same 50 Daily Dives without tools or web search. Each model generated its own answers to 350 prompts.</span>
            <span className="kd-judge-controls">{description}</span>
          </p>
        </div>
        <div className="hero-art"><img src="/swarm.svg" alt="" width="780" height="370"/></div>
      </header>
      <section>
        <div className="kd-context">
          <div className="kd-game-controls">
            <div className="row">
              <h2 id="game-heading">Leaderboard</h2>
              <div id="filters" className="filters" role="group" aria-label="Filter by provider">
                {filters.map(label => <button key={label} aria-pressed={filter===label} onClick={() => setFilter(label)}>{label}</button>)}
              </div>
            </div>
            <div className="row help">
              <span>Expand a model for rarity counts and daily scores.</span>
            </div>
          </div>
          <DecisionControls {...controls}/>
        </div>
        <div className="kd-bar">
          <div className="kd-legend">
            <div className="kd-game-controls"><ScoreBands/></div>
            <DecisionCaption {...controls}/>
          </div>
          <div id="kb-tabs" role="group" aria-label="Model type">
            <a id="kd-games" aria-current={!decision ? 'page' : undefined} href="#games">LLM</a>
            <a id="kd-tab" aria-current={decision ? 'page' : undefined} href="#decisions">Decision model</a>
          </div>
        </div>
      </section>
      <div id="kb-game" hidden={decision}>
        <Models rows={rows} filter={filter}/>
        <Heatmap rows={rows}/>
      </div>
      <div id="kb-decision" hidden={!decision}><DecisionBoard {...controls}/></div>
      <footer>
        KrillionBench · Independent evaluation of <a href="https://krillion.io/">Krillion</a> · <a href="https://github.com/sameelarif/krillionbench">Scores on GitHub</a>
      </footer>
    </main>
  );
}
