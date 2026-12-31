import { useEffect, useRef, useState } from 'react';
import { FaceLandmarker, FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';

const wasmUrl = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm';
const faceModelUrl = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const poseModelUrl = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

async function createLandmarker(factory, fileset, options) {
  try {
    return await factory.createFromOptions(fileset, {
      ...options,
      baseOptions: { ...options.baseOptions, delegate: 'GPU' },
    });
  } catch {
    return factory.createFromOptions(fileset, {
      ...options,
      baseOptions: { ...options.baseOptions, delegate: 'CPU' },
    });
  }
}

function createMetrics() {
  return {
    samples: 0,
    oneFace: 0,
    multipleFaces: 0,
    cameraFacing: 0,
    stableFrames: 0,
    movementEvents: 0,
    postureSamples: 0,
    levelShoulders: 0,
    mouthMovementSamples: 0,
    lastCenter: null,
    lastMouthGap: null,
  };
}

export default function useFaceAnalysis(videoRef, enabled) {
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const metricsRef = useRef(createMetrics());

  useEffect(() => {
    if (!enabled) {
      setStatus('idle');
      setError('');
      return undefined;
    }
    let cancelled = false;
    let timer;
    let faceLandmarker;
    let poseLandmarker;

    async function start() {
      try {
        setStatus('loading');
        setError('');
        const fileset = await FilesetResolver.forVisionTasks(wasmUrl);
        const [face, pose] = await Promise.all([
          createLandmarker(FaceLandmarker, fileset, {
            baseOptions: { modelAssetPath: faceModelUrl },
            runningMode: 'VIDEO',
            numFaces: 2,
            outputFaceBlendshapes: false,
          }),
          createLandmarker(PoseLandmarker, fileset, {
            baseOptions: { modelAssetPath: poseModelUrl },
            runningMode: 'VIDEO',
            numPoses: 1,
          }),
        ]);
        if (cancelled) {
          face.close();
          pose.close();
          return;
        }
        faceLandmarker = face;
        poseLandmarker = pose;
        setStatus('tracking');
        timer = window.setInterval(() => {
          const video = videoRef.current;
          if (!video || video.readyState < 2 || !video.videoWidth) return;
          try {
            const timestamp = performance.now();
            const faces = faceLandmarker.detectForVideo(video, timestamp).faceLandmarks;
            const poses = poseLandmarker.detectForVideo(video, timestamp).poseLandmarks;
            const metrics = metricsRef.current;
            metrics.samples += 1;
            if (faces.length > 1) metrics.multipleFaces += 1;
            if (faces.length === 1) {
              const points = faces[0];
              const center = points[1];
              const eyeLeft = points[33];
              const eyeRight = points[263];
              const eyeWidth = Math.abs(eyeLeft.x - eyeRight.x);
              const eyeCenter = (eyeLeft.x + eyeRight.x) / 2;
              if (eyeWidth > 0) {
                metrics.oneFace += 1;
                if (Math.abs(center.x - eyeCenter) / eyeWidth < 0.18) metrics.cameraFacing += 1;
                if (metrics.lastCenter) {
                  const movement = Math.hypot(center.x - metrics.lastCenter.x, center.y - metrics.lastCenter.y);
                  if (movement < 0.12) metrics.stableFrames += 1;
                  if (movement > 0.025) metrics.movementEvents += 1;
                }
                metrics.lastCenter = { x: center.x, y: center.y };
                const mouthGap = Math.abs(points[14].y - points[13].y);
                if (metrics.lastMouthGap !== null && Math.abs(mouthGap - metrics.lastMouthGap) > 0.008) {
                  metrics.mouthMovementSamples += 1;
                }
                metrics.lastMouthGap = mouthGap;
              }
            } else {
              metrics.lastCenter = null;
              metrics.lastMouthGap = null;
            }
            const shoulders = poses[0];
            if (shoulders?.[11]?.visibility > 0.5 && shoulders?.[12]?.visibility > 0.5) {
              metrics.postureSamples += 1;
              if (Math.abs(shoulders[11].y - shoulders[12].y) < 0.08) metrics.levelShoulders += 1;
            }
          } catch {
            setStatus('error');
            setError('Face tracking stopped unexpectedly. Your recording can still be submitted for speech feedback.');
            window.clearInterval(timer);
          }
        }, 400);
      } catch {
        if (!cancelled) {
          setStatus('error');
          setError('Visual analysis could not load. Check your internet connection; speech practice is still available.');
        }
      }
    }

    start();
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      faceLandmarker?.close();
      poseLandmarker?.close();
    };
  }, [enabled, videoRef]);

  const reset = () => {
    metricsRef.current = createMetrics();
  };

  const snapshot = (durationSeconds) => {
    const metrics = metricsRef.current;
    const samples = metrics.samples;
    const faceSamples = metrics.oneFace;
    const rate = (count) => (samples ? Math.round((count / samples) * 100) : null);
    return {
      sampleCount: samples,
      faceVisiblePercent: rate(faceSamples),
      multipleFaceSamples: metrics.multipleFaces,
      cameraFacingPercent: faceSamples ? Math.round((metrics.cameraFacing / faceSamples) * 100) : null,
      trackingStabilityPercent: faceSamples > 1 ? Math.round((metrics.stableFrames / (faceSamples - 1)) * 100) : null,
      headMovementEventsPerMinute: durationSeconds > 0 ? Math.round((metrics.movementEvents * 60) / durationSeconds) : null,
      mouthMovementSamples: metrics.mouthMovementSamples,
      upperBodySamples: metrics.postureSamples,
      levelShoulderPercent: metrics.postureSamples ? Math.round((metrics.levelShoulders / metrics.postureSamples) * 100) : null,
    };
  };

  return { status, error, reset, snapshot };
}
