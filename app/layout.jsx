import './style.css';
import './heatmap.css';
import "./ocean.css";
import "./scorecard.css";

export const metadata = {
  title: 'KrillionBench · Daily Dives #105–154',
  description: 'How well do language models find rare answers? Compare 38 LLMs across 50 Krillion games, with a separate decision model benchmark.',
  icons: {icon: '/krill.svg'}
};

export default function Layout({children}) {
  return <html lang="en"><body>{children}</body></html>;
}
