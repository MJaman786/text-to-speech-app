import React from 'react'
import TextToSpeech from './components/TextToSpeech'

function App() {
  return (
    <div className="app-container">
      <div className="container-fluid p-0">
        <nav className="navbar navbar-dark bg-primary">
          <div className="container">
            <span className="navbar-brand mb-0 h1">
              <i className="bi bi-megaphone me-2"></i>
              Text to Speech Converter
            </span>
          </div>
        </nav>
        
        <div className="container mt-4">
          <div className="row justify-content-center">
            <div className="col-lg-10">
              <div className="card shadow-lg border-0">
                <div className="card-header bg-gradient-primary text-white">
                  <h3 className="card-title mb-0">Convert Text to Natural Speech</h3>
                </div>
                <div className="card-body">
                  <TextToSpeech />
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <footer className="bg-light text-center py-3 mt-5">
          <p className="mb-0 text-muted">Text to Speech Converter © {new Date().getFullYear()}</p>
        </footer>
      </div>
    </div>
  )
}

export default App