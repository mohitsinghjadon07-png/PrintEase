
import React from 'react'
import ReactDOM from 'react-dom/client'

import App from './App'
import DotField from './components/DotField'

import './styles.css'
import './dot-field.css'

ReactDOM.createRoot(
  document.getElementById('root')!
).render(
  <React.StrictMode>
    <>
      <DotField />
      <App />
    </>
  </React.StrictMode>
)
