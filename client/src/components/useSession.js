import { useEffect, useState } from "react";

/**
 * Checks a panel session once on mount, then watches for 401 responses under
 * `apiPrefix` so an expired session goes back to login.
 */
export default function useSession(verify, apiPrefix) {
  const [session, setSession] = useState({ status: "checking", user: null });

  useEffect(() => {
    let mounted = true;

    verify()
      .then((user) => mounted && setSession({ status: user ? "ok" : "denied", user }))
      .catch(() => mounted && setSession({ status: "denied", user: null }));

    function onUnauthorized(event) {
      if (String(event.detail).startsWith(apiPrefix)) setSession({ status: "denied", user: null });
    }
    window.addEventListener("dm:unauthorized", onUnauthorized);

    return () => {
      mounted = false;
      window.removeEventListener("dm:unauthorized", onUnauthorized);
    };
  }, [verify, apiPrefix]);

  return session;
}
