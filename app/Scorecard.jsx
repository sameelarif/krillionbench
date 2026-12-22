'use client';

import {useEffect, useRef, useState} from 'react';

const tiers = {
  100:['One in a Krillion','#ffd166'], 85:['Deep Cut','#b59aff'],
  60:['Rare','#ff7373'], 30:['Schooler','#4de3ff'],
  15:['Too Clever','#ff9f43'], 10:['Plankton','#a9bdd5'], 0:['No points','#879bac']
};
const date = new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});

export default function Scorecard({rows, run, close}) {
  const dialog = useRef(null);
  const [day, setDay] = useState(run.day);
  const row = rows.find(r => r.model === run.model);
  const score = row.days[day];
  const rank = 1 + rows.filter(r=>r.days[day] > score).length;
  const tie = rows.filter(r=>r.days[day] === score).length > 1;
  const dive = 105 + day;
  useEffect(() => {
    const card = dialog.current;
    card.showModal();
    return () => card.close();
  }, []);
  return (
    <dialog id="card" className="run-card" ref={dialog} aria-labelledby="run-title"
      onClose={e=>{if(!e.currentTarget.open) close()}}
      onClick={e=>{if(e.target===e.currentTarget) dialog.current.close()}}>
      <article>
        <div className="row">
          <select aria-label="Daily Dive" value={day} onChange={e=>setDay(Number(e.target.value))}>
            {row.days.map((value,i)=><option key={i} value={i}>Daily Dive #{i+105} · {value} pts</option>)}
          </select>
          <button className="close-run" aria-label="Close scorecard" onClick={()=>dialog.current.close()}>×</button>
        </div>
        <div className="run-title">
          <h2 id="run-title">{row.name}</h2>
          <div>{date.format(Date.UTC(2026,9,28+day))}</div>
        </div>
        <div className="run-total">
          <b>{score}<small> / 700</small></b>
          <span>{tie?'Tied for #':'Rank #'}{rank} of {rows.length}</span>
        </div>
        <ol className="run-points" aria-label="Points by prompt">
          {row.points[day].map((points,i)=>{
            const [label,tone] = tiers[points];
            return <li key={i} style={{'--tone':tone}}>
              <span>Prompt {i+1}</span>
              <span><i className="dot"/>{label}</span>
              <b>{points}</b>
            </li>;
          })}
        </ol>
        <div className="row run-links">
          <a href={'https://krillion.io/archive/'+dive} target="_blank" rel="noopener noreferrer">Dive #{dive} on Krillion ↗</a>
          <div>
            <button disabled={day===0} onClick={()=>setDay(day-1)} aria-label="Previous dive">←</button>
            <button disabled={day===49} onClick={()=>setDay(day+1)} aria-label="Next dive">→</button>
          </div>
        </div>
      </article>
    </dialog>
  );
}
