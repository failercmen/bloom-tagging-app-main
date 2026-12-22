import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useI18n } from "~/lib/i18n";

const STORAGE_KEY = "bloom-tagging-tour-v1";

const STEPS = [
  "tour.step1",
  "tour.step2",
  "tour.step3",
  "tour.step4",
  "tour.step5",
] as const;

export function TaggingTour() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) !== "1") {
        setOpen(true);
      }
    } catch {
      setOpen(true);
    }
  }, []);

  function finish() {
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // ignore
    }
    setOpen(false);
  }

  if (!open) return null;

  const isLast = step >= STEPS.length - 1;

  return (
    <div className="tour-overlay">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tagging-tour-title"
        className="tour-dialog"
      >
        <div className="panel-body space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                {t("tour.badge", { step: step + 1, total: STEPS.length })}
              </p>
              <h2
                id="tagging-tour-title"
                className="mt-1 text-2xl font-extrabold tracking-tight"
              >
                {t("tour.title")}
              </h2>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={finish}
            >
              {t("tour.skip")}
            </button>
          </div>

          <p className="text-base leading-relaxed opacity-80">
            {t(STEPS[step])}
          </p>

          {step === 0 ? (
            <p className="tour-note">
              {t("tour.revisedNote")}{" "}
              <Link className="link link-primary font-medium" to="/bloom">
                {t("nav.bloom")}
              </Link>
            </p>
          ) : null}

          <div className="flex items-center gap-2">
            {STEPS.map((_, i) => (
              <span
                key={STEPS[i]}
                className={`h-1.5 flex-1 rounded-full ${
                  i <= step ? "bg-primary" : "bg-base-300"
                }`}
              />
            ))}
          </div>

          <div className="flex flex-wrap justify-between gap-2">
            <button
              type="button"
              className="btn btn-ghost"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              {t("tagger.previous")}
            </button>
            {isLast ? (
              <button type="button" className="btn btn-primary" onClick={finish}>
                {t("tour.start")}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setStep((s) => s + 1)}
              >
                {t("tour.next")}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
