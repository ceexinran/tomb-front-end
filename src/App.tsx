import { useEffect, useRef, useState } from "react";
import "./App.css";

type Author = { id: string; name: string; avatar: AvatarKind; image: string };
type Note = { id: number; text: string; anonymous: boolean; mine: boolean; author?: Author };
type Tomb = {
  id: number;
  garden: number;
  slot: number;
  name: string;
  epitaph: string;
  description: string;
  anonymous: boolean;
  mine: boolean;
  flowers: number;
  flowerDay: string;
  cleanedAt: number;
  notes: Note[];
  image?: string;
  author?: Author;
};
type AvatarKind = "fish" | "cat" | "flower" | "leaf" | "cloud" | "star";
type PreviewProfile = { id?: string; name: string; avatar: AvatarKind; image: string };
const avatarOptions: { id: AvatarKind; label: string }[] = [
  { id: "fish", label: "Fish" }, { id: "cat", label: "Cat" },
  { id: "flower", label: "Flower" }, { id: "leaf", label: "Leaf" },
  { id: "cloud", label: "Cloud" }, { id: "star", label: "Star" },
];
function PastelAvatar({ kind, image }: { kind: AvatarKind; image?: string }) {
  if (image) return <img className="avatar-photo" src={image} alt="" />;
  return <svg className="pastel-avatar-art" viewBox="0 0 64 64" aria-hidden="true">
    {kind === "fish" && <><path fill="#eea388" d="M15 31C19 20 39 19 46 30L55 23L53 39L46 34C38 44 20 43 15 31Z"/><circle cx="38" cy="29" r="1.7" fill="#5b7061"/><path d="M28 22Q33 16 35 22" fill="#f3bea4"/></>}
    {kind === "cat" && <><path fill="#d9bca1" d="M14 31L16 15L26 22Q32 20 38 22L48 15L50 31Q50 46 32 47Q14 46 14 31Z"/><circle cx="25" cy="32" r="2" fill="#66796a"/><circle cx="39" cy="32" r="2" fill="#66796a"/><path d="M30 37Q32 40 34 37" stroke="#a47d72" fill="none" strokeWidth="2"/></>}
    {kind === "flower" && <><path d="M32 33V52M32 44Q25 36 21 40" stroke="#8aa77e" strokeWidth="3" fill="none" strokeLinecap="round"/><g fill="#e9a5ad"><ellipse cx="32" cy="20" rx="6" ry="10"/><ellipse cx="32" cy="20" rx="6" ry="10" transform="rotate(72 32 27)"/><ellipse cx="32" cy="20" rx="6" ry="10" transform="rotate(144 32 27)"/><ellipse cx="32" cy="20" rx="6" ry="10" transform="rotate(216 32 27)"/><ellipse cx="32" cy="20" rx="6" ry="10" transform="rotate(288 32 27)"/></g><circle cx="32" cy="27" r="5" fill="#f3d682"/></>}
    {kind === "leaf" && <><path d="M15 44Q14 18 48 16Q49 43 15 44Z" fill="#9eb98c"/><path d="M18 45Q30 31 44 23M28 34L27 26M34 29L42 29" stroke="#e9eed9" strokeWidth="2" fill="none" strokeLinecap="round"/></>}
    {kind === "cloud" && <><path d="M15 39Q10 31 18 26Q21 24 24 25Q26 16 34 17Q43 17 44 26Q53 25 52 34Q51 41 44 41H23Q18 41 15 39Z" fill="#f5f1da"/><path d="M21 36Q32 39 43 36" stroke="#c3d5ca" strokeWidth="2" fill="none"/></>}
    {kind === "star" && <path d="M32 12L37 24L50 24L40 33L44 47L32 39L20 47L24 33L14 24L27 24Z" fill="#e8cb79"/>}
  </svg>;
}
const gardens = [
  { name: "By the Sea", sub: "A quiet place by the water", headingSub: "Let the waves hold what’s on your heart.", class: "sea" },
  {
    name: "Among the Hills",
    sub: "A little closer to the sky",
    headingSub: "Take a breath. The hills are here with you.",
    class: "hills",
  },
  {
    name: "The Garden",
    sub: "Where things find room to grow",
    headingSub: "Here, every memory has room to bloom.",
    class: "garden",
  },
];
const initial: Tomb[] = [
  {
    id: 1,
    garden: 0,
    slot: 1,
    name: "A chapter that ended",
    epitaph: "Thank you for everything you taught me.",
    description: "Some things can be cherished and released at the same time.",
    anonymous: false,
    mine: false,
    flowers: 12,
    flowerDay: "",
    cleanedAt: Date.now() - 90000000,
    notes: [
      {
        id: 1,
        text: "May you find peace in what comes next.",
        anonymous: true,
        mine: false,
      },
      {
        id: 2,
        text: "May the days ahead be gentle with you.",
        anonymous: false,
        mine: false,
      },
      {
        id: 3,
        text: "Some things stay with us in the quietest ways.",
        anonymous: true,
        mine: false,
      },
    ],
  },
  {
    id: 2,
    garden: 0,
    slot: 4,
    name: "Old expectations",
    epitaph: "I am allowed to begin again.",
    description: "",
    anonymous: true,
    mine: false,
    flowers: 4,
    flowerDay: "",
    cleanedAt: Date.now(),
    notes: [],
  },
  {
    id: 3,
    garden: 2,
    slot: 2,
    name: "A summer goodbye",
    epitaph: "Held close, then gently let go.",
    description: "",
    anonymous: false,
    mine: false,
    flowers: 8,
    flowerDay: "",
    cleanedAt: Date.now() - 90000000,
    notes: [],
  },
];
const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
function App() {
  useEffect(() => {
    const pointer = () => { document.documentElement.dataset.inputMethod = "pointer"; };
    const keyboard = (event: KeyboardEvent) => { if (event.key === "Tab") document.documentElement.dataset.inputMethod = "keyboard"; };
    window.addEventListener("pointerdown", pointer, true);
    window.addEventListener("keydown", keyboard, true);
    return () => { window.removeEventListener("pointerdown", pointer, true); window.removeEventListener("keydown", keyboard, true); delete document.documentElement.dataset.inputMethod; };
  }, []);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  const [tombs, setTombs] = useState<Tomb[]>(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("let-it-rest-demo") || "",
      ) as Tomb[];
      return saved.map((t) =>
        t.id === 1 && t.notes.length < 2
          ? {
              ...t,
              notes: [
                ...t.notes,
                ...initial[0].notes.filter(
                  (n) => !t.notes.some((existing) => existing.id === n.id),
                ),
              ],
            }
          : t,
      );
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== "let-it-rest-demo" || event.newValue === null) return;
      try { const next = JSON.parse(event.newValue); if (Array.isArray(next)) setTombs(next); } catch { /* Keep the current view if data cannot be read. */ }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem("let-it-rest-demo");
        const current: Tomb[] = saved ? JSON.parse(saved) : initial;
        if (!Array.isArray(current) || current.some(t => t.id === 88990001)) return;
        const slot = [0, 1, 2, 3, 4, 5].find(n => !current.some(t => t.garden === 1 && t.slot === n));
        if (slot === undefined) return;
        const next: Tomb[] = [...current, { id: 88990001, garden: 1, slot, name: 'A little summer', epitaph: 'Some memories bloom quietly.', description: 'I remember the afternoon light, the green hills, and the quiet joy of being there. Some moments stay with us like flowers pressed between pages.', anonymous: true, mine: false, flowers: 3, flowerDay: '', cleanedAt: Date.now(), notes: [], image: '/hills-pastel.png' }];
        localStorage.setItem("let-it-rest-demo", JSON.stringify(next));
        setTombs(next);
      } catch { /* Keep the existing memories if storage is unavailable. */ }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  const [controlsTop, setControlsTop] = useState(0);
  const [controlsX, setControlsX] = useState(0);
  const [focused, setFocused] = useState<number | null>(null);
  const [flying, setFlying] = useState<"flower" | "letter" | "clean" | null>(
    null,
  );
  const sendAnimation = (kind: "flower" | "letter" | "clean") => {
    setFlying(kind);
    window.setTimeout(() => setFlying(null), 1100);
  };
  const [offeringFlight, setOfferingFlight] = useState<{ kind: "flower" | "letter"; x: number; y: number; dx: number; dy: number } | null>(null);
  const [offeringArrival, setOfferingArrival] = useState<"flower" | "letter" | null>(null);
  const offeringTimer = useRef<number | null>(null);
  const arrivalTimer = useRef<number | null>(null);
  useEffect(() => () => { if (offeringTimer.current !== null) window.clearTimeout(offeringTimer.current); if (arrivalTimer.current !== null) window.clearTimeout(arrivalTimer.current); }, []);
  const [cleanBubble, setCleanBubble] = useState(false);
  const [bubblePosition, setBubblePosition] = useState({ left: 0, top: 0 });
  useEffect(() => {
    if (!cleanBubble) return;
    const timer = window.setTimeout(() => setCleanBubble(false), 3000);
    return () => window.clearTimeout(timer);
  }, [cleanBubble]);
  const [reading, setReading] = useState<Note | null>(null);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [inscriptionOpen, setInscriptionOpen] = useState(false);
  useEffect(() => {
    if (focused === null) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [focused]);
  const [view, setView] = useState<
    "home" | "garden" | "tomb" | "create" | "profile" | "auth"
  >("home");
  const [garden, setGarden] = useState(0);
  const [archiveGarden, setArchiveGarden] = useState(0);
  const [profile, setProfile] = useState<PreviewProfile | null>(() => {
    try { return JSON.parse(sessionStorage.getItem("tomb-profile-preview") || "null") as PreviewProfile | null; } catch { return null; }
  });
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [ticketTearing, setTicketTearing] = useState(false);
  const ticketTimer = useRef<number | null>(null);
  useEffect(() => () => { if (ticketTimer.current !== null) window.clearTimeout(ticketTimer.current); }, []);
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [avatarChoice, setAvatarChoice] = useState<AvatarKind>("flower");
  const [avatarImage, setAvatarImage] = useState("");
  const [editingProfile, setEditingProfile] = useState(false);
  const [publicAuthor, setPublicAuthor] = useState<Author | null>(null);
  const [removeNoteId, setRemoveNoteId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [gardenDeleteId, setGardenDeleteId] = useState<number | null>(null);
  const [authError, setAuthError] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [avatarError, setAvatarError] = useState("");
  const storeProfile = (next: PreviewProfile | null) => {
    setProfile(next);
    try { if (next) sessionStorage.setItem("tomb-profile-preview", JSON.stringify(next)); else sessionStorage.removeItem("tomb-profile-preview"); } catch { /* Preview remains available until refresh. */ }
  };
  const chooseAvatarPhoto = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setAvatarError("Please choose an image."); return; }
    if (file.size > 3 * 1024 * 1024) { setAvatarError("Please choose an image smaller than 3 MB for this preview."); return; }
    setAvatarError("");
    const reader = new FileReader();
    reader.onload = () => setAvatarImage(String(reader.result));
    reader.onerror = () => setAvatarError("Could not open this image. Please try another.");
    reader.readAsDataURL(file);
  };
  const [selected, setSelected] = useState<number | null>(null);
  const [slot, setSlot] = useState(0);
  const [noteOpen, setNoteOpen] = useState(false);
  const [descriptionOpen, setDescriptionOpen] = useState(false);
  const [note, setNote] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [notice, setNotice] = useState("");
  const noteDrafts = useRef<Record<number, { text: string; anonymous: boolean }>>({});
  const createDrafts = useRef<Record<string, { name: string; epitaph: string; description: string; anonymous: boolean; image: string }>>({});
  const emptyForm = { name: "", epitaph: "", description: "", anonymous: false, image: "" };
  const [form, setForm] = useState({
    name: "",
    epitaph: "",
    description: "",
    anonymous: false,
    image: "",
  });
  const commit = (change: (items: Tomb[]) => Tomb[] | null) => {
    try {
      const saved = localStorage.getItem("let-it-rest-demo");
      const current: Tomb[] = saved ? JSON.parse(saved) : tombs;
      if (!Array.isArray(current)) throw new Error("Invalid saved data");
      const next = change(current);
      if (!next) return false;
      localStorage.setItem("let-it-rest-demo", JSON.stringify(next));
      setTombs(next);
      return true;
    } catch { flash("Could not save on this device. Please check your storage and try again."); return false; }
  };
  const currentAuthor = (): Author | undefined => profile ? { id: profile.id || "preview-current", name: profile.name, avatar: profile.avatar, image: profile.image } : undefined;
  const openPublicAuthor = (author: Author) => { closeFocus(); setPublicAuthor(profile && author.id === (profile.id || "preview-current") ? null : author); setArchiveGarden(0); setView("profile"); };
  const closeCreate = () => { createDrafts.current[`${garden}:${slot}`] = form; setDescriptionOpen(false); setPhotoError(""); setView("garden"); };
  const openCreate = (i: number) => { setForm(createDrafts.current[`${garden}:${i}`] || { ...emptyForm }); setPhotoError(""); setSlot(i); setView("create"); };
  const openNote = () => { const draft = selected === null ? undefined : noteDrafts.current[selected]; setNote(draft?.text || ""); setAnonymous(draft?.anonymous || false); setNoteOpen(true); };
  const closeNote = () => { if (selected !== null) noteDrafts.current[selected] = { text: note, anonymous }; setNoteOpen(false); };
  const tomb = tombs.find((t) => t.id === selected);
  const flash = (s: string) => {
    setNotice(s);
    window.setTimeout(() => setNotice(""), 3000);
  };
  const update = (fn: (t: Tomb) => Tomb) => commit(current => {
    if (!current.some(t => t.id === selected)) { flash("This memorial is no longer available."); return null; }
    return current.map(t => t.id === selected ? fn(t) : t);
  });
  const closeReading = () => { setReading(null); setRemoveNoteId(null); };
  const sendOffering = (kind: "flower" | "letter", source: HTMLElement, onArrival: () => void) => {
    if (offeringTimer.current !== null) return;
    const from = source.getBoundingClientRect();
    const target = document.querySelector(kind === "flower" ? ".focused-place .map-flowers img" : ".focused-place .map-note img")?.getBoundingClientRect();
    const stone = document.querySelector(".focused-place .map-stone")?.getBoundingClientRect();
    const x = from.left + from.width / 2, y = from.top + from.height / 2;
    const targetX = target ? target.left + target.width / 2 : stone ? (kind === "flower" ? stone.right + stone.width * .08 : stone.left - stone.width * .08) : x;
    const targetY = target ? target.top + target.height / 2 : stone ? stone.bottom - stone.height * .12 : y;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) setOfferingFlight({ kind, x, y, dx: targetX - x, dy: targetY - y });
    offeringTimer.current = window.setTimeout(() => {
      onArrival(); setOfferingFlight(null); setOfferingArrival(kind); offeringTimer.current = null;
      if (arrivalTimer.current !== null) window.clearTimeout(arrivalTimer.current);
      arrivalTimer.current = window.setTimeout(() => setOfferingArrival(null), reduced ? 0 : 650);
    }, reduced ? 0 : 900);
  };
  const dirty = tomb ? now - tomb.cleanedAt >= 86400000 : false;
  const visitStone = (id: number, element: HTMLButtonElement) => {
    const place = element.closest<HTMLElement>(".map-place");
    if (!place) return;
    const rect = place.getBoundingClientRect();
    const scale = Math.min(
      1.8,
      (window.innerWidth * 0.68) / rect.width,
      (window.innerHeight * 0.37) / rect.height,
    );
    place.style.setProperty(
      "--move-x",
      `${window.innerWidth / 2 - (rect.left + rect.width / 2)}px`,
    );
    place.style.setProperty(
      "--move-y",
      `${window.innerHeight * 0.37 - (rect.top + rect.height / 2)}px`,
    );
    place.style.setProperty("--zoom-scale", String(scale));
    const stoneRect = element.getBoundingClientRect();
    const stoneCenterOffset = stoneRect.left + stoneRect.width / 2 - (rect.left + rect.width / 2);
    const controlsWidth = Math.min(400, window.innerWidth * .94);
    setControlsX(Math.max(controlsWidth / 2, Math.min(window.innerWidth - controlsWidth / 2, window.innerWidth / 2 + stoneCenterOffset * scale)));
    setControlsTop(
      Math.min(
        window.innerHeight - 150,
        window.innerHeight * 0.37 + (rect.height * scale) / 2 + 26,
      ),
    );
    setSelected(id);
    setFocused(id);
  };
  const closeFocus = () => { setMemoryOpen(false); setInscriptionOpen(false); setReading(null); setRemoveNoteId(null); setCleanBubble(false); setFocused(null); setSelected(null); };
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (gardenDeleteId !== null) setGardenDeleteId(null);
      else if (deleteId !== null) setDeleteId(null);
      else if (removeNoteId !== null) setRemoveNoteId(null);
      else if (descriptionOpen && view === "create") setDescriptionOpen(false);
      else if (editingProfile) setEditingProfile(false);
      else if (noteOpen) closeNote();
      else if (reading) closeReading();
      else if (memoryOpen) setMemoryOpen(false);
      else if (inscriptionOpen) setInscriptionOpen(false);
      else if (view === "create") closeCreate();
      else if (focused !== null) closeFocus();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  });
  const create = () => {
    if (!form.name.trim() || !form.epitaph.trim()) {
      flash("Please add a name and an epitaph.");
      return;
    }
    const t: Tomb = {
      id: Date.now(),
      garden,
      slot,
      name: form.name.trim(),
      epitaph: form.epitaph.trim(),
      description: form.description,
      anonymous: form.anonymous,
      author: form.anonymous ? undefined : currentAuthor(),
      image: form.image,
      mine: true,
      flowers: 0,
      flowerDay: "",
      cleanedAt: Date.now(),
      notes: [],
    };
    if (!commit(current => {
      if (current.some(item => item.garden === garden && item.slot === slot)) { flash("This place is no longer available. Please choose another."); return null; }
      return [...current, t];
    })) return;
    delete createDrafts.current[`${garden}:${slot}`];
    setForm({
      name: "",
      epitaph: "",
      description: "",
      anonymous: false,
      image: "",
    });
    setView("garden");
    flash("Your memorial has found its place.");
  };
  return (
    <div
      onClick={(e) => {
        if (
          focused !== null &&
          !noteOpen &&
          !reading &&
          view === "garden" &&
          !(e.target as HTMLElement).closest(
            ".focused-place, .focused-controls, .overlay, .stone-create-layer",
          )
        )
          closeFocus();
      }}
      className={
        "app " +
        (view === "home"
          ? "home-bg"
          : view === "garden" || view === "tomb" || view === "create"
            ? "scene " + gardens[garden].class
            : "paper-bg") +
        (focused !== null && view === "garden" ? " focus-mode" : "")
      }
    >
      <header>
        <span aria-hidden="true" />
        {profile ? (
          <button className="account-entry" onClick={() => { closeFocus(); setPublicAuthor(null); setView("profile"); }} aria-label="My memorials">
            <span className="account-avatar"><PastelAvatar kind={profile.avatar} image={profile.image} /></span><span className="account-name">{profile.name}</span>
          </button>
        ) : (
          <button className="cloud-entry" onClick={() => { closeFocus(); setAuthMode("signup"); setView("auth"); }} aria-label="Join or sign in">
            <img src="/pastel-invitation-envelope.png" alt="" /><span>you’re invited <small>come on in ↗</small></span>
          </button>
        )}
      </header>
      {view === "home" && (
        <main className="home">
          <div className="intro">
            <h1>
              A little space to <em>let go</em>
            </h1>
            <p>Some things deserve a gentle goodbye.</p>
          </div>
          <div className="portals">
            <svg
              className="map-route map-route-desktop"
              viewBox="0 0 1000 360"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M160 205 C 280 300, 330 35, 500 118 S 730 305, 850 168" />
            </svg>
            <svg
              className="map-route map-route-mobile"
              viewBox="0 0 380 680"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M125 125 C 300 130, 70 260, 250 326 S 100 480, 165 570" />
            </svg>
            {gardens.map((g, i) => (
              <button
                key={g.name}
                className={"portal " + g.class}
                onClick={() => {
                  setGarden(i);
                  setView("garden");
                }}
              >
                <img
                  className="place-sticker"
                  src={`/${g.class}-pastel.png`}
                  alt=""
                />
                <span className="portal-name">{g.name}</span>
                <small>{g.sub}</small>
                <span className="portal-enter">EXPLORE ↗</span>
              </button>
            ))}
          </div>
        </main>
      )}
      {(view === "garden" || view === "create") && (
        <main className="garden-page">
          <button
            className="back light"
            onClick={() => {
              closeFocus();
              setView("home");
            }}
          >
            ← <span>All places</span>
          </button>
          <div className="garden-heading">
            <h1>{gardens[garden].name}</h1>
            <p>{gardens[garden].headingSub}</p>
          </div>
          <div className={"plots " + (focused !== null ? "is-focused" : "")}>
            {Array.from({ length: 6 }, (_, i) => {
              const item = tombs.find(
                (t) => t.garden === garden && t.slot === i,
              );
              return (
                <div
                  key={i}
                  className={
                    "map-place p" +
                    i +
                    (focused === item?.id ? " focused-place" : "")
                  }
                >
                  {item ? (
                    <div className="map-place-group">
                      <button
                        className={
                          "map-stone " +
                          (item.image ? "has-photo " : "") +
                          (garden < 3 && item.description.trim()
                            ? "has-keepsake "
                            : "") +
                          (now - item.cleanedAt >= 86400000 ? "map-dusty" : "")
                        }
                        onClick={(e) => {
                          if (focused !== item.id)
                            visitStone(item.id, e.currentTarget);
                          else setInscriptionOpen(true);
                        }}
                        data-tomb-id={item.id}
                        aria-label={focused === item.id ? "Read full inscription for " + item.name : "Visit " + item.name}
                      >
                        {item.image && garden >= 3 && (
                          <img className="map-photo" src={item.image} alt="" />
                        )}
                        <span className="engraved-copy"><span className="engraved-name"><span>{item.name}</span></span><span className="engraved-epitaph"><span>{item.epitaph}</span></span></span>
                      </button>
                      {garden < 3 &&
                        (item.image || item.description.trim()) && (
                          <button
                            type="button"
                            className={
                              "memory-keepsake " +
                              (focused === item.id ? "is-openable" : "") +
                              (item.image && item.description.trim() ? " has-both" : "")
                            }
                            aria-label="Open memory"
                            tabIndex={focused === item.id ? 0 : -1}
                            onClick={() => setMemoryOpen(true)}
                          >
                            {item.description.trim() && (
                              <span
                                className="keepsake-paper"
                                aria-hidden="true"
                              >
                                <span>{item.description}</span>
                              </span>
                            )}
                            {item.image && (
                              <span className="keepsake-photo">
                                <img src={item.image} alt="" />
                              </span>
                            )}
                            <span
                              className="keepsake-clip"
                              aria-hidden="true"
                            />
                          </button>
                        )}
                      {!item.anonymous && item.author && <button className="memorial-author" type="button" onClick={() => openPublicAuthor(item.author!)} aria-label={`View ${item.author.name}’s memorials`}><span className="memorial-author-avatar"><PastelAvatar kind={item.author.avatar} image={item.author.image} /></span><span>{item.author.name}</span></button>}
                      {item.mine && <button type="button" className="garden-delete" aria-label={`Delete ${item.name}`} onClick={() => setGardenDeleteId(item.id)}>Delete</button>}
                      {item.flowers > 0 && (
                        <div className={"map-flowers " + (focused === item.id && offeringArrival === "flower" ? "offering-arrived" : "")}>
                          <img
                            src={
                              garden < 3
                                ? "/sea-pastel-flowers.png"
                                : "/flowers.png"
                            }
                            alt=""
                          />
                          <span>{item.flowers}</span>
                        </div>
                      )}
                      {item.notes.length > 0 && (
                        <button
                          className={"map-note " + (focused === item.id && offeringArrival === "letter" ? "offering-arrived" : "")}
                          aria-label={"Read note at " + item.name}
                          onClick={() => {
                            setSelected(item.id);
                            setReading(item.notes[0]);
                          }}
                        >
                          <img
                            src="/pastel-closed-invitation-envelope.png"
                            alt=""
                          />
                          <span>{item.notes.length}</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      className="map-empty"
                      onClick={() => {
                        openCreate(i);
                      }}
                      aria-label="Place a memorial here"
                    >
                      <span>＋</span>
                      <small>place a memory</small>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <p className="garden-guide">
            Touch a stone to visit, or choose an open place to leave something
            behind.
          </p>
        </main>
      )}
      {focused !== null && tomb && (view === "garden" || view === "create") && (
        <div
          className="focused-controls"
          style={
            { "--controls-top": `${controlsTop}px`, "--controls-x": `${controlsX}px` } as React.CSSProperties
          }
        >
          {cleanBubble && (
            <div
              className="clean-bubble"
              role="status"
              style={{
                left: bubblePosition.left,
                top: bubblePosition.top,
                right: "auto",
              }}
            >
              <span>
                I’m still feeling fresh.
                <br />
                <em>Thank you for caring.</em>
              </span>
              <i
                className="cloud-thought cloud-thought-large"
                aria-hidden="true"
              />
              <i
                className="cloud-thought cloud-thought-small"
                aria-hidden="true"
              />
            </div>
          )}
          {flying &&
            (flying === "clean" ? (
              <div className="clean-sweep" aria-hidden="true" />
            ) : (
              <img
                className="flying-object"
                src={
                  flying === "flower"
                    ? garden < 3
                      ? "/sea-pastel-flowers.png"
                      : "/flowers.png"
                    : garden < 3
                      ? "/sea-pastel-envelope.png"
                      : "/closed-envelope.png"
                }
                alt=""
              />
            ))}
          {offeringFlight && <img className="offering-flight" aria-hidden="true" src={offeringFlight.kind === "flower" ? "/sea-pastel-flowers.png" : "/pastel-closed-invitation-envelope.png"} style={{ "--flight-x": `${offeringFlight.x}px`, "--flight-y": `${offeringFlight.y}px`, "--flight-dx": `${offeringFlight.dx}px`, "--flight-dy": `${offeringFlight.dy}px` } as React.CSSProperties} />}
            <div className="rituals">
              <button
                onClick={() => {
                  if (!dirty) {
                    const stone = document
                      .querySelector(".focused-place .map-stone")
                      ?.getBoundingClientRect();
                    if (stone) {
                      const width = Math.min(235, window.innerWidth - 24);
                      const beside =
                        stone.right + 12 + width <= window.innerWidth - 12;
                      setBubblePosition({
                        left: beside
                          ? stone.right + 12
                          : Math.max(12, window.innerWidth - width - 12),
                        top: beside
                          ? Math.max(12, stone.top - 28)
                          : Math.max(8, stone.top - 125),
                      });
                    }
                    setCleanBubble(false);
                    window.setTimeout(() => setCleanBubble(true), 0);
                    return;
                  }
                  update((t) => ({ ...t, cleanedAt: Date.now() }));
                  sendAnimation("clean");
                  flash("Thank you for tending this place.");
                }}
              >
                <span className="ritual-sparkle" aria-hidden="true">
                  ✨
                </span>
                <span>Gently clean</span>
              </button>
              <button disabled={!!offeringFlight} onClick={openNote}>
                <img className="ritual-image ritual-letter" src="/pastel-closed-invitation-envelope.png" alt="" />
                <span>Leave a note</span>
              </button>
              <button disabled={tomb.flowerDay === today() || !!offeringFlight} onClick={(event) => {
                sendOffering("flower", event.currentTarget, () => {
                  update((t) => ({ ...t, flowers: t.flowers + 1, flowerDay: today() }));
                });
              }}>
                <img className="ritual-image ritual-flower" src={garden < 3 ? "/sea-pastel-flowers.png" : "/flowers.png"} alt="" />
                <span>{tomb.flowerDay === today() ? "Flower left today" : "Leave a flower"}</span>
              </button>
            </div>
          {garden >= 3 && tomb.description && (
            <p className="focus-description">{tomb.description}</p>
          )}
        </div>
      )}
      {view === "create" && (
        <div className="stone-create-layer" onClick={closeCreate}>
          <div
            className={"stone-create " + (form.image ? "has-photo" : "")}
            role="dialog"
            aria-modal="true"
            aria-label="Create a memorial"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="stone-create-close"
              onClick={closeCreate}
              aria-label="Close"
            >
              ×
            </button>
            <div className="stone-create-attachments">
            <div className="stone-create-photo-wrap">
            <label
              className="stone-create-photo"
              aria-label="Add an optional photograph"
            >
              {form.image ? (
                <img src={form.image} alt="Selected memory" />
              ) : (
                <span aria-hidden="true">＋</span>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  if (!f.type.startsWith("image/")) { setPhotoError("Please choose an image."); return; }
                  if (f.size > 3 * 1024 * 1024) { setPhotoError("Please choose an image smaller than 3 MB."); return; }
                  setPhotoError("");
                  const reader = new FileReader();
                  reader.onload = () => setForm((current) => ({ ...current, image: String(reader.result) }));
                  reader.onerror = () => setPhotoError("Could not open this image. Please try again.");
                  reader.readAsDataURL(f);
                }}
              />
            </label>
            {form.image && <button type="button" className="photo-remove" onClick={() => { setForm(current => ({ ...current, image: "" })); setPhotoError(""); }} aria-label="Remove photo">×</button>}
            </div>
            <button type="button" className={"stone-create-writing" + (form.description.trim() ? " has-writing" : "")} aria-label={form.description.trim() ? "Edit more details" : "Add more details"} onClick={() => setDescriptionOpen(true)}>{form.description.trim() ? <span className="writing-preview" aria-hidden="true">{form.description}</span> : <span className="writing-lines" aria-hidden="true"><i/><i/><i/><i/></span>}</button>
            </div>
            {photoError && <p className="photo-error" role="alert">{photoError}</p>}
            <input
              className="stone-create-name"
              aria-label="Name"
              value={form.name}
              maxLength={60}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Give it a name"
            />
            <textarea
              className="stone-create-epitaph"
              aria-label="Epitaph"
              value={form.epitaph}
              maxLength={200}
              onChange={(e) => setForm({ ...form, epitaph: e.target.value })}
              placeholder="Write an epitaph here..."
            />
            <fieldset className="stone-create-sign">
              <legend className="visually-hidden">
                How would you like to sign?
              </legend>
              <label>
                <input
                  type="radio"
                  checked={!form.anonymous}
                  onChange={() => setForm({ ...form, anonymous: false })}
                />{" "}
                {profile ? "Share my name" : "Share as a visitor"}
              </label>
              <label>
                <input
                  type="radio"
                  checked={form.anonymous}
                  onChange={() => setForm({ ...form, anonymous: true })}
                />{" "}
                Anonymous
              </label>
            </fieldset>
            <button className="stone-create-submit" onClick={create}>
              Place this memorial <span>↗</span>
            </button>
          </div>
        </div>
      )}
      {view === "create" && descriptionOpen && (
        <div className="description-overlay" onClick={() => setDescriptionOpen(false)}>
          <div className="description-sheet" role="dialog" aria-modal="true" aria-label="Write more details" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="description-close" aria-label="Close writing paper" onClick={() => setDescriptionOpen(false)}>×</button>
            <textarea autoFocus aria-label="More details (optional)" value={form.description} onChange={(e) => setForm((current) => ({ ...current, description: e.target.value }))} placeholder="A little more, if you wish..." />
            <button type="button" className="description-done" onClick={() => setDescriptionOpen(false)}>Done ↗</button>
          </div>
        </div>
      )}
      {view === "auth" && (
        <main className="auth-page">
          <button className="auth-back" type="button" disabled={ticketTearing} onClick={() => setView("home")}>← <span>Back to the beginning</span></button>
          <div className={"auth-ticket " + (ticketTearing ? "is-tearing" : "")} key={authMode}>
          <div className="auth-card">
            <div className="ticket-intro">
            <div className="auth-doodles" aria-hidden="true"><span><PastelAvatar kind="flower" /></span><span><PastelAvatar kind="fish" /></span></div>
            <h1>{authMode === "signup" ? "A little place for you" : "Welcome back"}</h1>
            <p className="auth-subtitle">{authMode === "signup" ? "Come as you are. Stay as long as you need." : "Your little space is here for you."}</p>
            {authMode === "signup" && <div className="avatar-picker"><p>Pick a little piece of you</p><div className="avatar-options">{avatarOptions.map((option) => <button key={option.id} type="button" className={"avatar-option " + (!avatarImage && avatarChoice === option.id ? "is-selected" : "")} aria-label={option.label} aria-pressed={!avatarImage && avatarChoice === option.id} onClick={() => { setAvatarChoice(option.id); setAvatarImage(""); setAvatarError(""); }}><PastelAvatar kind={option.id} /></button>)}<label className={"avatar-option avatar-upload " + (avatarImage ? "is-selected" : "")} aria-label="Upload an avatar">{avatarImage ? <PastelAvatar kind={avatarChoice} image={avatarImage} /> : <span>＋</span>}<input type="file" accept="image/*" onChange={(e) => chooseAvatarPhoto(e.target.files?.[0])} /></label></div><small>Or bring a photo of your own</small>{avatarError && <small role="alert">{avatarError}</small>}</div>}
            </div>
            <div className="ticket-form-panel">
            <form className="auth-form" onSubmit={(event) => {
              event.preventDefault();
              const displayName = authMode === "signup" ? authName.trim() : (authEmail.split("@")[0] || "Friend");
              if (!displayName) { setAuthError("Please add a name."); return; }
              setAuthError("");
              if (ticketTearing) return;
              const nextProfile = { id: `preview:${authEmail.trim().toLowerCase()}`, name: displayName, avatar: avatarChoice, image: avatarImage };
              setTicketTearing(true);
              const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              ticketTimer.current = window.setTimeout(() => {
                storeProfile(nextProfile); setAuthPassword(""); setTicketTearing(false); setPublicAuthor(null); setView("profile"); ticketTimer.current = null;
              }, reduceMotion ? 0 : 1450);
            }}>
              {authMode === "signup" && <label><span className="visually-hidden">Display name</span><input required maxLength={32} autoComplete="nickname" value={authName} onChange={(e) => setAuthName(e.target.value)} placeholder="What should we call you?" /></label>}
              <label><span className="visually-hidden">Email</span><input type="email" required autoComplete="email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="Your email" /></label>
              <label><span className="visually-hidden">Password</span><input type="password" required minLength={6} autoComplete={authMode === "signup" ? "new-password" : "current-password"} value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="Password" /></label>
              <button className="auth-submit" type="submit" disabled={ticketTearing}>{authMode === "signup" ? "Create my account" : "Come on in"} <span>↗</span></button>
            </form>
            {authError && <p className="auth-error" role="alert">{authError}</p>}
            <p className="auth-switch">{authMode === "signup" ? "Already have an account?" : "New here?"} <button type="button" disabled={ticketTearing} onClick={() => { setAuthMode(authMode === "signup" ? "signin" : "signup"); setAuthPassword(""); setAuthError(""); }}>{authMode === "signup" ? "Sign in" : "Create an account"}</button></p>
            <p className="auth-preview-note">A preview for now · accounts aren’t connected yet</p>
            </div>
          </div>
          <aside className="ticket-stub" aria-hidden="true"><span className="ticket-tear-edge" /><span className="ticket-stub-kicker">A LITTLE</span><span className="ticket-stub-title">invitation</span><span className="ticket-stub-art"><img src="/pastel-invitation-envelope.png" alt="" /></span><span className="ticket-stub-foot">JUST FOR YOU<br />✳</span></aside>
          </div>
        </main>
      )}
      {view === "profile" && (
        <main className="receipt-page">
          <button className="receipt-back" onClick={() => setView("home")}>← <span>Back to the beginning</span></button>
          <div className="receipt-wrap">
            <div className="receipt-roll" aria-hidden="true" />
            <div className="receipt-feed">
            <div className="receipt-paper">
              <div className="receipt-inner">
                <header className="receipt-heading">
                  <h1>{publicAuthor ? `${publicAuthor.name}’s memorials` : "My memorials"}</h1>
                  {!publicAuthor && profile && <button type="button" className="receipt-account-button" onClick={() => { setAuthName(profile.name); setAvatarChoice(profile.avatar); setAvatarImage(profile.image); setAvatarError(""); setEditingProfile(true); }}>My profile ✎</button>}
                </header>
                <div className="receipt-tabs" role="tablist" aria-label="Choose a garden">
                  {gardens.map((g, i) => (
                    <button key={g.name} type="button" role="tab" aria-selected={archiveGarden === i} className={archiveGarden === i ? "is-active" : ""} onClick={() => setArchiveGarden(i)}>
                      {archiveGarden === i && <svg className="receipt-chalk-circle" viewBox="0 0 200 56" preserveAspectRatio="none" aria-hidden="true">
                        <defs><filter id={`chalk-circle-${i}`} x="-10%" y="-30%" width="120%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".16 .32" numOctaves="3" seed="8" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="1.6" result="rough"/><feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.32  0 0 0 0 0.47  0 0 0 0 0.39  .75 0 0 0 .25" result="grain"/><feComposite in="grain" in2="rough" operator="in"/></filter></defs>
                        <path d="M 112 5 C 160 4, 192 12, 195 25 C 199 39, 166 49, 108 50 C 50 53, 8 44, 5 30 C 2 17, 37 7, 89 6 C 103 5, 115 5, 128 6" pathLength="100" fill="none" stroke="#557e69" strokeWidth="3" strokeLinecap="round" filter={`url(#chalk-circle-${i})`} />
                      </svg>}
                      <span>{g.name}</span>
                    </button>
                  ))}
                </div>
                <div className="receipt-rule" />
                <div className="receipt-list-heading"><div><h2>{gardens[archiveGarden].name}</h2></div><span className="receipt-count">{tombs.filter((t) => (publicAuthor ? !t.anonymous && t.author?.id === publicAuthor.id : t.mine) && t.garden === archiveGarden).length} MEMORIES</span></div>
                {tombs.filter((t) => (publicAuthor ? !t.anonymous && t.author?.id === publicAuthor.id : t.mine) && t.garden === archiveGarden).length === 0 ? (
                  <div className="receipt-empty"><p>Nothing placed here yet.</p><small>There’s always room for a memory.</small></div>
                ) : (
                  <div className="receipt-memories">
                    {tombs.filter((t) => (publicAuthor ? !t.anonymous && t.author?.id === publicAuthor.id : t.mine) && t.garden === archiveGarden).map((t) => (
                      <article className="receipt-memory" key={t.id}>
                        <div className={'receipt-preview scene ' + gardens[archiveGarden].class} aria-hidden="true">
                          <div className="receipt-preview-place">
                            <div className={'map-stone ' + (t.image ? 'has-photo ' : '') + (t.description.trim() ? 'has-keepsake ' : '') + (now - t.cleanedAt >= 86400000 ? 'map-dusty' : '')}>
                              <span className="engraved-copy"><span className="engraved-name"><span>{t.name}</span></span><span className="engraved-epitaph"><span>{t.epitaph}</span></span></span>
                            </div>
                            {(t.image || t.description.trim()) && <div className="memory-keepsake">
                              {t.description.trim() && <span className="keepsake-paper"><span>{t.description}</span></span>}
                              {t.image && <span className="keepsake-photo"><img src={t.image} alt="" /></span>}
                              <span className="keepsake-clip" />
                            </div>}
                            {t.flowers > 0 && <div className="map-flowers"><img src="/sea-pastel-flowers.png" alt="" /><span>{t.flowers}</span></div>}
                            {t.notes.length > 0 && <div className="map-note"><img src="/pastel-closed-invitation-envelope.png" alt="" /><span>{t.notes.length}</span></div>}
                          </div>
                        </div>
                        <div className="receipt-memory-info"><span>{t.anonymous ? 'ANONYMOUS' : 'SHARED WITH MY NAME'}</span><div className="receipt-stats"><span>✿ Flowers: {t.flowers}</span><span>✉ Notes: {t.notes.length}</span><span>{now - t.cleanedAt >= 86400000 ? 'Needs care' : 'Clean'}</span></div>
                          <div className="receipt-actions"><button onClick={() => { setGarden(archiveGarden); setView('garden'); window.setTimeout(() => { const el = document.querySelector<HTMLButtonElement>(`[data-tomb-id="${t.id}"]`); if (el) visitStone(t.id, el); }, 100); }}>Visit ↗</button>{!publicAuthor && (deleteId === t.id ? <div className="receipt-delete-confirm" role="group" aria-label="Confirm deletion"><span>Delete this memorial and its flowers and notes?</span><div><button type="button" onClick={() => { if (commit(current => current.filter(x => x.id !== t.id))) { setDeleteId(null); flash('The memorial has been removed.'); } }}>Delete memorial</button><button type="button" onClick={() => setDeleteId(null)}>Keep it</button></div></div> : <button onClick={() => setDeleteId(t.id)}>Delete</button>)}</div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
                <div className="receipt-rule" />
                <p className="receipt-goodbye">Thank you for keeping these memories.</p>
              </div>
            </div>
            </div>
          </div>
        </main>
      )}
      {editingProfile && profile && (
        <div className="profile-edit-overlay" onClick={() => setEditingProfile(false)}>
          <section className="profile-edit-card" role="dialog" aria-modal="true" aria-label="Edit my profile" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="profile-edit-close" aria-label="Close" onClick={() => setEditingProfile(false)}>×</button>
            <h2>A little about you</h2><label className="profile-name-label">Your name<input value={authName} maxLength={32} onChange={(e) => setAuthName(e.target.value)} /></label>
            <div className="avatar-picker"><p>Choose a little avatar</p><div className="avatar-options">{avatarOptions.map((option) => <button key={option.id} type="button" className={"avatar-option " + (!avatarImage && avatarChoice === option.id ? "is-selected" : "")} aria-label={option.label} aria-pressed={!avatarImage && avatarChoice === option.id} onClick={() => { setAvatarChoice(option.id); setAvatarImage(""); setAvatarError(""); }}><PastelAvatar kind={option.id} /></button>)}<label className={"avatar-option avatar-upload " + (avatarImage ? "is-selected" : "")} aria-label="Upload an avatar">{avatarImage ? <PastelAvatar kind={avatarChoice} image={avatarImage} /> : <span>＋</span>}<input type="file" accept="image/*" onChange={(e) => chooseAvatarPhoto(e.target.files?.[0])} /></label></div><small>Or add a photo of your own</small>{avatarError && <small role="alert">{avatarError}</small>}</div>
            <button type="button" className="profile-save" disabled={!authName.trim()} onClick={() => { const updated: PreviewProfile = {id: profile.id, name: authName.trim(), avatar: avatarChoice, image: avatarImage}; const author: Author = {id: profile.id || "preview-current", name: updated.name, avatar: updated.avatar, image: updated.image}; if (commit(current => current.map(t => ({ ...t, author: !t.anonymous && t.author?.id === author.id ? author : t.author, notes: t.notes.map(n => ({ ...n, author: !n.anonymous && n.author?.id === author.id ? author : n.author })) })))) { storeProfile(updated); setEditingProfile(false); } }}>Save changes ↗</button>
            <button type="button" className="profile-signout" onClick={() => { storeProfile(null); setEditingProfile(false); setAvatarImage(""); setAuthName(""); setAuthEmail(""); setAuthPassword(""); setView("home"); }}>Sign out</button>
          </section>
        </div>
      )}
      {view === "garden" && gardenDeleteId !== null && tombs.some(t => t.id === gardenDeleteId && t.mine) && (
        <div className="inscription-overlay overlay" onClick={() => setGardenDeleteId(null)}>
          <div className="inscription-dialog garden-delete-dialog" role="dialog" aria-modal="true" aria-labelledby="garden-delete-title" onClick={(event) => event.stopPropagation()}>
            <h2 id="garden-delete-title">Delete this memorial?</h2>
            <p>Its flowers and notes will be removed too.</p>
            <div className="garden-delete-actions">
              <button type="button" onClick={() => setGardenDeleteId(null)}>Keep it</button>
              <button type="button" onClick={() => {
                const id = gardenDeleteId;
                if (commit(current => {
                  if (!current.some(t => t.id === id && t.mine)) return null;
                  return current.filter(t => t.id !== id);
                })) {
                  setGardenDeleteId(null);
                  if (focused === id) closeFocus();
                }
              }}>Delete memorial</button>
            </div>
          </div>
        </div>
      )}
      {inscriptionOpen && tomb && (
        <div className="inscription-overlay overlay" onClick={() => setInscriptionOpen(false)}>
          <div className="inscription-dialog" role="dialog" aria-modal="true" aria-label="Full inscription" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="inscription-close" aria-label="Close inscription" onClick={() => setInscriptionOpen(false)}>×</button>
            <h2>{tomb.name}</h2><p>{tomb.epitaph}</p>
          </div>
        </div>
      )}
      {memoryOpen && tomb && (
        <div className="memory-viewer" onClick={(event) => { event.stopPropagation(); setMemoryOpen(false); }}>
          <div
            className="memory-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="View memory"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="memory-close"
              onClick={() => setMemoryOpen(false)}
              aria-label="Close memory"
            >
              ×
            </button>
            <div
              className={
                "memory-content " +
                (!tomb.image || !tomb.description.trim() ? "single" : "")
              }
            >
              {tomb.image && (
                <figure className="memory-full-photo">
                  <img src={tomb.image} alt={"A memory of " + tomb.name} />
                </figure>
              )}
              {tomb.description.trim() && (
                <article className="memory-full-writing">
                  <p>{tomb.description}</p>
                </article>
              )}
            </div>
          </div>
        </div>
      )}
      {reading && tomb && (
        <div
          className="overlay letters-overlay"
          onClick={closeReading}
        >
          <div
            className="letters-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Read notes"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="letters-close"
              onClick={closeReading}
              aria-label="Close"
            >
              ×
            </button>
            <div
              className="letters-scroll"
              tabIndex={0}
              aria-label="Scroll through notes"
            >
              {tomb.notes.map((letter) => (
                <article className="letter-card" key={letter.id}>
                  <div className="letter-card-inner">
                    <span className="eyebrow">A NOTE LEFT WITH CARE</span>
                    <p className="letter-card-message">{letter.text}</p>
                    <p className="letter-signature">— {letter.anonymous ? "Anonymous" : letter.author ? <button className="note-author" type="button" onClick={() => openPublicAuthor(letter.author!)}>{letter.author.name}</button> : letter.mine ? "You" : "A visitor"}</p>
                    {letter.mine && (removeNoteId === letter.id ? <div className="note-remove-confirm"><span>Remove this note?</span><button type="button" onClick={() => { const remaining = tomb.notes.filter(n => n.id !== letter.id); if (update(t => ({ ...t, notes: t.notes.filter(n => n.id !== letter.id) }))) { setRemoveNoteId(null); if (remaining.length === 0) closeReading(); } }}>Remove</button><button type="button" onClick={() => setRemoveNoteId(null)}>Keep it</button></div> : <button className="letter-card-remove" onClick={() => setRemoveNoteId(letter.id)}>Remove this note</button>)}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}
      {noteOpen && tomb && (
        <div
          className="overlay writing-overlay"
          onClick={closeNote}
        >
          <div
            className="writing-scene"
            role="dialog"
            aria-modal="true"
            aria-label="Write a note"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="writing-close"
              onClick={closeNote}
              aria-label="Close"
            >
              ×
            </button>
            <div className="envelope-back-layer"></div>
            <div className="writing-paper">
              <span className="eyebrow">A NOTE LEFT WITH CARE</span>
              <textarea
                aria-label="Your note"
                placeholder="Write a few words here..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <label className="radio">
                <input
                  type="checkbox"
                  checked={anonymous}
                  onChange={(e) => setAnonymous(e.target.checked)}
                />{" "}
                Leave this note anonymously
              </label>
              <button
                className="send-letter"
                onClick={(event) => {
                  if (!note.trim()) { flash("Please write a little note first."); return; }
                  const newNote = { id: Date.now(), text: note.trim(), anonymous, mine: true, author: anonymous ? undefined : currentAuthor() };
                  if (selected !== null) delete noteDrafts.current[selected];
                  sendOffering("letter", event.currentTarget, () => {
                    if (!update((t) => ({ ...t, notes: [...t.notes, newNote] }))) noteDrafts.current[selected!] = { text: newNote.text, anonymous: newNote.anonymous };
                  });
                  setNote(""); setAnonymous(false); setNoteOpen(false);
                }}
              >
                Fold and leave this note ↗
              </button>
            </div>
            <div className="envelope-pocket"></div>
            <div className="envelope-lid"></div>
          </div>
        </div>
      )}
      {notice && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
      <div className="demo-label">
        A gentle prototype · saved on this device
      </div>
    </div>
  );
}
export default App;

// 原来的测试代码，保留供参考：
// import { useState } from "react";
// import heroImg from "./assets/hero.png";
// import reactLogo from "./assets/react.svg";
// import viteLogo from "./assets/vite.svg";
// import "./App.css";
// import { Divider, Select, Flex, Switch, Button } from "antd";
//
// function App() {
//   const [count, setCount] = useState(0);
//   const [sum, setSum] = useState(10);
//   const [xx, setXx] = useState(0);
//   const [datax, setDatax] = useState<{ id: number; name: string }[]>([]);
//   const [person, setPerson] = useState({
//     name: "Zhang",
//     age: { a: 19, b: 20 },
//     gender: "male",
//   });
//   async function loadCemeteries() {
//     try {
//       const response = await fetch(
//         "https://bnhhricrmidakodkrohn.supabase.co/rest/v1/Cemetery?select=id%2Cname",
//         {
//           method: "GET",
//           headers: {
//             apikey: "sb_publishable_T0KhFFsvv6x-jdNeHgaDMw_2oVSfcxH",
//           },
//         },
//       );
//
//       if (!response.ok) {
//         throw new Error(`请求失败 ${response.status}`);
//       }
//
//       const data = await response.json();
//       console.log("查到的墓地", data);
//       setDatax(data);
//     } catch (error) {
//       console.error(error);
//     }
//   }
//   return (
//     <>
//       <Button type="primary" onClick={loadCemeteries}>
//         查询墓地
//       </Button>
//
//       <div>{datax[2]?.id}</div>
//
//       {/* <div>
//         <h1>启动新任务</h1>
//       </div>
//
//       <Divider />
//
//       <div className="label">选择NBA比赛</div>
//
//       <Select
//         showSearch={{
//           filterOption: (input, option) =>
//             (option?.label ?? "").toLowerCase().includes(input.toLowerCase()),
//         }}
//         placeholder="请选择要监控的NBA比赛"
//         options={[
//           { value: "1", label: "A vs B" },
//           { value: "2", label: "C vs D" },
//           { value: "3", label: "E vs F" },
//         ]}
//       />
//
//       <div className="label">发送前需要确认</div>
//
//       <Switch
//         checkedChildren="需要"
//         unCheckedChildren="不需要"
//         defaultChecked
//       />
//
//       <Button type="primary">启动任务</Button> */}
//     </>
//   );
// }
//
// export default App;
