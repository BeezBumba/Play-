import './App.css';
import { ChangeEvent, useState, useEffect } from 'react';
import { PlayModule } from './PlayModule';
import { useAppDispatch, useAppSelector, bootFile } from "./Actions";

const FRAME_HISTORY_SIZE = 120;

type TimingSample = {
  avgMs: number,
  minMs: number,
  maxMs: number,
};

function Stats() {
  const [stats, setStats] = useState({ fps: 0 });
  const [timing, setTiming] = useState<TimingSample>({ avgMs: 0, minMs: 0, maxMs: 0 });
  const [frameTimes, setFrameTimes] = useState<number[]>([]);

  useEffect(() => {
    const timer = setInterval(() => {
      const frames = PlayModule.getFrames();
      PlayModule.clearStats();
      setStats({ fps: frames }); 
    }, 1000);

    let rafId = 0;
    let lastTimestamp = performance.now();
    const samples: number[] = [];

    const tick = (timestamp: number) => {
      const delta = Math.max(0, timestamp - lastTimestamp);
      lastTimestamp = timestamp;
      samples.push(delta);
      if(samples.length > FRAME_HISTORY_SIZE) {
        samples.shift();
      }

      const minMs = Math.min(...samples);
      const maxMs = Math.max(...samples);
      const avgMs = samples.reduce((sum, value) => sum + value, 0) / samples.length;
      setTiming({ avgMs, minMs, maxMs });
      setFrameTimes([...samples]);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      clearInterval(timer);
      cancelAnimationFrame(rafId);
    };
  }, []);

  const sparklinePoints = (() => {
    if(frameTimes.length === 0) return "";
    const maxValue = Math.max(...frameTimes, 1);
    const step = 100 / Math.max(frameTimes.length - 1, 1);
    return frameTimes
      .map((value: number, index: number) => {
        const x = index * step;
        const y = 30 - ((value / maxValue) * 28);
        return `${x.toFixed(2)},${y.toFixed(2)}`;
      })
      .join(" ");
  })();

  return (
    <div className="perf-panel">
      <span className="stats">{stats.fps} f/s</span>
      <span className="frametime">frame {timing.avgMs.toFixed(2)} ms avg</span>
      <span className="frametime">min {timing.minMs.toFixed(2)} ms</span>
      <span className="frametime">max {timing.maxMs.toFixed(2)} ms</span>
      <svg className="frametime-graph" viewBox="0 0 100 30" preserveAspectRatio="none" aria-label="Frame timing graph">
        <polyline points={sparklinePoints} fill="none" />
      </svg>
    </div>
  )
}

function App() {
  const state = useAppSelector((state) => state.play);
  const dispatch = useAppDispatch();
  const handleChange = function(event : ChangeEvent<HTMLInputElement>) {
    if(event.target && event.target.files && event.target.files.length !== 0) {
      let file = event.target.files[0]; 
      dispatch(bootFile(file));
    }
  }
  console.log(state.value);
  if(PlayModule === null) {
    return (
      <div>Loading...</div>
    );
  } else {
    return (
      <div>
        <input type="file" onChange={handleChange}/>
        <Stats />
        <span className="version">
          {`Version: ${process.env.REACT_APP_VERSION}`}
        </span>
      </div>
    );
  }
}

export default App;
