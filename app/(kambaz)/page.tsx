import Link from "next/link";

export default function Kambaz() {
  return (
    <main className="min-h-screen bg-neutral-50 px-6 py-16">
      <div className="mx-auto max-w-4xl">
        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-red-700">CS5610 · Kambaz</p>
        <h1 className="mb-4 text-4xl font-bold">Kambaz Quizzes</h1>
        <p className="mb-8 max-w-2xl text-lg text-neutral-600">
          Create quizzes, assess learning, and review student results in one place.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/account/signin" className="rounded bg-red-600 px-5 py-3 font-medium text-white">Open Kambaz</Link>
          <Link href="/project" className="rounded border border-neutral-300 bg-white px-5 py-3 font-medium">Project Information</Link>
        </div>
      </div>
    </main>
  );
}
