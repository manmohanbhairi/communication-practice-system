import { useEffect, useRef, useState } from 'react';
import api from '../services/api';
import useSpeechRecognition from '../hooks/useSpeechRecognition';
import useFaceAnalysis from '../hooks/useFaceAnalysis';
import FeedbackCard from '../components/FeedbackCard';

function PracticeShell({ type, title, endpoint, defaultTopic, extraFields = null }) {
  const speech = useSpeechRecognition();
  const videoRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const recordedBytesRef = useRef(0);
  const mountedRef = useRef(true);
  const audioContextRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const audioMetricsRef = useRef({ hasSpoken: false, silenceStartedAt: null, countedSilence: false, pauses: 0, silenceMs: 0 });
  const startedAtRef = useRef(0);
  const [topic, setTopic] = useState(defaultTopic);
  const [feedback, setFeedback] = useState(null);
  const [visualAnalysis, setVisualAnalysis] = useState(null);
  const [speechMetrics, setSpeechMetrics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cameraError, setCameraError] = useState('');
  const [cameraStream, setCameraStream] = useState(null);
  const [recording, setRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [recordingUrl, setRecordingUrl] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [consentStatus, setConsentStatus] = useState('');
  const [downloadConfirmation, setDownloadConfirmation] = useState('');
  const faceAnalysis = useFaceAnalysis(videoRef, recording && Boolean(cameraStream));

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (recordingUrl) {
      video.srcObject = null;
      video.src = recordingUrl;
    } else if (cameraStream) {
      video.removeAttribute('src');
      video.srcObject = cameraStream;
      video.play().catch(() => setCameraError('Camera preview could not start. Check browser camera permission and try again.'));
    }
  }, [cameraStream, recordingUrl]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
    mountedRef.current = false;
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.onstop = null;
      recorderRef.current.onerror = null;
      recorderRef.current.stop();
    }
    if (audioContextRef.current) audioContextRef.current.close();
    window.clearInterval(silenceTimerRef.current);
    };
  }, []);

  useEffect(() => () => {
    cameraStream?.getTracks().forEach((track) => track.stop());
    if (recordingUrl) URL.revokeObjectURL(recordingUrl);
  }, [cameraStream, recordingUrl]);

  const stopSilenceAnalysis = () => {
    window.clearInterval(silenceTimerRef.current);
    silenceTimerRef.current = null;
    const audioContext = audioContextRef.current;
    audioContextRef.current = null;
    if (audioContext && audioContext.state !== 'closed') audioContext.close();
  };

  const enableCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera and microphone access requires a supported browser and a secure connection (HTTPS or localhost).');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true });
      if (mountedRef.current) setCameraStream(stream);
      else stream.getTracks().forEach((track) => track.stop());
    } catch (cameraFailure) {
      const messages = {
        NotAllowedError: 'Camera or microphone permission was denied. Allow both in your browser settings and try again.',
        NotFoundError: 'No camera or microphone was found. Connect a device or continue with audio-only practice.',
        NotReadableError: 'The camera or microphone is already in use by another application.',
        OverconstrainedError: 'The selected camera is unavailable. Try another camera or continue with audio-only practice.',
      };
      setCameraError(messages[cameraFailure.name] || 'Camera or microphone could not be opened. Check your device and browser permissions.');
    }
  };

  const startRecording = () => {
    if (!cameraStream) return setCameraError('Enable your camera and microphone before recording.');
    if (!window.MediaRecorder) return setCameraError('Video recording is not supported in this browser.');
    try {
      const mimeType = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/mp4']
        .find((candidate) => MediaRecorder.isTypeSupported(candidate));
      const recorder = new MediaRecorder(cameraStream, mimeType ? { mimeType } : undefined);
      const actualMimeType = (recorder.mimeType || mimeType || '').split(';')[0].toLowerCase();
      if (!['video/webm', 'video/mp4'].includes(actualMimeType)) {
        setCameraError('This browser did not provide a supported WebM or MP4 recording format. Try a supported browser.');
        return;
      }
      chunksRef.current = [];
      recordedBytesRef.current = 0;
      audioMetricsRef.current = { hasSpoken: false, silenceStartedAt: null, countedSilence: false, pauses: 0, silenceMs: 0 };
      faceAnalysis.reset();
      speech.clear();
      const audioContext = new AudioContext();
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 512;
      audioContext.createMediaStreamSource(cameraStream).connect(analyser);
      audioContextRef.current = audioContext;
      const samples = new Uint8Array(analyser.fftSize);
      silenceTimerRef.current = window.setInterval(() => {
        analyser.getByteTimeDomainData(samples);
        const rms = Math.sqrt(samples.reduce((sum, value) => sum + ((value - 128) / 128) ** 2, 0) / samples.length);
        const now = performance.now();
        const metrics = audioMetricsRef.current;
        if (rms >= 0.018) {
          if (metrics.silenceStartedAt !== null) {
            metrics.silenceMs += now - metrics.silenceStartedAt;
            if (metrics.countedSilence) metrics.pauses += 1;
          }
          metrics.hasSpoken = true;
          metrics.silenceStartedAt = null;
          metrics.countedSilence = false;
        } else if (metrics.hasSpoken) {
          if (metrics.silenceStartedAt === null) metrics.silenceStartedAt = now;
          if (!metrics.countedSilence && now - metrics.silenceStartedAt >= 700) metrics.countedSilence = true;
        }
      }, 100);
      recorder.ondataavailable = (event) => {
        if (!event.data.size) return;
        if (recordedBytesRef.current + event.data.size > 100 * 1024 * 1024) {
          setCameraError('Recording reached the 100 MB limit and was stopped. The captured portion can still be submitted or discarded.');
          if (recorder.state === 'recording') recorder.stop();
          setRecording(false);
          speech.stop();
          return;
        }
        recordedBytesRef.current += event.data.size;
        chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        setRecording(false);
        const stoppedAt = performance.now();
        const audioMetrics = audioMetricsRef.current;
        if (audioMetrics.silenceStartedAt !== null) {
          const finalSilence = stoppedAt - audioMetrics.silenceStartedAt;
          audioMetrics.silenceMs += finalSilence;
          if (finalSilence >= 700) audioMetrics.pauses += 1;
        }
        stopSilenceAnalysis();
        speech.stop();
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || mimeType });
        chunksRef.current = [];
        if (!blob.size) {
          setCameraError('The recording was empty. Check your camera and microphone and try again.');
          cameraStream.getTracks().forEach((track) => track.stop());
          setCameraStream(null);
          return;
        }
        const duration = Math.max(1, Math.round((stoppedAt - startedAtRef.current) / 1000));
        setRecordingSeconds(duration);
        setRecordedBlob(blob);
        setRecordingUrl(URL.createObjectURL(blob));
        setVisualAnalysis(faceAnalysis.snapshot(duration));
        cameraStream.getTracks().forEach((track) => track.stop());
        setCameraStream(null);
      };
      recorder.onerror = () => {
        stopSilenceAnalysis();
        speech.stop();
        setRecording(false);
        cameraStream.getTracks().forEach((track) => track.stop());
        setCameraStream(null);
        setCameraError('Recording failed. Check your camera and microphone, then try again.');
      };
      recorderRef.current = recorder;
      startedAtRef.current = performance.now();
      setRecordingSeconds(0);
      recorder.start(1000);
      speech.start();
      setRecording(true);
      setCameraError('');
    } catch {
      stopSilenceAnalysis();
      setCameraError('Recording could not start. Check camera and microphone access and try again.');
    }
  };

  const stopRecording = () => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
    setRecording(false);
    speech.stop();
  };

  useEffect(() => {
    if (!recording) return undefined;
    const timer = window.setInterval(() => setRecordingSeconds(Math.floor((performance.now() - startedAtRef.current) / 1000)), 250);
    return () => window.clearInterval(timer);
  }, [recording]);

  const retake = () => {
    discardVideoPreview();
    setFeedback(null);
    setVisualAnalysis(null);
    setSpeechMetrics(null);
    setCameraError('');
    setRecordingSeconds(0);
    setSessionId('');
    setConsentStatus('');
    setDownloadConfirmation('');
    speech.clear();
  };

  const startAnotherPractice = () => {
    cameraStream?.getTracks().forEach((track) => track.stop());
    discardVideoPreview();
    setCameraStream(null);
    setVisualAnalysis(null);
    setSpeechMetrics(null);
    setFeedback(null);
    setSessionId('');
    setConsentStatus('');
    setDownloadConfirmation('');
    setError('');
    setCameraError('');
    setRecordingSeconds(0);
    audioMetricsRef.current = { hasSpoken: false, silenceStartedAt: null, countedSilence: false, pauses: 0, silenceMs: 0 };
    speech.clear();
  };

  const discardVideoPreview = () => {
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.srcObject = null;
      video.removeAttribute('src');
      video.load();
    }
    setRecordedBlob(null);
    if (recordingUrl) URL.revokeObjectURL(recordingUrl);
    setRecordingUrl('');
  };

  const chooseNotToSave = () => {
    discardVideoPreview();
    setConsentStatus('declined');
  };

  const downloadVideo = () => {
    if (!recordedBlob) return;
    const mimeType = recordedBlob.type.split(';')[0].toLowerCase();
    const extension = { 'video/webm': 'webm', 'video/mp4': 'mp4' }[mimeType];
    if (!extension) {
      setError('The browser returned an unsupported video format. Your recording remains available to retake.');
      return;
    }
    let downloadUrl;
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const fileName = `communication-practice-${timestamp}.${extension}`;
      downloadUrl = URL.createObjectURL(recordedBlob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 10000);
      discardVideoPreview();
      setConsentStatus('downloaded');
      setDownloadConfirmation(`Download started for ${fileName}. Check your browser downloads. The video was not uploaded.`);
      setError('');
    } catch {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
      setError('The browser could not download this video. Your recording remains available to retry or discard.');
    }
  };

  const visualSuggestions = !visualAnalysis
    ? []
    : visualAnalysis.sampleCount === 0
      ? ['Visual tracking produced no samples for this recording; try again with a stable camera preview and an available internet connection.']
      : [
        ...(visualAnalysis.faceVisiblePercent === 0 ? ['No face was detected in the analyzed samples. Position the camera so your face is in frame and lighting is clear.'] : []),
        ...(visualAnalysis.faceVisiblePercent !== null && visualAnalysis.faceVisiblePercent > 0 && visualAnalysis.faceVisiblePercent < 75 ? ['Your face was outside the frame in some samples; adjust framing or camera placement.'] : []),
        ...(visualAnalysis.cameraFacingPercent !== null && visualAnalysis.cameraFacingPercent < 65 ? ['Try placing the camera near eye level and looking toward it periodically.'] : []),
        ...(visualAnalysis.trackingStabilityPercent !== null && visualAnalysis.trackingStabilityPercent < 65 ? ['Landmark tracking varied between samples; improve lighting and keep the camera steady.'] : []),
        ...(visualAnalysis.headMovementEventsPerMinute !== null && visualAnalysis.headMovementEventsPerMinute > 25 ? ['Review the clip and notice whether head movement supports or distracts from your message; natural movement is expected.'] : []),
        ...(visualAnalysis.upperBodySamples === 0 ? ['Your shoulders were not visible enough for posture cues; widen the camera framing if you want that feedback.'] : visualAnalysis.levelShoulderPercent !== null && visualAnalysis.levelShoulderPercent < 65 ? ['Shoulder height varied in the sampled frames; check your camera angle before changing your natural stance.'] : []),
      ];

  const submit = async (event) => {
    event?.preventDefault();
    if (!speech.text.trim()) return setError('Please provide a spoken or typed response.');
    setLoading(true); setError('');
    try {
      const body = type === 'speaking' ? { topic, transcript: speech.text } : type === 'presentation' ? { topic, transcript: speech.text } : {};
      const { data } = await api.post(endpoint, body);
      setFeedback(data);
      const duration = recordedBlob ? recordingSeconds : 120;
      const words = speech.text.trim().split(/\s+/).filter(Boolean).length;
      const measuredSpeech = recordedBlob ? {
        transcriptWordCount: words,
        wordsPerMinute: recordingSeconds ? Math.round((words * 60) / recordingSeconds) : null,
        pauseCount: audioMetricsRef.current.pauses,
        estimatedSilenceSeconds: Math.round(audioMetricsRef.current.silenceMs / 1000),
      } : null;
      setSpeechMetrics(measuredSpeech);
      const { data: saved } = await api.post('/practice', {
        activityType: type,
        topic,
        transcript: speech.text,
        duration,
        speechMetrics: measuredSpeech,
        visualAnalysis,
        feedback: data.unavailable ? null : data,
      });
      setSessionId(saved.session._id);
      if (recordedBlob) setConsentStatus('pending');
    } catch (err) { setError(err.response?.data?.message || 'Unable to process this practice session'); }
    finally { setLoading(false); }
  };

  return <><header className="page-header"><div><span className="eyebrow">Practice</span><h1>{title}</h1></div></header><section className="card practice-card">
    <label>Topic<input value={topic} onChange={(e) => setTopic(e.target.value)} disabled={Boolean(sessionId)} /></label>{extraFields}
    <section className="video-practice">
      <h2>Video and visual presentation (optional)</h2>
      <p className="muted">Face and posture landmarks are processed in this browser. No video or video frames are sent to the AI service.</p>
      {!cameraStream && <button type="button" className="button secondary" onClick={enableCamera} disabled={Boolean(sessionId)}>Enable camera and microphone</button>}
      {(cameraStream || recordingUrl) && <div className="camera-frame"><video ref={videoRef} muted={!recordingUrl} playsInline controls={Boolean(recordingUrl)} /><span className={`recording-indicator ${recording ? 'active' : ''}`}>{recording ? 'Recording' : recordingUrl ? 'Preview' : 'Camera ready'}</span></div>}
      {(cameraStream || recordedBlob) && <div className="recording-controls">
        {cameraStream && !recording && !recordedBlob && <button type="button" className="button" onClick={startRecording}>Start recording</button>}
        {recording && <button type="button" className="button danger" onClick={stopRecording}>Stop recording</button>}
        <strong aria-live="polite">{recording ? `Recording ${Math.floor(recordingSeconds / 60)}:${String(recordingSeconds % 60).padStart(2, '0')}` : ''}</strong>
        {recordedBlob && <button type="button" className="button secondary" onClick={retake} disabled={loading || Boolean(sessionId)}>Retake</button>}
      </div>}
      {recording && <p className="muted" role="status">{faceAnalysis.status === 'tracking' ? 'Face and posture tracking active on this device.' : faceAnalysis.status === 'loading' ? 'Loading on-device visual analysis…' : 'Recording; visual tracking is not available yet.'}</p>}
      {cameraError && <div className="alert warning" role="alert">{cameraError}</div>}
      {faceAnalysis.error && <div className="alert warning" role="status">{faceAnalysis.error}</div>}
      {recordedBlob && <p className="muted">Preview your recording, then submit it with your response. After analysis you can download the video to your device or discard it; it is never uploaded.</p>}
    </section>
    <label>Your response<textarea value={speech.text} onChange={(e) => speech.setText(e.target.value)} rows="7" placeholder="Type here or use your microphone..." disabled={Boolean(sessionId)} /></label>
    {speech.error && <div className="alert warning">{speech.error}</div>}
    {error && <div className="alert">{error}</div>}
    <div className="actions"><button type="button" className="button secondary" onClick={speech.listening ? speech.stop : speech.start} disabled={Boolean(sessionId)}>{speech.listening ? 'Stop microphone' : 'Start microphone'}</button><button type="button" className="button" onClick={submit} disabled={loading || recording || Boolean(sessionId)}>{loading ? 'Generating feedback...' : sessionId ? 'Practice completed' : 'Submit for feedback'}</button></div>
  </section>
  {feedback && <section className="card feedback-card">
    <h2>Measured observations</h2>
    <h3>Speech pacing estimate</h3>
    <p>{speechMetrics ? `${speechMetrics.transcriptWordCount} transcript words in ${recordingSeconds || 0} seconds (approximately ${speechMetrics.wordsPerMinute ?? 'not measured'} words per minute, using the full recording duration).` : 'Pacing measurements are available when you record a video and audio response.'}</p>
    <p>Pauses: {speechMetrics ? `${speechMetrics.pauseCount} detected pauses over 0.7 seconds; estimated silence ${speechMetrics.estimatedSilenceSeconds} seconds.` : 'Not measured.'} Silence is estimated from microphone levels and can include quiet speech or background noise.</p>
    <h3>Visual presentation (browser landmark samples)</h3>
    {visualAnalysis ? <ul>
      <li>One face visible in {visualAnalysis.faceVisiblePercent === null ? 'no analyzed samples' : `${visualAnalysis.faceVisiblePercent}% of ${visualAnalysis.sampleCount} samples`}.</li>
      <li>Approximate camera-facing orientation in {visualAnalysis.cameraFacingPercent === null ? 'no analyzed face samples' : `${visualAnalysis.cameraFacingPercent}% of visible-face samples`}.</li>
      <li>Tracked head movement: {visualAnalysis.headMovementEventsPerMinute ?? 'not measured'} detected movements per minute; tracking stability {visualAnalysis.trackingStabilityPercent === null ? 'not measured' : `${visualAnalysis.trackingStabilityPercent}%`}.</li>
      <li>Upper-body / shoulder cues: {visualAnalysis.upperBodySamples ? `shoulders visible in ${visualAnalysis.upperBodySamples} samples; approximately level in ${visualAnalysis.levelShoulderPercent}% of those samples` : 'shoulders were not sufficiently visible to assess'}.</li>
      <li>More than one face appeared in {visualAnalysis.multipleFaceSamples} samples. Mouth/jaw shape changed between {visualAnalysis.mouthMovementSamples} sample pairs; this is not an emotion assessment.</li>
    </ul> : <p>No video-based observations were captured.</p>}
    <p className="muted">These are approximate visual/microphone observations, not diagnoses or measures of emotion, honesty, personality, or confidence. Landmark percentages require available samples.</p>
    <h3>Visual suggestions based on measured observations</h3>
    {visualAnalysis ? (visualSuggestions.length ? <ul>{visualSuggestions.map((suggestion) => <li key={suggestion}>{suggestion}</li>)}</ul> : <p>No specific visual adjustment was indicated by the available samples; natural movement is expected.</p>) : <p>No visual suggestions because this session did not include a video recording.</p>}
    <FeedbackCard feedback={feedback} title="Speech analysis and AI-generated suggestions" />
    <h3>Overall next steps</h3>
    <p>Use the language suggestions above to refine your answer. For video practice, check that your face is well framed and your shoulders are visible; repeat the response and compare the measured observations.</p>
  </section>}
  {consentStatus === 'pending' && <section className="card consent-card">
    <h2>Would you like to save your video recording for future reference?</h2>
    <p>The video is held only in this page. Save My Video downloads it directly to your device; no copy is sent to the backend or a cloud storage service.</p>
    <div className="actions"><button type="button" className="button" onClick={downloadVideo}>Save My Video</button><button type="button" className="button secondary" onClick={chooseNotToSave}>Don’t Save My Video</button></div>
  </section>}
  {consentStatus === 'downloaded' && <p className="alert warning" role="status">{downloadConfirmation}</p>}
  {consentStatus === 'declined' && <p className="muted" role="status">Recording discarded from browser memory. No video was uploaded.</p>}
  {sessionId && consentStatus !== 'pending' && <button type="button" className="button secondary" onClick={startAnotherPractice}>Start another practice</button>}
  </>;
}

export function Speaking() { return <PracticeShell type="speaking" title="AI speaking practice" endpoint="/ai/speaking-feedback" defaultTopic="Why is effective communication important for engineers?" />; }
export function Presentation() { return <PracticeShell type="presentation" title="Presentation practice" endpoint="/ai/presentation-feedback" defaultTopic="The impact of renewable energy" />; }
