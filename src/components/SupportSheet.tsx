import { Sheet } from './Sheet';
import { btnClass } from './Button';

/** "Talk to a person" — the human-support route the PRD asks for (FR7). */
export function SupportSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Human support">
      <p>
        A real person from the WhoSabi team handles anything the app can’t: verification questions,
        payment problems and disputes. AI never decides those.
      </p>
      <p>Live support contact details are being set up for the pilot and will appear here.</p>
      <div className="sheet__footer">
        <button type="button" className={btnClass('primary', { size: 'lg', block: true })} onClick={onClose}>
          Got it
        </button>
      </div>
    </Sheet>
  );
}
