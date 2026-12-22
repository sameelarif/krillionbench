import {readFileSync, existsSync} from 'node:fs';
import {parse} from 'csv-parse/sync';
import studies from '../data/decisions.json';
import Leaderboard from './Leaderboard';

const csv = name => parse(readFileSync('data/' + name + '.csv', 'utf8'), {
  columns: true, skip_empty_lines: true, cast: (s, c) =>
    c.header || !s || !Number.isFinite(Number(s)) ? s : Number(s)
});

function gameRows() {
  const daily = new Map(csv('game_scores').map(row => [row.model, row]));
  const names = new Map(csv('standings').map(row => [row.model, row]));
  const tiers = csv('rarity');
  const runs = new Map(csv('run_scores').map(run => [
    run.model + '/' + run.day, Array.from({length:7}, (_,i) => run['p' + (i+1)])
  ]));
  return csv('leaderboard').map(row => {
    const {model, score} = row;
    const {display, previous_score, previous_rank} = names.get(model);
    const days = Array.from({length: 50}, (_, i) => daily.get(model)['daily-' + (105+i)]);
    const points = days.map((day,i) => {
      const awards = runs.get(model + '/' + (105+i));
      if (!awards || awards.reduce((a,b) => a+b, 0) !== day)
        throw Error('Invalid daily breakdown for ' + model);
      return awards;
    });
    const rarities = tiers.filter(t => t.model === model);
    const total = days.reduce((a,b) => a+b, 0);
    if (total / days.length !== score || rarities.reduce((a,b) => a+b.points*b.count, 0) !== total)
      throw Error('Inconsistent score for ' + model);
    return {...row, name:display, days, points, rarities,
      previous_rank: previous_rank || null, previous_score: previous_score || null};
  });
}

export default function Page() {
  const {selection, ...legacy} = studies;
  for (const {model} of [...selection.models, ...legacy.models]) {
    if (!existsSync('public/decision-logos/' + model.split('/')[0] + '.png'))
      throw Error('Missing decision logo for ' + model);
  }
  return <Leaderboard rows={gameRows()} selection={selection} legacy={legacy}/>;
}
