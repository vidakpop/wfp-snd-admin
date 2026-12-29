/**
 * Client-side file download for CSV artifacts (template, corrections,
 * de-identified exports). Import only from client components.
 */
export function downloadText(
  fileName: string,
  text: string,
  mime = "text/csv",
): void {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
