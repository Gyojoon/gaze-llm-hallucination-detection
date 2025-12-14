import React from 'react'
import ReactDOM from 'react-dom/client'
import AppVerification from './AppVerification'
import AppExperiment from './AppExperiment'
import './index.css'
import { debug } from './lib/logger'

// Switch between apps using environment variable
// Default: AppExperiment (trial-based experiment UI)
// Set VITE_APP_MODE=verification to use original verification UI
debug('VITE_APP_MODE:', import.meta.env.VITE_APP_MODE)
const AppComponent = import.meta.env.VITE_APP_MODE === 'verification' ? AppVerification : AppExperiment
debug('Using component:', import.meta.env.VITE_APP_MODE === 'verification' ? 'AppVerification' : 'AppExperiment')

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <AppComponent />
    </React.StrictMode>,
)
