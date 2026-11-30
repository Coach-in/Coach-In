// A template re-mounts on every navigation, so each page fades in
export default function Template({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className="animate-fade-in">{children}</div>;
}
