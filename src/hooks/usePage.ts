import { useEffect, useState } from "react";

// The page is the part of the address after "#": #inventory, #admin, or #checkout/caliper to
// open the check out page with the caliper already picked.
function readPage() {
  const [page, itemId = ""] = location.hash.slice(1).split("/");
  const isPhone = window.matchMedia("(max-width: 640px)").matches;
  return { page: page || (isPhone ? "checkout" : "inventory"), itemId };
}

export function usePage() {
  const [current, setCurrent] = useState(readPage);
  useEffect(() => {
    const update = () => {
      setCurrent(readPage());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  return current;
}
