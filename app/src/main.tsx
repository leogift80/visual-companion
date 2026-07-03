import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'
import { seedIfEmpty } from './db/seed'
import { ensure3DPrintingSample } from './db/samples'

// Seed demo + sample activities on first run, then mount. Seeding failure must
// never block the app from loading.
seedIfEmpty()
  .then(() => ensure3DPrintingSample())
  .catch(() => {})
  .finally(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </React.StrictMode>,
  )
})
