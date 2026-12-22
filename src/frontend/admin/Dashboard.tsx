export function Dashboard({ onSignOut }: { onSignOut: () => void }) {
  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <header className="flex items-center justify-between gap-4 border-b border-line pb-6">
        <h1 className="font-display text-2xl font-semibold">Admin</h1>
        <button
          type="button"
          onClick={onSignOut}
          className="cursor-pointer rounded-lg border border-line px-3 py-2 text-sm transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Sign out
        </button>
      </header>
      <main className="py-10 text-muted">
        <p>Signed in. Messages, projects and experiences come next.</p>
      </main>
    </div>
  );
}
