import { useCallback, useEffect, useState } from "react";
import useCamera from "../hooks/useCamera";
import logger from "../utils/logger";

const microphoneErrorMessage = (error) => {
  const code = error?.name || "";
  if (code === "NotAllowedError" || code === "PermissionDeniedError") {
    return "Microphone permission denied. Please allow microphone access.";
  }
  if (code === "NotFoundError" || code === "DevicesNotFoundError") {
    return "No microphone device detected.";
  }
  if (code === "NotReadableError" || code === "TrackStartError") {
    return "Microphone is currently in use by another app.";
  }
  return error?.message || "Unable to access microphone.";
};

const checkMicrophone = async () => {
  if (
    typeof navigator === "undefined" ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== "function"
  ) {
    return {
      ready: false,
      message: "Microphone API is not supported in this browser."
    };
  }

  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    logger.info("SpeechEngine", "microphone permission granted");
    return { ready: true, message: "Microphone is ready." };
  } catch (error) {
    const message = microphoneErrorMessage(error);
    logger.error("SpeechEngine", "microphone check failed", { message });
    return { ready: false, message };
  } finally {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
  }
};

export default function DeviceSetup({ onBack, onReady }) {
  const {
    isSupported,
    videoRef,
    isActive,
    error: cameraError,
    startCamera,
    retryCamera
  } = useCamera({ autoStart: false });

  const [checking, setChecking] = useState(true);
  const [micStatus, setMicStatus] = useState({
    ready: false,
    message: "Checking microphone..."
  });

  const runDeviceCheck = useCallback(async () => {
    setChecking(true);
    const cameraReady = await startCamera();
    const micResult = await checkMicrophone();
    setMicStatus(micResult);
    setChecking(false);

    return {
      cameraReady,
      micReady: micResult.ready
    };
  }, [startCamera]);

  useEffect(() => {
    runDeviceCheck();
  }, [runDeviceCheck]);

  const handleContinue = async () => {
    const status = {
      cameraReady: isActive,
      micReady: micStatus.ready
    };
    onReady?.(status);
  };

  const cameraHealthy = isSupported && isActive;
  const micHealthy = micStatus.ready;

  return (
    <div className="panel">
      <h2>Step 3: Device Setup</h2>
      <p className="muted">
        Confirm camera and microphone access before starting the live interview.
      </p>

      <div className="device-grid">
        <div className="camera-tile">
          <video ref={videoRef} autoPlay muted playsInline />
          {!cameraHealthy && (
            <p className="alert alert-error">
              {cameraError || "Camera preview is unavailable."}
            </p>
          )}
        </div>

        <div className="status-block">
          <h3>Checks</h3>
          <p>
            Camera:{" "}
            <strong className={cameraHealthy ? "ok" : "bad"}>
              {cameraHealthy ? "Ready" : "Not ready"}
            </strong>
          </p>
          <p>
            Microphone:{" "}
            <strong className={micHealthy ? "ok" : "bad"}>
              {micHealthy ? "Ready" : "Not ready"}
            </strong>
          </p>
          <p className="muted">{micStatus.message}</p>
          {checking && <p className="muted">Running checks...</p>}

          <div className="row">
            <button className="btn btn-secondary" type="button" onClick={retryCamera}>
              Retry Camera
            </button>
            <button className="btn btn-ghost" type="button" onClick={runDeviceCheck}>
              Re-check Devices
            </button>
          </div>
        </div>
      </div>

      <div className="row">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          Back
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!cameraHealthy || !micHealthy}
          onClick={handleContinue}
        >
          Continue to Interview
        </button>
      </div>
    </div>
  );
}
