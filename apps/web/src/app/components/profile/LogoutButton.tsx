"use client";

import { useRouter } from "next/navigation";
import { ghostBtn } from "./ui";

// Clears the session cookie then goes back to the login page
export default function LogoutButton() {
  const router = useRouter();

  const logout = async () => {
    try {
      await fetch("/api/auth/set-token", { method: "DELETE" });
    } catch {}
    router.push("/login");
    router.refresh();
  };

  return (
    <button type="button" onClick={logout} className={`${ghostBtn} group inline-flex items-center gap-2`}>
      <svg className="transition-transform duration-200 group-hover:translate-x-0.5" width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75"
        />
      </svg>
      Se déconnecter
    </button>
  );
}
