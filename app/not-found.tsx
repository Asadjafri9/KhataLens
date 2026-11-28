import Link from "next/link";

export default function NotFound() {
  return <main className="flex min-h-screen items-center justify-center bg-background text-center text-ink">
    <div><h1 className="font-display text-5xl">Page not found</h1><p className="mt-3 text-ink-soft">That KhataLens page does not exist.</p>
      <Link href="/" className="mt-6 inline-flex rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white">Return home</Link>
    </div>
  </main>;
}
