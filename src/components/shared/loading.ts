// The parent live region announces the action. Replacing its text clears the dots.
export function showLoading(status: HTMLElement, label: string) {
  const dots = document.createElement("span");
  dots.className = "wait-dots";
  dots.setAttribute("role", "img");
  dots.setAttribute("aria-label", label);
  for (let i = 0; i < 3; i++) dots.append(document.createElement("span"));
  status.replaceChildren(dots);
}
