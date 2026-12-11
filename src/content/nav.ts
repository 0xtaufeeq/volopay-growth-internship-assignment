// Every page of the app. The header and the link check both read this list,
// so a page added here is linked from the homepage and checked for dead links.
// `short` is the header label. `team` marks pages written for the growth team, not for a prospect.
export const PAGES = [
  { href: "/", label: "Readiness check", short: "Check", team: false },
  { href: "/research", label: "Prospect research", short: "Research", team: true },
  { href: "/how-it-was-built", label: "Build notes", short: "Build notes", team: true },
] as const;
