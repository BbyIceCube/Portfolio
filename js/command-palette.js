/**
 * command-palette.js — Native <dialog> Spotlight quick-jump & action menu (Cmd/Ctrl+K).
 *
 * Uses `dialog.showModal()` + `closedby="any"` for native top-layer focus trapping
 * and Escape / backdrop dismissal, with a bounding-box backdrop click fallback
 * for browsers that do not yet implement `closedby`.
 */

export function initCommandPalette({ onCopyEmail, onToggleTheme }) {
  const dialog = document.getElementById("command-palette");
  const input = document.getElementById("cmd-input");
  const resultsEl = document.getElementById("cmd-results");
  const closeBtn = document.getElementById("cmd-close");
  if (!dialog || !input || !resultsEl || !closeBtn) return;

  const commands = [
    { label: "About — Background & bio", tag: "01", run: () => navigateTo("#about") },
    { label: "Selected Work — Shop Mate app", tag: "02", run: () => navigateTo("#projects") },
    { label: "Stack & Tools — Languages, Flutter & AI", tag: "03", run: () => navigateTo("#skills") },
    { label: "Content — YouTube & TikTok", tag: "04", run: () => navigateTo("#content") },
    { label: "Résumé — PDF overview", tag: "05", run: () => navigateTo("#resume") },
    { label: "Contact — Send a message", tag: "06", run: () => navigateTo("#contact") },
    { label: "Toggle Dark / Light Theme", tag: "Action", run: () => onToggleTheme?.() },
    { label: "Copy Email (waiyanhein8140@gmail.com)", tag: "Action", run: () => onCopyEmail?.() },
    { label: "Open GitHub (@BbyIceCube)", tag: "External", run: () => openExternal("https://github.com/BbyIceCube") },
    { label: "Open Telegram (@bbyicecube)", tag: "External", run: () => openExternal("https://t.me/bbyicecube") },
    { label: "Open TikTok (@bbyice_cube)", tag: "External", run: () => openExternal("https://www.tiktok.com/@bbyice_cube") }
  ];

  let filtered = [...commands];
  let selectedIndex = 0;

  function navigateTo(hash) {
    const target = document.querySelector(hash);
    if (!target) return;
    target.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth"
    });
    window.history.replaceState(null, "", hash);
  }

  function openExternal(url) {
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function runCommand(cmd) {
    dialog.close();
    cmd.run();
  }

  function renderList() {
    resultsEl.replaceChildren();

    if (filtered.length === 0) {
      const empty = document.createElement("p");
      empty.className = "cmd-empty";
      empty.textContent = "No matching sections or actions.";
      resultsEl.appendChild(empty);
      return;
    }

    filtered.forEach((cmd, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = index === selectedIndex ? "cmd-item is-selected" : "cmd-item";
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", String(index === selectedIndex));

      const labelSpan = document.createElement("span");
      labelSpan.textContent = cmd.label;

      const tagSpan = document.createElement("span");
      tagSpan.className = "cmd-item-tag";
      tagSpan.textContent = cmd.tag;

      btn.append(labelSpan, tagSpan);
      btn.addEventListener("mouseenter", () => {
        selectedIndex = index;
        syncSelection();
      });
      btn.addEventListener("click", () => runCommand(cmd));
      resultsEl.appendChild(btn);
    });
  }

  function syncSelection() {
    const items = resultsEl.querySelectorAll(".cmd-item");
    items.forEach((item, index) => {
      const isSelected = index === selectedIndex;
      item.classList.toggle("is-selected", isSelected);
      item.setAttribute("aria-selected", String(isSelected));
      if (isSelected) {
        item.scrollIntoView({ block: "nearest" });
      }
    });
  }

  function openPalette() {
    if (dialog.open) return;
    input.value = "";
    filtered = [...commands];
    selectedIndex = 0;
    renderList();
    dialog.showModal();
    input.focus();
  }

  // Wire all trigger buttons (header button + hero shortcut hint)
  document.querySelectorAll("[data-open-command]").forEach((btn) => {
    btn.addEventListener("click", openPalette);
  });

  closeBtn.addEventListener("click", () => dialog.close());

  // Global Cmd+K / Ctrl+K shortcut
  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (dialog.open) {
        dialog.close();
      } else {
        openPalette();
      }
    }
  });

  input.addEventListener("input", () => {
    const query = input.value.trim().toLowerCase();
    filtered = commands.filter(
      (cmd) =>
        cmd.label.toLowerCase().includes(query) || cmd.tag.toLowerCase().includes(query)
    );
    selectedIndex = 0;
    renderList();
  });

  input.addEventListener("keydown", (event) => {
    if (filtered.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      selectedIndex = (selectedIndex + 1) % filtered.length;
      syncSelection();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      selectedIndex = (selectedIndex - 1 + filtered.length) % filtered.length;
      syncSelection();
    } else if (event.key === "Enter") {
      event.preventDefault();
      runCommand(filtered[selectedIndex]);
    }
  });

  // Light-dismiss backdrop click fallback for browsers without native `closedby` (e.g. Safari)
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const clickedInside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!clickedInside) {
        dialog.close();
      }
    });
  }
}
