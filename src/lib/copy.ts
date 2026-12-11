// Copies text to the clipboard. Falls back to the older select-and-copy method
// when the clipboard API is unavailable. Nothing leaves the device.
export async function copyText(text: string, source?: HTMLTextAreaElement | null): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the fallback
  }
  const area = source ?? document.createElement("textarea");
  const temporary = !source;
  if (temporary) {
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
  }
  area.focus();
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  if (temporary) area.remove();
  return ok;
}
