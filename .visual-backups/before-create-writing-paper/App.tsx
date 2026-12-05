import { useEffect, useState } from "react";
import "./App.css";

type Note = { id: number; text: string; anonymous: boolean; mine: boolean };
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
};
const gardens = [
  { name: "By the Sea", sub: "A quiet place by the water", class: "sea" },
  {
    name: "Among the Hills",
    sub: "A little closer to the sky",
    class: "hills",
  },
  {
    name: "The Garden",
    sub: "Where things find room to grow",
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
    const timer = window.setTimeout(() => setTombs((current) => {
      if (current.some((t) => t.id === 88990001)) return current;
      const slot = [0, 1, 2, 3, 4, 5].find((n) => !current.some((t) => t.garden === 1 && t.slot === n));
      if (slot === undefined) return current;
      const sample: Tomb = { id: 88990001, garden: 1, slot, name: 'A little summer', epitaph: 'Some memories bloom quietly.', description: 'I remember the afternoon light, the green hills, and the quiet joy of being there. Some moments stay with us like flowers pressed between pages.', anonymous: true, mine: false, flowers: 3, flowerDay: '', cleanedAt: Date.now(), notes: [], image: '/hills-pastel.png' };
      const next = [...current, sample];
      localStorage.setItem('let-it-rest-demo', JSON.stringify(next));
      return next;
    }), 0);
    return () => window.clearTimeout(timer);
  }, []);
  const [controlsTop, setControlsTop] = useState(0);
  const [focused, setFocused] = useState<number | null>(null);
  const [flying, setFlying] = useState<"flower" | "letter" | "clean" | null>(
    null,
  );
  const sendAnimation = (kind: "flower" | "letter" | "clean") => {
    setFlying(kind);
    window.setTimeout(() => setFlying(null), 1100);
  };
  const [cleanBubble, setCleanBubble] = useState(false);
  const [bubblePosition, setBubblePosition] = useState({ left: 0, top: 0 });
  useEffect(() => {
    if (!cleanBubble) return;
    const timer = window.setTimeout(() => setCleanBubble(false), 3000);
    return () => window.clearTimeout(timer);
  }, [cleanBubble]);
  const [reading, setReading] = useState<Note | null>(null);
  const [memoryOpen, setMemoryOpen] = useState(false);
  useEffect(() => {
    if (focused === null) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [focused]);
  const [view, setView] = useState<
    "home" | "garden" | "tomb" | "create" | "profile"
  >("home");
  const [garden, setGarden] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [slot, setSlot] = useState(0);
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({
    name: "",
    epitaph: "",
    description: "",
    anonymous: false,
    image: "",
  });
  const save = (items: Tomb[]) => {
    setTombs(items);
    localStorage.setItem("let-it-rest-demo", JSON.stringify(items));
  };
  const tomb = tombs.find((t) => t.id === selected);
  const flash = (s: string) => {
    setNotice(s);
    window.setTimeout(() => setNotice(""), 3000);
  };
  const update = (fn: (t: Tomb) => Tomb) =>
    save(tombs.map((t) => (t.id === selected ? fn(t) : t)));
  const dirty = tomb ? now - tomb.cleanedAt >= 86400000 : false;
  const visitStone = (id: number, element: HTMLButtonElement) => {
    const place = element.parentElement;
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
    setControlsTop(
      Math.min(
        window.innerHeight - 150,
        window.innerHeight * 0.37 + (rect.height * scale) / 2 + 26,
      ),
    );
    setSelected(id);
    setFocused(id);
  };
  const closeFocus = () => {
    setMemoryOpen(false);
    setCleanBubble(false);
    setFocused(null);
    setSelected(null);
  };
  useEffect(() => {
    if (focused === null || noteOpen || reading || memoryOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setFocused(null);
        setSelected(null);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [focused, noteOpen, reading, memoryOpen]);
  useEffect(() => {
    if (!memoryOpen) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMemoryOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [memoryOpen]);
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
      image: form.image,
      mine: true,
      flowers: 0,
      flowerDay: "",
      cleanedAt: Date.now(),
      notes: [],
    };
    save([...tombs, t]);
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
        <button
          className="profile-link"
          onClick={() => {
            closeFocus();
            setView("profile");
          }}
          aria-label="My memorials"
        >
          ♧ <span>My memorials</span>
        </button>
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
            <p>Walk a little. Stay as long as you need.</p>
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
                    <>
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
                        }}
                        data-tomb-id={item.id}
                        aria-label={"Visit " + item.name}
                      >
                        {item.image && garden >= 3 && (
                          <img className="map-photo" src={item.image} alt="" />
                        )}
                        <span className="engraved-name">{item.name}</span>
                        <span className="engraved-epitaph">{item.epitaph}</span>
                      </button>
                      {garden < 3 &&
                        (item.image || item.description.trim()) && (
                          <button
                            type="button"
                            className={
                              "memory-keepsake " +
                              (focused === item.id ? "is-openable" : "")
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
                      {item.flowers > 0 && (
                        <div className="map-flowers">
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
                          className="map-note"
                          aria-label={"Read note at " + item.name}
                          onClick={() => {
                            setSelected(item.id);
                            setReading(item.notes[0]);
                          }}
                        >
                          <img
                            src={
                              garden < 3
                                ? "/sea-pastel-envelope.png"
                                : "/closed-envelope.png"
                            }
                            alt=""
                          />
                          <span>{item.notes.length}</span>
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      className="map-empty"
                      onClick={() => {
                        setSlot(i);
                        setView("create");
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
            { "--controls-top": `${controlsTop}px` } as React.CSSProperties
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
          {!tomb.mine && (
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
              <button
                disabled={tomb.flowerDay === today()}
                onClick={() => {
                  update((t) => ({
                    ...t,
                    flowers: t.flowers + 1,
                    flowerDay: today(),
                  }));
                  sendAnimation("flower");
                  flash("A flower, left with care.");
                }}
              >
                <img
                  className="ritual-image ritual-flower"
                  src={garden < 3 ? "/sea-pastel-flowers.png" : "/flowers.png"}
                  alt=""
                />
                <span>
                  {tomb.flowerDay === today()
                    ? "Flower left today"
                    : "Leave a flower"}
                </span>
              </button>
              <button onClick={() => setNoteOpen(true)}>
                <img
                  className="ritual-image ritual-letter"
                  src={
                    garden < 3
                      ? "/sea-pastel-envelope.png"
                      : "/closed-envelope.png"
                  }
                  alt=""
                />
                <span>Leave a letter</span>
              </button>
            </div>
          )}
          {garden >= 3 && tomb.description && (
            <p className="focus-description">{tomb.description}</p>
          )}
        </div>
      )}
      {view === "create" && (
        <div className="stone-create-layer" onClick={() => setView("garden")}>
          <div
            className={"stone-create " + (form.image ? "has-photo" : "")}
            role="dialog"
            aria-modal="true"
            aria-label="Create a memorial"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="stone-create-close"
              onClick={() => setView("garden")}
              aria-label="Close"
            >
              ×
            </button>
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
                  if (f) {
                    const reader = new FileReader();
                    reader.onload = () =>
                      setForm((current) => ({
                        ...current,
                        image: String(reader.result),
                      }));
                    reader.readAsDataURL(f);
                  }
                }}
              />
            </label>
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
            <textarea
              className="stone-create-description"
              aria-label="More details (optional)"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="A little more, if you wish..."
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
                Share my name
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
      {view === "profile" && (
        <main className="form-page">
          <button className="back" onClick={() => setView("home")}>
            ← <span>Back to the beginning</span>
          </button>
          <div className="profile-page">
            <span className="eyebrow">YOUR LITTLE ARCHIVE</span>
            <h1>
              My <em>memorials</em>
            </h1>
            <p>A place to revisit what you have laid to rest.</p>
            {gardens.map((g, i) => {
              const own = tombs.filter((t) => t.mine && t.garden === i);
              return (
                <section className="profile-garden" key={g.name}>
                  <h2>
                    {g.name}{" "}
                    <small>
                      {own.length} {own.length === 1 ? "memorial" : "memorials"}
                    </small>
                  </h2>
                  {own.length === 0 ? (
                    <p>Nothing placed here yet.</p>
                  ) : (
                    own.map((t) => (
                      <article key={t.id}>
                        <div>
                          <h3>{t.name}</h3>
                          <small>
                            {t.anonymous ? "Anonymous" : "Named"} · ✿{" "}
                            {t.flowers} · ✉ {t.notes.length} ·{" "}
                            {now - t.cleanedAt >= 86400000
                              ? "Needs care"
                              : "Clean"}
                          </small>
                        </div>
                        <div>
                          <button
                            onClick={() => {
                              setGarden(i);
                              setView("garden");
                              window.setTimeout(() => {
                                const el =
                                  document.querySelector<HTMLButtonElement>(
                                    `[data-tomb-id="${t.id}"]`,
                                  );
                                if (el) visitStone(t.id, el);
                              }, 100);
                            }}
                          >
                            Visit ↗
                          </button>
                          <button
                            onClick={() => {
                              if (
                                window.confirm(
                                  "Delete this memorial and its flowers and notes?",
                                )
                              ) {
                                save(tombs.filter((x) => x.id !== t.id));
                                flash("The memorial has been removed.");
                              }
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </article>
                    ))
                  )}
                </section>
              );
            })}
          </div>
        </main>
      )}
      {memoryOpen && tomb && (
        <div className="memory-viewer" onClick={() => setMemoryOpen(false)}>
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
          onClick={() => setReading(null)}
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
              onClick={() => setReading(null)}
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
                    <p className="letter-signature">
                      —{" "}
                      {letter.anonymous
                        ? "Anonymous"
                        : letter.mine
                          ? "You"
                          : "A visitor"}
                    </p>
                    {letter.mine && (
                      <button
                        className="letter-card-remove"
                        onClick={() => {
                          const remaining = tomb.notes.filter(
                            (n) => n.id !== letter.id,
                          );
                          update((t) => ({ ...t, notes: remaining }));
                          if (remaining.length === 0) setReading(null);
                        }}
                      >
                        Remove this note
                      </button>
                    )}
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
          onClick={() => setNoteOpen(false)}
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
              onClick={() => setNoteOpen(false)}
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
                onClick={() => {
                  if (!note.trim()) {
                    flash("Please write a little note first.");
                    return;
                  }
                  update((t) => ({
                    ...t,
                    notes: [
                      ...t.notes,
                      {
                        id: Date.now(),
                        text: note.trim(),
                        anonymous,
                        mine: true,
                      },
                    ],
                  }));
                  setNote("");
                  setAnonymous(false);
                  setNoteOpen(false);
                  sendAnimation("letter");
                  flash("Your note has been placed.");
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
