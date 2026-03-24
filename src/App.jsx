import { useEffect, useState } from "react";
import Home from "./pages/Home";
import InterviewSetup from "./components/InterviewSetup";
import DeviceSetup from "./components/DeviceSetup";
import Interview from "./components/Interview";

const STEPS = {
  HOME: "home",
  SETUP: "setup",
  DEVICE: "device",
  INTERVIEW: "interview"
};

const STEP_PATHS = {
  [STEPS.HOME]: "/",
  [STEPS.SETUP]: "/setup",
  [STEPS.DEVICE]: "/device",
  [STEPS.INTERVIEW]: "/interview"
};

const PATH_STEPS = {
  "/": STEPS.HOME,
  "/setup": STEPS.SETUP,
  "/device": STEPS.DEVICE,
  "/interview": STEPS.INTERVIEW
};

const resolveStepFromPath = (pathName) => PATH_STEPS[pathName] || STEPS.HOME;

export default function App() {
  const defaultSetup = {
    fullName: "",
    email: "",
    role: "",
    skills: "",
    skillsList: [],
    experience: "",
    durationMinutes: 15,
    durationSec: 900,
    adminQuestions: []
  };

  const [step, setStep] = useState(() => resolveStepFromPath(window.location.pathname));
  const [jobSetup, setJobSetup] = useState(defaultSetup);

  const [deviceStatus, setDeviceStatus] = useState({
    cameraReady: false,
    micReady: false
  });

  useEffect(() => {
    const onPopState = () => {
      setStep(resolveStepFromPath(window.location.pathname));
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    const nextPath = STEP_PATHS[step] || "/";
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, "", nextPath);
    }
  }, [step]);

  const resetFlow = () => {
    setStep(STEPS.HOME);
    setDeviceStatus({ cameraReady: false, micReady: false });
    setJobSetup(defaultSetup);
  };

  if (step === STEPS.HOME) {
    return <Home onStart={() => setStep(STEPS.SETUP)} />;
  }

  return (
    <main className="app-shell">
      <section className="bg-orb bg-orb-one" />
      <section className="bg-orb bg-orb-two" />

      <div className="container">
        <header className="app-header">
          <p className="eyebrow">Future Mug</p>
          <h1>AI Interview Web Application</h1>
        </header>

        {step === STEPS.SETUP && (
          <InterviewSetup
            defaultValue={jobSetup}
            onBack={resetFlow}
            onNext={(nextSetup) => {
              setJobSetup(nextSetup);
              setStep(STEPS.DEVICE);
            }}
          />
        )}

        {step === STEPS.DEVICE && (
          <DeviceSetup
            onBack={() => setStep(STEPS.SETUP)}
            onReady={(status) => {
              setDeviceStatus(status);
              setStep(STEPS.INTERVIEW);
            }}
          />
        )}

        {step === STEPS.INTERVIEW && (
          <Interview
            jobSetup={jobSetup}
            deviceStatus={deviceStatus}
            onRestart={resetFlow}
            onBackToDevice={() => setStep(STEPS.DEVICE)}
          />
        )}
      </div>
    </main>
  );
}
