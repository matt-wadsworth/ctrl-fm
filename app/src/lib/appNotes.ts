// The GitHub release workflow appends a manual installer guide after the changelog.
export function appNotes(body: string | null) {
  const changelog = (body ?? "").split(/^\*\*Windows:\*\* download the /m, 1)[0];
  return changelog.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const heading = /^#{1,6}\s+/.test(line);
    const bullet = /^[-*]\s+/.test(line);
    const text = line.replace(/^(?:#{1,6}|[-*])\s+/, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/\*\*([^*]+)\*\*|`([^`]+)`/g, "$1$2");
    return { heading, bullet, text };
  });
}
