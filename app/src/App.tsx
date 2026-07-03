import { Routes, Route } from 'react-router-dom'
import Calendar from './day/Calendar'
import DayView from './day/DayView'
import Player from './day/Player'
import Guardian from './guardian/Guardian'
import Ask from './ask/Ask'

export default function App() {
  return (
    <Routes>
      {/* Kid mode — calendar home, tap a day, picture-first */}
      <Route path="/" element={<Calendar />} />
      <Route path="/day/:date" element={<DayView />} />
      <Route path="/play/:id" element={<Player />} />

      {/* AI Q&A — convenience layer, allowed to fail */}
      <Route path="/ask" element={<Ask />} />

      {/* Guardian mode — behind a PIN */}
      <Route path="/guardian" element={<Guardian />} />

      {/* Anything unknown falls back home */}
      <Route path="*" element={<Calendar />} />
    </Routes>
  )
}
