'use client';

import {useState, useEffect} from 'react';
import {Models, ScoreBands, provider} from './Models';
import Scorecard from './Scorecard';
import Heatmap from './Heatmap';
import {DecisionControls, DecisionCaption, DecisionBoard} from './Decisions';

export default function Leaderboard({rows, selection, legacy}) {
  const [run, setRun] = useState(null);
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

  return (
    <main data-decisions={decision ? '' : undefined}>
      <header>
        <div>
          <div className="eyebrow"><span>Sameel Arif</span><a href="https://x.com/endpoint" target="_blank" rel="noopener noreferrer" aria-label="Sameel Arif on X, @endpoint"><svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M18.91 2H22l-7.18 8.21L23.25 22h-6.6l-5.17-7.25L5.13 22h-3.1l7.99-9.14L1.93 2h6.76l4.67 6.43L18.91 2ZM17.74 20h1.82L7.7 3.88H5.75Z"/></svg>@endpoint</a></div>
          <h1>Krillion<i>Bench</i></h1>
          <p id="introduction">38 LLMs and 5 decision models played the same 50 Daily Dives without tools or web search. Rarer answers earn more points, up to 700 per dive.</p>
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
            <div className={games ? undefined : "kd-game-controls"}><ScoreBands/></div>
            {!games && <DecisionCaption/>}
          </div>
          <div id="kb-tabs" role="group" aria-label="Model type">
            <a id="kd-games" aria-current={!decision ? 'page' : undefined} href="#games">LLM</a>
            <a id="kd-tab" aria-current={decision ? 'page' : undefined} href="#decisions">Decision model</a>
          </div>
        </div>
      </section>
      <div id="kb-game" hidden={decision}>
        <Models rows={rows} filter={filter}/>
      </div>
      <div id="kb-decision" hidden={!decision}><DecisionBoard {...controls}/></div>
      <Heatmap rows={rows} onOpen={(model,day)=>setRun({model,day})}/>
      {run && <Scorecard rows={rows} run={run} close={()=>setRun(null)}/>}
      <footer>Not associated with <a href="https://krillion.io/">Krillion</a></footer>
    </main>
  );
}
