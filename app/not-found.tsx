import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col justify-center items-center px-4 py-16 text-center bg-brand-alabaster text-brand-charcoal">
      <div className="max-w-md w-full mx-auto p-8 bg-white/60 border border-brand-border rounded-xl shadow-luxury-subtle">
        <span className="text-xs uppercase tracking-widest-luxury text-brand-gold font-sans font-semibold mb-2 block">
          Error 404
        </span>
        <h1 className="text-3xl md:text-4xl font-serif text-brand-onyx mb-4 tracking-tight-luxury">
          Page Not Found
        </h1>
        <p className="text-sm font-sans text-brand-muted mb-8 leading-relaxed">
          The requested page or collection piece is unavailable or has moved to an archived season.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center px-6 py-3 bg-brand-onyx text-white text-xs uppercase tracking-widest-luxury hover:bg-brand-charcoal transition-colors rounded"
        >
          Return to Foundation
        </Link>
      </div>
    </main>
  );
}
