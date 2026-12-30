import { AnimatePresence, motion } from 'framer-motion';

// See DepthDial.jsx — capitalised alias so no-unused-vars sees the import used.
const MotionAside = motion.aside;
import { X, CornerDownRight } from 'lucide-react';
import { DEPTH_LABELS } from '../../lib/schemas/blueprint.js';

/*
  The Simplification Ledger.

  Every ELI5 tool hands you a simplification and walks away. This is the part that comes
  back for it: when a learner climbs to a deeper rung, we name the scaffold being removed
  and say what it left out. It is only possible because depth is durable app state — a
  stateless chat has no memory of which crutch it gave you.

  Framed as "what we left out", never "we lied": the entries are model-written, and a
  scaffold that makes the real version learnable is not a mistake.
*/
export default function LedgerDrawer({ entries, fromDepth, toDepth, onClose }) {
  const open = Boolean(entries?.length);

  return (
    <AnimatePresence>
      {open && (
        <MotionAside
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ type: 'spring', stiffness: 380, damping: 34 }}
          className="pointer-events-auto overflow-hidden rounded-xl border border-[var(--accent)]/30 bg-surface shadow-[var(--shadow-panel)]"
          role="status"
          aria-live="polite"
        >
          <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-3.5">
            <div>
              <h3 className="text-sm font-medium text-ink-950">What we were leaving out</h3>
              <p className="mt-0.5 text-xs text-ink-500">
                Moving from {DEPTH_LABELS[fromDepth] || fromDepth} to{' '}
                {DEPTH_LABELS[toDepth] || toDepth}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Dismiss"
              className="-mr-1 -mt-1 rounded-md p-1.5 text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-800"
            >
              <X size={15} />
            </button>
          </header>

          <ul className="divide-y divide-line">
            {entries.map((e, i) => (
              <li key={`${e.claim}-${i}`} className="px-5 py-4">
                <p className="text-sm text-ink-500">
                  <span className="text-ink-400">At depth {e.introducedAtDepth} we said:</span>{' '}
                  <span className="italic text-ink-700">“{e.claim}”</span>
                </p>
                <p className="mt-2 flex gap-2 text-sm leading-relaxed text-ink-800">
                  <CornerDownRight
                    size={14}
                    className="mt-1 shrink-0 text-[var(--accent)]"
                    aria-hidden="true"
                  />
                  <span>{e.whatItLeavesOut}</span>
                </p>
              </li>
            ))}
          </ul>
        </MotionAside>
      )}
    </AnimatePresence>
  );
}
