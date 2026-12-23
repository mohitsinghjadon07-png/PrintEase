
import React from 'react'
import ReactDOM from 'react-dom/client'

import App from './App'
import DotField from './components/DotField'
import ThemePullCord from './components/ThemePullCord'

import './styles.css'
import './dot-field.css'
import './theme.css'

ReactDOM.createRoot(
  document.getElementById('root')!
).render(
  <React.StrictMode>
    <>
      <DotField />
      <ThemePullCord />
      <App />
    </>
  </React.StrictMode>
)
