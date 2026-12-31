import { useEffect, useRef, useState } from 'react';

export default function useSpeechRecognition(initialText = '') {
  const [text, setText] = useState(initialText);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const recognitionRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Speech recognition is not supported in this browser. You can type your response instead.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-IN';
    recognition.onresult = (event) => {
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) finalText += event.results[i][0].transcript;
      }
      if (finalText) setText((current) => `${current} ${finalText}`.trim());
    };
    recognition.onerror = (event) => setError(`Microphone error: ${event.error}`);
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
  }, []);

  const start = () => {
    setError('');
    try {
      recognitionRef.current?.start();
      setListening(true);
    } catch {
      setError('Could not start the microphone. Check browser permission.');
    }
  };
  const stop = () => recognitionRef.current?.stop();
  const clear = () => setText('');
  return { text, setText, listening, error, start, stop, clear };
}
