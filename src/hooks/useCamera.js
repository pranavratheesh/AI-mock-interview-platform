import { useCallback, useEffect, useRef, useState } from "react";
import logger from "../utils/logger";

const toFriendlyMessage = (error) => {
  const code = error?.name || "";
  if (code === "NotAllowedError" || code === "PermissionDeniedError") {
    return "Camera permission was denied. Please allow camera access.";
  }
  if (code === "NotFoundError" || code === "DevicesNotFoundError") {
    return "No camera was found on this device.";
  }
  if (code === "NotReadableError" || code === "TrackStartError") {
    return "Camera is already in use by another application.";
  }
  return error?.message || "Unable to access the camera.";
};

export default function useCamera({ autoStart = false, constraints } = {}) {
  const isSupported =
    typeof navigator !== "undefined" &&
    !!navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === "function";

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const startInFlightRef = useRef(null);

  const [isActive, setIsActive] = useState(false);
  const [permissionState, setPermissionState] = useState("unknown");
  const [error, setError] = useState(null);

  const attachStreamToVideo = useCallback((stream) => {
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  }, []);

  const stopCamera = useCallback(() => {
    const stream = streamRef.current;
    const hadStream = Boolean(stream);

    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }

    streamRef.current = null;
    startInFlightRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setIsActive(false);
    if (hadStream) {
      logger.info("CameraEngine", "stream stopped");
    }
  }, []);

  const startCamera = useCallback(
    async ({ forceRestart = false } = {}) => {
      if (!isSupported) {
        const nextError = "Camera API is not supported in this browser.";
        setError(nextError);
        setPermissionState("unsupported");
        return false;
      }

      if (startInFlightRef.current) {
        return startInFlightRef.current;
      }

      if (streamRef.current && !forceRestart) {
        attachStreamToVideo(streamRef.current);
        setIsActive(true);
        setPermissionState("granted");
        return true;
      }

      if (forceRestart) {
        stopCamera();
      }

      setError(null);

      const startPromise = (async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia(
            constraints || {
              video: {
                width: { ideal: 1280 },
                height: { ideal: 720 },
                facingMode: "user"
              },
              audio: false
            }
          );

          streamRef.current = stream;
          attachStreamToVideo(stream);
          setIsActive(true);
          setPermissionState("granted");
          logger.info("CameraEngine", "stream started");
          return true;
        } catch (cameraError) {
          const message = toFriendlyMessage(cameraError);
          setError(message);
          setIsActive(false);
          setPermissionState("denied");
          logger.error("CameraEngine", "stream start failed", { message });
          return false;
        } finally {
          startInFlightRef.current = null;
        }
      })();

      startInFlightRef.current = startPromise;
      return startPromise;
    },
    [attachStreamToVideo, constraints, isSupported, stopCamera]
  );

  const retryCamera = useCallback(async () => {
    logger.info("CameraEngine", "retry requested");
    return startCamera({ forceRestart: true });
  }, [startCamera]);

  useEffect(() => {
    if (autoStart) {
      startCamera();
    }
  }, [autoStart, startCamera]);

  useEffect(() => () => stopCamera(), [stopCamera]);

  return {
    isSupported,
    videoRef,
    isActive,
    permissionState,
    error,
    streamRef,
    startCamera,
    stopCamera,
    retryCamera
  };
}
