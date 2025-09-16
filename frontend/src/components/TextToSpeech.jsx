import React, { useState } from 'react'
import axios from 'axios'

const TextToSpeech = () => {
  const [text, setText] = useState('Welcome to our Text to Speech converter. Enter your text here or use the default text to generate speech. You can select from different voices and download the audio once generated.')
  const [selectedVoice, setSelectedVoice] = useState('alloy')
  const [isLoading, setIsLoading] = useState(false)
  const [audioUrl, setAudioUrl] = useState('')
  const [error, setError] = useState('')

  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

  const voices = [
    { id: 'alloy', name: 'Alloy' },
    { id: 'echo', name: 'Echo' },
    { id: 'fable', name: 'Fable' },
    { id: 'onyx', name: 'Onyx' },
    { id: 'nova', name: 'Nova' },
    { id: 'shimmer', name: 'Shimmer' }
  ]

  const handleConvert = async () => {
    if (!text.trim()) {
      setError('Please enter some text to convert')
      return
    }
    
    const wordCount = text.split(/\s+/).filter(Boolean).length
    if (wordCount > 2000) {
      setError('Text exceeds the 2000 word limit')
      return
    }
    
    setIsLoading(true)
    setError('')
    setAudioUrl('')
    
    try {
      const response = await axios.post(`${API_BASE_URL}/api/convert`, {
        text,
        voice: selectedVoice
      }, {
        responseType: 'blob'
      })
      
      const url = URL.createObjectURL(new Blob([response.data], { type: 'audio/mpeg' }))
      setAudioUrl(url)
    } catch (err) {
      console.error('Conversion error:', err)
      setError('Failed to convert text to speech. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDownload = () => {
    if (!audioUrl) return
    
    const a = document.createElement('a')
    a.href = audioUrl
    a.download = `text-to-speech-${selectedVoice}-${Date.now()}.mp3`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  return (
    <div>
      <div className="mb-4">
        <label htmlFor="voiceSelect" className="form-label fw-bold">Select Voice</label>
        <select 
          id="voiceSelect" 
          className="form-select"
          value={selectedVoice}
          onChange={(e) => setSelectedVoice(e.target.value)}
        >
          {voices.map(voice => (
            <option key={voice.id} value={voice.id}>{voice.name}</option>
          ))}
        </select>
      </div>
      
      <div className="mb-4">
        <label htmlFor="textArea" className="form-label fw-bold">Enter Text (max 2000 words)</label>
        <textarea 
          id="textArea"
          className="form-control" 
          rows="8"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Enter your text here..."
        ></textarea>
        <div className="form-text">
          Word count: {text.split(/\s+/).filter(Boolean).length} / 2000
        </div>
      </div>
      
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}
      
      <div className="d-grid gap-2 d-md-flex justify-content-md-center mb-4">
        <button 
          className="btn btn-primary btn-lg px-4"
          onClick={handleConvert}
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
              Processing...
            </>
          ) : (
            <>
              <i className="bi bi-soundwave me-2"></i>
              Convert to Speech
            </>
          )}
        </button>
      </div>
      
      {audioUrl && (
        <div className="card mt-4">
          <div className="card-header bg-success text-white">
            <h5 className="card-title mb-0">Generated Audio</h5>
          </div>
          <div className="card-body">
            <audio controls className="w-100 mb-3">
              <source src={audioUrl} type="audio/mpeg" />
              Your browser does not support the audio element.
            </audio>
            <div className="d-grid">
              <button className="btn btn-outline-success" onClick={handleDownload}>
                <i className="bi bi-download me-2"></i>
                Download Audio
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default TextToSpeech