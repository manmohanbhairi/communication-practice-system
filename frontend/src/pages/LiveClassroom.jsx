import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

let jitsiScriptPromise;

function loadJitsiScript() {
  if (window.JitsiMeetExternalAPI) return Promise.resolve();
  if (jitsiScriptPromise) return jitsiScriptPromise;

  jitsiScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://meet.jit.si/external_api.js';
    script.async = true;
    script.onload = () => {
      if (window.JitsiMeetExternalAPI) resolve();
      else {
        jitsiScriptPromise = null;
        reject(new Error('Jitsi Meet API did not initialize.'));
      }
    };
    script.onerror = () => {
      jitsiScriptPromise = null;
      reject(new Error('Could not load Jitsi Meet. Check your internet connection and try again.'));
    };
    document.head.appendChild(script);
  });
  return jitsiScriptPromise;
}

function scheduledLabel(onlineClass) {
  const date = new Date(onlineClass.scheduledDate).toISOString().slice(0, 10);
  const formattedDate = new Date(`${date}T00:00:00.000Z`).toLocaleDateString(undefined, { timeZone: 'UTC' });
  return `${formattedDate} at ${onlineClass.startTime} (${onlineClass.timeZone})`;
}

export default function LiveClassroom() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const meetingNode = useRef(null);
  const meetingApi = useRef(null);
  const [onlineClass, setOnlineClass] = useState(null);
  const [loading, setLoading] = useState(true);
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState('');
  const [meetingStatus, setMeetingStatus] = useState('Connecting to Jitsi Meet…');

  useEffect(() => {
    let active = true;
    api.get(`/classes/${id}`)
      .then(({ data }) => { if (active) setOnlineClass(data.class); })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load this class.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (!onlineClass || onlineClass.status !== 'live' || !onlineClass.roomName || !meetingNode.current) return undefined;
    let active = true;
    loadJitsiScript()
      .then(() => {
        if (!active || !meetingNode.current || meetingApi.current) return;
        const apiInstance = new window.JitsiMeetExternalAPI('meet.jit.si', {
          roomName: onlineClass.roomName,
          parentNode: meetingNode.current,
          width: '100%',
          height: '100%',
          userInfo: { displayName: user?.name || 'Class participant' },
          configOverwrite: {
            prejoinPageEnabled: true,
            toolbarButtons: ['microphone', 'camera', 'desktop', 'chat', 'raisehand', 'hangup'],
          },
        });
        meetingApi.current = apiInstance;
        apiInstance.addListener('videoConferenceJoined', () => {
          if (active) setMeetingStatus('Connected to the live class.');
        });
        apiInstance.addListener('videoConferenceLeft', () => {
          if (active) setMeetingStatus('You left the meeting.');
        });
        apiInstance.addListener('errorOccurred', (event) => {
          if (active) setError(event?.isFatal
            ? 'Jitsi reported a connection problem. Try leaving and joining the class again.'
            : 'Jitsi reported a meeting issue. Check your connection and device permissions.');
        });
        apiInstance.addListener('cameraError', () => {
          if (active) setError('Jitsi could not access your camera. Check browser permissions and device availability.');
        });
        apiInstance.addListener('micError', () => {
          if (active) setError('Jitsi could not access your microphone. Check browser permissions and device availability.');
        });
        apiInstance.addListener('browserSupport', (event) => {
          if (active && event?.supported === false) setError('This browser does not support all Jitsi meeting features.');
        });
      })
      .catch((loadError) => { if (active) setError(loadError.message); });

    return () => {
      active = false;
      meetingApi.current?.dispose();
      meetingApi.current = null;
    };
  }, [onlineClass, user?.name]);

  const endClass = async () => {
    setEnding(true);
    setError('');
    try {
      await api.patch(`/classes/${id}/end`);
      meetingApi.current?.executeCommand('hangup');
      navigate('/classrooms', { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to end this class. Please try again.');
      setEnding(false);
    }
  };

  if (loading) return <div className="page-status">Loading classroom…</div>;
  if (!onlineClass) return <section className="card"><div className="alert" role="alert">{error || 'Class not found.'}</div><Link className="button secondary" to="/classrooms">Back to classes</Link></section>;

  const faculty = user?.role === 'faculty';
  const canJoin = onlineClass.status === 'live' && Boolean(onlineClass.roomName);
  return (
    <section className="live-classroom">
      <header className="page-header">
        <div><span className="eyebrow">Live online classroom</span><h1>{onlineClass.title}</h1></div>
        <Link className="button secondary" to="/classrooms">Back to classes</Link>
      </header>
      <div className="card classroom-details">
        <p><strong>{onlineClass.subject}</strong> · {onlineClass.topic}</p>
        <p>{onlineClass.description}</p>
        <p>Faculty: {onlineClass.facultyName} · {scheduledLabel(onlineClass)}</p>
        <span className={`class-status ${onlineClass.status}`}>{onlineClass.status}</span>
      </div>
      {error && <div className="alert" role="alert">{error}</div>}
      {canJoin ? (
        <>
          <p className="muted" role="status">{meetingStatus}</p>
          <div className="meeting-frame" ref={meetingNode} aria-label="Jitsi Meet live classroom" />
          {faculty && <div className="classroom-end">
            <p className="alert warning">Ending marks this class completed and disconnects you. The public Jitsi service may leave other participants connected until they leave.</p>
            <button className="button danger" onClick={endClass} disabled={ending}>{ending ? 'Ending class…' : 'End class'}</button>
          </div>}
        </>
      ) : (
        <div className="card classroom-unavailable">
          <h2>{onlineClass.status === 'completed' ? 'This class has ended' : 'This class is not live yet'}</h2>
          <p>{faculty ? 'Start the class from your online classes dashboard before joining.' : 'You can join after faculty starts the class.'}</p>
          {faculty && onlineClass.status === 'scheduled' && <Link className="button" to="/classrooms">Go to faculty classes</Link>}
        </div>
      )}
      <p className="muted jitsi-disclosure">Meetings are provided by the free public meet.jit.si service. Camera and microphone permissions are controlled by your browser. This app does not record meetings.</p>
    </section>
  );
}
