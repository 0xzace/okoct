export function renderEvidenceReport(title, sections) {
  const lines = [`# ${title}`, ""];
  for (const section of sections) {
    lines.push(`## ${section.title}`, "", section.body, "");
  }
  return lines.join("\n");
}
