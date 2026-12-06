import Link from "next/link";

export default function ProjectInformation() {
  return (
    <main className="min-h-screen bg-neutral-50 px-6 py-12">
      <div className="mx-auto max-w-3xl rounded-lg border bg-white p-8">
        <h1 className="mb-2 text-3xl font-bold">Project Information</h1>
        <p className="mb-8 text-neutral-600">Kambaz Quizzes · CS5610</p>
        <h2 className="mb-3 text-xl font-semibold">Team Members and Sections</h2>
        <ul className="mb-8 list-disc pl-6">
          <li>Kole Agava — CS5610-09</li>
        </ul>
        <h2 className="mb-3 text-xl font-semibold">Project Repositories</h2>
        <ul className="list-disc space-y-2 pl-6">
          <li><a className="text-blue-700 underline" href="https://github.com/agavakole/webdev-client/tree/final-project" target="_blank" rel="noreferrer">Front-end GitHub repository</a></li>
          <li><a className="text-blue-700 underline" href="https://github.com/agavakole/webdev-server/tree/final-project-mongo" target="_blank" rel="noreferrer">Server GitHub repository</a></li>
        </ul>
        <Link href="/" className="mt-8 inline-block text-blue-700 underline">Back to landing page</Link>
      </div>
    </main>
  );
}
