import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <section className="py-24">
      <p className="font-mono text-sm text-accent">404</p>
      <h1 className="mt-4 font-display text-4xl font-bold">Page not found</h1>
      <Link to="/" className="mt-6 inline-block text-muted underline underline-offset-4 hover:text-fg">
        Back home
      </Link>
    </section>
  );
}
