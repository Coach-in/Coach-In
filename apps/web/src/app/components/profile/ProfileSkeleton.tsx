// Placeholder shaped like the profile pages, shown while the profile loads
export default function ProfileSkeleton() {
  return (
    <div
      role="status"
      className="min-h-screen bg-gradient-to-br from-navy-950 via-navy-600 to-navy-500 px-[5vw] py-25"
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-6 animate-fade-in">
        <div className="overflow-hidden rounded-2xl border border-gold-heavy bg-navy-900">
          <div className="skeleton h-28 w-full" />
          <div className="flex flex-col gap-3 px-6 pb-6">
            <div className="skeleton -mt-8 h-16 w-16 rounded-full border-4 border-navy-900" />
            <div className="skeleton h-5 w-40 rounded-md" />
            <div className="skeleton h-4 w-56 rounded-md" />
          </div>
        </div>
        <div className="skeleton h-11 w-full rounded-xl" />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="skeleton h-40 rounded-2xl" />
          <div className="skeleton h-40 rounded-2xl" />
        </div>
        <p className="text-center text-sm text-ink-muted">Chargement du profil...</p>
      </div>
    </div>
  );
}
