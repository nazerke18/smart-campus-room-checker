import { useMemo, useState } from "react";
import { isVerdictStale } from "@/lib/verdictStale";
import {
  Building2,
  Clock,
  CheckCircle2,
  XCircle,
  Wrench,
  CalendarClock,
  Info,
  Timer,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import {
  checkAvailability,
  formatClock,
  toMinutes,
  type AvailabilityVerdict,
  type Slot,
} from "@/lib/booking";
import { CURRENT_FICTIONAL_MIN, EXISTING_BOOKINGS } from "@/lib/bookingFixtures";
import {
  explainAvailability,
  reasonCodeFromVerdict,
} from "@/lib/explainAvailability";

const ROOM_NAME = "Thompson Engineering Hall";
const ROOM_NUMBER = "Room 204B";

export default function App() {
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("11:00");
  const [untilMidnight, setUntilMidnight] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [result, setResult] = useState<AvailabilityVerdict | null>(null);
  const [requested, setRequested] = useState<Slot | null>(null);
  const [explanation, setExplanation] = useState<string | null>(null);
  // Inputs as they were when the shown verdict was computed. If they have
  // changed since, the verdict (and any explanation built from it) is stale.
  const [checkedInputs, setCheckedInputs] = useState<{
    startTime: string;
    endTime: string;
    untilMidnight: boolean;
    blocked: boolean;
  } | null>(null);

  const startMin = toMinutes(startTime);
  const endMin = untilMidnight ? 1440 : toMinutes(endTime);

  const duration = useMemo(() => {
    if (startMin == null || endMin == null) return null;
    return endMin - startMin;
  }, [startMin, endMin]);

  function handleCheck() {
    const verdict = checkAvailability(
      { startMin, endMin },
      { now: CURRENT_FICTIONAL_MIN, blocked, bookings: EXISTING_BOOKINGS }
    );
    setResult(verdict);
    setRequested(verdict.slot ?? null);
    setExplanation(null);
    setCheckedInputs({ startTime, endTime, untilMidnight, blocked });
  }

  function reset() {
    setStartTime("10:00");
    setEndTime("11:00");
    setUntilMidnight(false);
    setBlocked(false);
    setResult(null);
    setRequested(null);
    setExplanation(null);
    setCheckedInputs(null);
  }

  const dayMax = 1440;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-sky-50 to-slate-100 text-slate-800">
      <div className="mx-auto flex min-h-screen max-w-3xl flex-col px-4 py-8 sm:px-6 sm:py-12">
        {/* Header */}
        <header className="mb-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-600 text-white shadow-sm">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
                Smart Campus
              </p>
              <h1 className="text-xl font-bold leading-tight text-slate-900 sm:text-2xl">
                Room Availability Checker
              </h1>
            </div>
          </div>
        </header>

        {/* Room card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{ROOM_NAME}</h2>
              <p className="text-sm text-slate-500">{ROOM_NUMBER} · Capacity 36 · Projector</p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                blocked
                  ? "bg-rose-100 text-rose-700"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  blocked ? "bg-rose-500" : "bg-emerald-500"
                }`}
              />
              {blocked ? "Blocked" : "Operational"}
            </span>
          </div>

          {/* Current fictional time */}
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3">
            <Clock className="h-5 w-5 shrink-0 text-slate-400" />
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm">
              <span className="text-slate-500">Current fictional time:</span>
              <span className="font-semibold text-slate-900">
                {formatClock(CURRENT_FICTIONAL_MIN)}
              </span>
              <span className="text-slate-400">({CURRENT_FICTIONAL_MIN} min after midnight)</span>
            </div>
          </div>

          {/* Blocked simulation toggle */}
          <label className="mt-4 flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-4 py-3 transition hover:bg-slate-50">
            <span className="flex items-center gap-2.5">
              <Wrench className="h-4 w-4 text-slate-400" />
              <span className="text-sm font-medium text-slate-700">
                Simulate room blocked (maintenance)
              </span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={blocked}
              onClick={() => setBlocked((b) => !b)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                blocked ? "bg-rose-500" : "bg-slate-300"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                  blocked ? "translate-x-5" : "translate-x-0.5"
                }`}
              />
            </button>
          </label>
        </section>

        {/* Time inputs */}
        <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
            <CalendarClock className="h-4 w-4" />
            Check a time slot
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Start */}
            <div>
              <label htmlFor="start-time" className="mb-1.5 block text-sm font-medium text-slate-700">
                Start time
              </label>
              <input
                id="start-time"
                type="time"
                value={startTime}
                step={60}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base text-slate-900 shadow-sm transition focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200"
              />
              {startMin != null && (
                <p className="mt-1 text-xs text-slate-400">
                  {formatClock(startMin)} · {startMin} min
                </p>
              )}
            </div>

            {/* End */}
            <div>
              <label htmlFor="end-time" className="mb-1.5 block text-sm font-medium text-slate-700">
                End time
              </label>
              <input
                id="end-time"
                type="time"
                value={endTime}
                step={60}
                disabled={untilMidnight}
                onChange={(e) => setEndTime(e.target.value)}
                className={`w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base text-slate-900 shadow-sm transition focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400`}
              />
              <div className="mt-1 flex items-center justify-between">
                <p className="text-xs text-slate-400">
                  {untilMidnight ? "Ends at midnight (24:00) · 1440 min" : `${formatClock(endMin ?? 0)} · ${endMin ?? 0} min`}
                </p>
                <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600">
                  <input
                    type="checkbox"
                    checked={untilMidnight}
                    onChange={(e) => setUntilMidnight(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-sky-600 focus:ring-sky-400"
                  />
                  Until 24:00
                </label>
              </div>
            </div>
          </div>

          {/* Duration hint */}
          {duration != null && duration > 0 && (
            <div
              className={`mt-4 flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                duration > 120
                  ? "bg-amber-50 text-amber-700"
                  : "bg-sky-50 text-sky-700"
              }`}
            >
              <Timer className="h-4 w-4 shrink-0" />
              <span>
                Slot length: <strong>{duration} min</strong>
                {duration > 120 ? " — exceeds the 120-minute maximum." : " — within the 120-minute limit."}
              </span>
            </div>
          )}

          {/* Actions */}
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleCheck}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-300 active:scale-[0.99]"
            >
              Check Availability
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Reset
            </button>
          </div>
        </section>

        {/* Result */}
        {result && (
          <section className="mt-5">
            <div
              className={`flex items-start gap-3 rounded-2xl border p-5 shadow-sm transition ${
                result.status === "available"
                  ? "border-emerald-200 bg-emerald-50"
                  : "border-rose-200 bg-rose-50"
              }`}
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                  result.status === "available"
                    ? "bg-emerald-500 text-white"
                    : "bg-rose-500 text-white"
                }`}
              >
                {result.status === "available" ? (
                  <CheckCircle2 className="h-6 w-6" />
                ) : (
                  <XCircle className="h-6 w-6" />
                )}
              </div>
              <div className="min-w-0">
                <p
                  className={`text-lg font-bold ${
                    result.status === "available" ? "text-emerald-800" : "text-rose-800"
                  }`}
                >
                  {result.status === "available" ? "Available" : "Unavailable"}
                </p>
                <p
                  className={`text-sm ${
                    result.status === "available" ? "text-emerald-700" : "text-rose-700"
                  }`}
                >
                  {result.reason}
                </p>
                {result.detail && (
                  <p className="mt-1 text-xs text-slate-500">{result.detail}</p>
                )}

                {explanation && (
                  <div
                    className={`mt-3 flex items-start gap-2 rounded-lg border px-3 py-2.5 ${
                      result.status === "available"
                        ? "border-emerald-200 bg-white/60"
                        : "border-rose-200 bg-white/60"
                    }`}
                  >
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-sky-700">
                        Mock AI explanation
                      </p>
                      <p className="text-sm leading-relaxed text-slate-700">{explanation}</p>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  disabled={isVerdictStale(checkedInputs, {
                    startTime,
                    endTime,
                    untilMidnight,
                    blocked,
                  })}
                  title={
                    isVerdictStale(checkedInputs, {
                      startTime,
                      endTime,
                      untilMidnight,
                      blocked,
                    })
                      ? "Inputs changed since the last check — run Check Availability again"
                      : undefined
                  }
                  onClick={() =>
                    setExplanation(
                      explainAvailability({
                        roomLabel: `${ROOM_NAME} — ${ROOM_NUMBER}`,
                        startTime: checkedInputs?.startTime ?? startTime,
                        endTime:
                          checkedInputs?.untilMidnight
                            ? "24:00"
                            : (checkedInputs?.endTime ?? endTime),
                        isAvailable: result.status === "available",
                        reasonCode: reasonCodeFromVerdict(result),
                      }).explanation
                    )
                  }
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-white px-3 py-2 text-xs font-semibold text-sky-700 shadow-sm transition enabled:hover:bg-sky-50 focus:outline-none focus:ring-2 focus:ring-sky-200 active:scale-[0.99] disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Explain Availability
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Day timeline */}
        <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-1 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
              <CalendarClock className="h-4 w-4" />
              Day schedule
            </h3>
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <span className="h-2 w-3 rounded-sm bg-sky-500" /> Booked
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-3 rounded-sm bg-emerald-500" /> Your slot
              </span>
            </div>
          </div>

          {/* Timeline bar */}
          <div className="relative mt-4 h-10 w-full overflow-hidden rounded-lg bg-slate-100">
            {EXISTING_BOOKINGS.map((b, i) => (
              <div
                key={i}
                className="absolute top-0 h-full bg-sky-500/80"
                style={{
                  left: `${(b.start / dayMax) * 100}%`,
                  width: `${((b.end - b.start) / dayMax) * 100}%`,
                }}
                title={`${b.title} · ${formatClock(b.start)}–${formatClock(b.end)}`}
              />
            ))}
            {requested && (
              <div
                className={`absolute top-0 h-full border-x-2 border-white ${
                  result?.status === "available" ? "bg-emerald-500/80" : "bg-rose-500/80"
                }`}
                style={{
                  left: `${(requested.start / dayMax) * 100}%`,
                  width: `${Math.max(
                    ((requested.end - requested.start) / dayMax) * 100,
                    0.6
                  )}%`,
                }}
                title={`Your slot · ${formatClock(requested.start)}–${formatClock(requested.end)}`}
              />
            )}
            {/* Current time marker */}
            <div
              className="absolute top-0 h-full w-0.5 bg-slate-900/70"
              style={{ left: `${(CURRENT_FICTIONAL_MIN / dayMax) * 100}%` }}
              title={`Now · ${formatClock(CURRENT_FICTIONAL_MIN)}`}
            />
          </div>

          {/* Axis labels */}
          <div className="mt-1.5 flex justify-between text-[10px] font-medium text-slate-400">
            <span>12 AM</span>
            <span>6 AM</span>
            <span>12 PM</span>
            <span>6 PM</span>
            <span>12 AM</span>
          </div>

          {/* Existing bookings list */}
          <ul className="mt-4 space-y-2">
            {EXISTING_BOOKINGS.map((b, i) => (
              <li
                key={i}
                className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"
              >
                <span className="font-medium text-slate-700">{b.title}</span>
                <span className="tabular-nums text-slate-500">
                  {formatClock(b.start)} – {formatClock(b.end)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Footer note */}
        <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-slate-400">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Prototype uses fictional data only. No bookings are created or modified — this tool only
          checks availability. Bookings are stored as integer minutes after midnight; touching
          endpoints do not count as overlapping.
        </p>
      </div>
    </div>
  );
}
