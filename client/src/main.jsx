import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './App.css'
// highlight.js base theme — we override colours below to match epam.com dark style
import 'highlight.js/styles/github-dark.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
