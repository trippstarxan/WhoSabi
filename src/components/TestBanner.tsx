/** Shown wherever a payment is simulated, so it is never mistaken for real money (PRD FR9). */
export function TestBanner({ children }: { children?: string }) {
  return (
    <p className="req__test" role="note">
      <strong>Test environment.</strong> {children ?? 'Payments on this screen are simulated. No real money moves.'}
    </p>
  );
}
