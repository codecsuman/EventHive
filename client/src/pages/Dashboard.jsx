import Navbar from '../components/Navbar.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export default function Dashboard() {
  const { org } = useAuth()

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-sm font-medium uppercase tracking-wide text-amber-700">Organization dashboard</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Welcome, {org.name}</h1>
          <p className="mt-3 max-w-2xl text-stone-600">
            {org.description || 'Your organization account is ready. Event management tools will appear here in the next phase.'}
          </p>

          <dl className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-stone-50 p-4">
              <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Email</dt>
              <dd className="mt-1 break-words text-sm font-medium text-stone-800">{org.email}</dd>
            </div>
            <div className="rounded-xl bg-stone-50 p-4">
              <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Phone</dt>
              <dd className="mt-1 text-sm font-medium text-stone-800">{org.phone}</dd>
            </div>
            <div className="rounded-xl bg-stone-50 p-4">
              <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Role</dt>
              <dd className="mt-1 text-sm font-medium capitalize text-stone-800">{org.role}</dd>
            </div>
          </dl>
        </section>
      </main>
    </div>
  )
}
