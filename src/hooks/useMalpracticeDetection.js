import { useCallback, useEffect, useRef, useState } from "react";

export default function useMalpracticeDetection({ isActive = false, onAlert } = {}) {
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [copyPasteCount, setCopyPasteCount] = useState(0);
  const [windowBlurCount, setWindowBlurCount] = useState(0);
  const [alerts, setAlerts] = useState([]);
  const isActiveRef = useRef(isActive);

  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);

  const addAlert = useCallback((message, severity = "warning") => {
    const alert = {
      message,
      severity,
      timestamp: new Date().toISOString(),
      id: Date.now() + Math.random()
    };
    setAlerts((prev) => [...prev, alert]);
    onAlert?.(alert);
  }, [onAlert]);

  useEffect(() => {
    if (!isActive) return undefined;

    const handleVisibilityChange = () => {
      if (!isActiveRef.current) return;
      if (document.hidden) {
        setTabSwitchCount((n) => n + 1);
        addAlert("Tab switch detected - please stay on the interview tab.", "warning");
      }
    };

    const handleBlur = () => {
      if (!isActiveRef.current) return;
      setWindowBlurCount((n) => {
        const next = n + 1;
        if (next >= 3) {
          addAlert("Window focus lost multiple times. Malpractice flag raised.", "danger");
        }
        return next;
      });
    };

    const handleCopy = () => {
      if (!isActiveRef.current) return;
      setCopyPasteCount((n) => n + 1);
      addAlert("Copy action detected during interview.", "info");
    };

    const handlePaste = () => {
      if (!isActiveRef.current) return;
      setCopyPasteCount((n) => n + 1);
      addAlert("Paste action detected during interview.", "warning");
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);
    document.addEventListener("copy", handleCopy);
    document.addEventListener("paste", handlePaste);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
      document.removeEventListener("copy", handleCopy);
      document.removeEventListener("paste", handlePaste);
    };
  }, [isActive, addAlert]);

  const getMalpracticeReport = useCallback(() => {
    const focusFlags = tabSwitchCount + windowBlurCount;
    return {
      tabSwitchCount,
      copyPasteCount,
      windowBlurCount,
      totalFlags: tabSwitchCount + copyPasteCount + windowBlurCount,
      alerts,
      riskLevel: focusFlags > 3 ? "HIGH" : focusFlags > 1 ? "MEDIUM" : "LOW"
    };
  }, [tabSwitchCount, copyPasteCount, windowBlurCount, alerts]);

  return {
    tabSwitchCount,
    copyPasteCount,
    windowBlurCount,
    alerts,
    getMalpracticeReport
  };
}
