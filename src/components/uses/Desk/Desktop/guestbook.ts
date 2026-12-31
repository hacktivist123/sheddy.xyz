import { showLoading } from "@/components/shared/loading";
type Message = { id: number; name: string; message: string; created: number };

export function guestbook(sheet: HTMLElement, preview: (text: string) => void) {
  sheet.innerHTML = `
    <div class="guestbook">
      <div class="guest-row"><span>Shared note</span><button class="write" disabled>Leave a note</button></div>
      <h2>For the next person</h2>
      <p>You found my Notes app. Leave a few words for whoever opens it next.</p>
      <form hidden>
        <textarea maxlength="180" required aria-label="Your message" placeholder="To whoever finds this next…"></textarea>
        <div class="guest-row">
          <input maxlength="28" aria-label="Name (optional)" placeholder="Your name (optional)" autocomplete="off" />
          <span class="counter">0 / 180</span>
        </div>
        <input name="website" hidden tabindex="-1" autocomplete="off" />
        <p>Anyone can read this. Leave your name blank to stay anonymous.</p>
        <div class="guest-row"><button type="button">Cancel</button><button type="submit" disabled>Leave note</button></div>
      </form>
      <p role="status"></p>
      <div class="messages"></div>
      <button class="older" hidden>Earlier notes</button>
    </div>`;
  const root = sheet.querySelector<HTMLElement>(".guestbook")!;
  const form = root.querySelector("form")!;
  const message = form.querySelector("textarea")!;
  const name = form.querySelector("input")!;
  const send = form.querySelector<HTMLButtonElement>('[type="submit"]')!;
  const cancel = form.querySelector<HTMLButtonElement>('[type="button"]')!;
  const write = root.querySelector<HTMLButtonElement>(".write")!;
  const older = root.querySelector<HTMLButtonElement>(".older")!;
  const status = root.querySelector<HTMLElement>('[role="status"]')!;
  const messages = root.querySelector(".messages")!;
  let before = 0;

  function row(note: Message) {
    const item = document.createElement("div");
    item.className = "guest-message";
    const text = document.createElement("p");
    text.textContent = note.message;
    const by = document.createElement("div");
    const author = document.createElement("bdi");
    author.textContent = note.name || "Anonymous";
    const date = new Date(note.created);
    const time = document.createElement("time");
    time.dateTime = date.toISOString();
    time.textContent = date.toLocaleString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
    by.append("— ", author, " · ", time);
    item.append(text, by);
    return item;
  }

  async function load() {
    older.disabled = true;
    showLoading(status, "Loading notes");
    try {
      const result = await fetch(
        "/api/notes" + (before ? "?before=" + before : ""),
        { signal: AbortSignal.timeout(10000) },
      );
      if (!result.ok) throw new Error();
      const data: { notes: Message[]; more: boolean } = await result.json();
      if (!root.isConnected) return;
      if (!before && data.notes.length) preview(data.notes[0].message);
      messages.append(...data.notes.map(row));
      before = data.notes.at(-1)?.id ?? before;
      older.hidden = !data.more;
      older.textContent = "Earlier notes";
      status.textContent = messages.childElementCount
        ? ""
        : "Be the first to leave a note.";
      write.disabled = false;
    } catch {
      status.textContent = "Couldn’t load the notes.";
      older.hidden = false;
      older.textContent = "Try again";
    } finally {
      older.disabled = false;
    }
  }
  older.onclick = load;
  write.onclick = () => {
    form.hidden = false;
    write.hidden = true;
    status.textContent = "";
    message.focus();
    sheet.scrollTop = 0;
  };
  function close() {
    form.hidden = true;
    write.hidden = false;
    write.focus({ preventScroll: true });
    sheet.scrollTop = 0;
  }
  cancel.onclick = () => {
    close();
    status.textContent = "";
  };
  function count() {
    form.querySelector(".counter")!.textContent =
      message.value.length + " / 180";
    send.disabled = !message.value.trim();
  }
  message.oninput = count;
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (send.disabled) return;
    cancel.disabled = send.disabled = message.readOnly = name.readOnly = true;
    showLoading(status, "Leaving your note");
    try {
      const result = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.value,
          message: message.value,
          website: new FormData(form).get("website"),
        }),
        signal: AbortSignal.timeout(12000),
      });
      const data = await result.json();
      if (!result.ok) {
        status.textContent =
          data.error || "Couldn’t save this note. Please try again.";
        return;
      }
      if (!root.isConnected) return;
      messages.prepend(row(data.note));
      preview(data.note.message);
      form.reset();
      close();
      status.textContent = "Your note is here for the next person.";
    } catch {
      status.textContent =
        "Couldn’t confirm your note. Check the list before retrying.";
    } finally {
      cancel.disabled = message.readOnly = name.readOnly = false;
      count();
      if (!form.hidden && root.isConnected)
        status.scrollIntoView({ block: "nearest" });
    }
  };
  void load();
}
