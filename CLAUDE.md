# AdForge Atomic Standard Protocol

- 250-line hard cap on ALL files — frontend, functions, root files, no exceptions. Flag before executing if a file will exceed this.
- No responsive breakpoints anywhere. `sm:` `md:` `lg:` `xl:` `2xl:` banned.
- Inline comments mandatory on all non-obvious logic.
- One component per file. One function per file.
- No JSDoc on every function — non-obvious logic only.
- Mobile-only at 375px. Zero layout assumptions beyond this.
- All Firestore onSnapshot calls MUST store the unsubscribe function and return it from useEffect cleanup. Fire-and-forget onSnapshot is forbidden — it causes memory leaks and orphaned stream warnings. Pattern:
  const unsub = onSnapshot(ref, handler);
  return () => unsub();
