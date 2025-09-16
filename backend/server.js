const express = require('express')
const cors = require('cors')
const axios = require('axios')
const app = express()
const PORT = process.env.PORT || 5000

// Middleware
const allowedOrigins = process.env.NODE_ENV === 'production' 
  ? ['https://*.vercel.app', 'http://localhost:3000']
  : ['http://localhost:3000'];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.some(allowedOrigin => origin.includes(allowedOrigin.replace('*', '')))) {
      return callback(null, true);
    }
    const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
    return callback(new Error(msg), false);
  },
  credentials: true
}));

app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

// Voice mapping
const voiceMapping = {
  'alloy': 'en',
  'echo': 'en-uk',
  'fable': 'en-au',
  'onyx': 'en-in',
  'nova': 'en-us',
  'shimmer': 'en-ca'
}

// Sample audio files for fallback
const voiceSamples = {
  'alloy': 'https://audio-samples.github.io/samples/mp3/blizzard_biased/sample-1.mp3',
  'echo': 'https://audio-samples.github.io/samples/mp3/blizzard_biased/sample-2.mp3',
  'fable': 'https://audio-samples.github.io/samples/mp3/blizzard_biased/sample-3.mp3',
  'onyx': 'https://audio-samples.github.io/samples/mp3/blizzard_biased/sample-4.mp3',
  'nova': 'https://audio-samples.github.io/samples/mp3/blizzard_biased/sample-5.mp3',
  'shimmer': 'https://audio-samples.github.io/samples/mp3/blizzard_biased/sample-6.mp3'
}

// Helper function to split text into chunks
function splitTextIntoChunks(text, maxChunkLength = 100) {
  const chunks = [];
  let currentChunk = '';
  
  const sentences = text.split(/(?<=[.!?])\s+/);
  
  for (const sentence of sentences) {
    if (sentence.length > maxChunkLength) {
      const words = sentence.split(' ');
      let currentPhrase = '';
      
      for (const word of words) {
        if ((currentPhrase + ' ' + word).length > maxChunkLength) {
          if (currentPhrase) chunks.push(currentPhrase.trim());
          currentPhrase = word;
        } else {
          currentPhrase += (currentPhrase ? ' ' : '') + word;
        }
      }
      
      if (currentPhrase) chunks.push(currentPhrase.trim());
    } else {
      if ((currentChunk + ' ' + sentence).length > maxChunkLength) {
        if (currentChunk) chunks.push(currentChunk.trim());
        currentChunk = sentence;
      } else {
        currentChunk += (currentChunk ? ' ' : '') + sentence;
      }
    }
  }
  
  if (currentChunk) chunks.push(currentChunk.trim());
  return chunks;
}

// Text-to-speech conversion endpoint
app.post('/api/convert', async (req, res) => {
  let voice = 'alloy';
  
  try {
    const { text, voice: requestedVoice = 'alloy' } = req.body;
    voice = requestedVoice;

    console.log('Received request:', { 
      textLength: text ? text.length : 0, 
      voice: voice,
      textPreview: text ? text.substring(0, 50) + '...' : 'No text'
    });

    if (!text || text.trim() === '') {
      return res.status(400).json({ error: 'Text is required' });
    }

    const wordCount = text.split(/\s+/).filter(word => word.length > 0).length;
    if (wordCount > 2000) {
      return res.status(400).json({ error: 'Text exceeds the 2000 word limit' });
    }

    const language = voiceMapping[voice] || 'en';
    const chunks = splitTextIntoChunks(text, 100);
    const audioBuffers = [];
    
    for (const chunk of chunks) {
      if (!chunk.trim()) continue;
      
      try {
        const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${language}&client=tw-ob&q=${encodeURIComponent(chunk)}`;
        
        const response = await axios.get(ttsUrl, {
          responseType: 'arraybuffer',
          headers: {
            'Referer': 'http://translate.google.com/',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
          },
          timeout: 10000
        });
        
        audioBuffers.push(Buffer.from(response.data));
        await new Promise(resolve => setTimeout(resolve, 200));
      } catch (error) {
        console.error('Error converting chunk:', error.message);
        throw error;
      }
    }
    
    const combinedAudio = Buffer.concat(audioBuffers);

    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Disposition': `attachment; filename="speech-${voice}.mp3"`
    });

    res.send(combinedAudio);
    
  } catch (error) {
    console.error('Error in text-to-speech conversion:', error.message);
    
    try {
      const sampleUrl = voiceSamples[voice] || voiceSamples['alloy'];
      console.log('Using fallback audio:', sampleUrl);
      
      const response = await axios.get(sampleUrl, {
        responseType: 'arraybuffer',
        timeout: 10000
      });

      res.set({
        'Content-Type': 'audio/mpeg',
        'Content-Disposition': `attachment; filename="speech-${voice}.mp3"`
      });

      res.send(Buffer.from(response.data));
    } catch (fallbackError) {
      console.error('Fallback also failed:', fallbackError.message);
      res.status(500).json({ 
        error: 'Failed to convert text to speech. Please try again with shorter text.'
      });
    }
  }
})

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Text-to-Speech API is running' })
})

// Get available voices endpoint
app.get('/api/voices', (req, res) => {
  const voices = [
    { id: 'alloy', name: 'Alloy (Default English)' },
    { id: 'echo', name: 'Echo (British English)' },
    { id: 'fable', name: 'Fable (Australian English)' },
    { id: 'onyx', name: 'Onyx (Indian English)' },
    { id: 'nova', name: 'Nova (American English)' },
    { id: 'shimmer', name: 'Shimmer (Canadian English)' }
  ];
  res.json(voices);
})

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`)
})

module.exports = app