const AUTHOR_COLORS: Record<string, string> = {
  editor: "bg-blue-100 text-blue-800 border-blue-300",
  "reviewer-a": "bg-teal-100 text-teal-800 border-teal-300",
  "reviewer-b": "bg-purple-100 text-purple-800 border-purple-300",
  "reviewer-c": "bg-emerald-100 text-emerald-800 border-emerald-300",
  "reviewer-d": "bg-cyan-100 text-cyan-800 border-cyan-300",
  "stakeholder-a": "bg-orange-100 text-orange-800 border-orange-300",
  "stakeholder-b": "bg-amber-100 text-amber-800 border-amber-300",
  "stakeholder-c": "bg-rose-100 text-rose-800 border-rose-300",
  "stakeholder-d": "bg-lime-100 text-lime-800 border-lime-300",
};

const AUTHOR_DOT_COLORS: Record<string, string> = {
  editor: "bg-blue-500",
  "reviewer-a": "bg-teal-500",
  "reviewer-b": "bg-purple-500",
  "reviewer-c": "bg-emerald-500",
  "reviewer-d": "bg-cyan-500",
  "stakeholder-a": "bg-orange-500",
  "stakeholder-b": "bg-amber-500",
  "stakeholder-c": "bg-rose-500",
  "stakeholder-d": "bg-lime-500",
};

const AUTHOR_AVATAR_COLORS: Record<string, string> = {
  editor: "bg-blue-200 text-blue-900",
  "reviewer-a": "bg-teal-200 text-teal-900",
  "reviewer-b": "bg-purple-200 text-purple-900",
  "reviewer-c": "bg-emerald-200 text-emerald-900",
  "reviewer-d": "bg-cyan-200 text-cyan-900",
  "stakeholder-a": "bg-orange-200 text-orange-900",
  "stakeholder-b": "bg-amber-200 text-amber-900",
  "stakeholder-c": "bg-rose-200 text-rose-900",
  "stakeholder-d": "bg-lime-200 text-lime-900",
};

export function getAuthorBadgeClass(author: string): string {
  return AUTHOR_COLORS[author] ?? "bg-gray-100 text-gray-800 border-gray-300";
}

export function getAuthorDotClass(author: string): string {
  return AUTHOR_DOT_COLORS[author] ?? "bg-gray-500";
}

export function getAuthorAvatarClass(author: string): string {
  return AUTHOR_AVATAR_COLORS[author] ?? "bg-gray-200 text-gray-900";
}

export function getAuthorInitials(author: string): string {
  if (author === "editor") return "Ed";
  const parts = author.split("-");
  if (parts.length === 2) {
    return parts[0][0].toUpperCase() + parts[1][0].toUpperCase();
  }
  return author[0].toUpperCase();
}

export function getAuthorLabel(author: string): string {
  if (author === "editor") return "Editor";
  return author
    .split("-")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}
