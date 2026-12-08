import { useEffect, useRef, useState } from "react";
import "./App.css";
import { supabase } from "./supabase";
import type { User } from "@supabase/supabase-js";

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
  noteCount: number;
  image?: string;
  imagePath?: string;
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
function profileFromUser(user: User): PreviewProfile {
  const metadata = user.user_metadata || {};
  const candidate = metadata.avatar_kind;
  const avatar: AvatarKind = avatarOptions.some(option => option.id === candidate) ? candidate as AvatarKind : "flower";
  return { id: user.id, name: typeof metadata.display_name === "string" && metadata.display_name.trim() ? metadata.display_name.trim() : (user.email?.split("@")[0] || "Friend"), avatar, image: typeof metadata.avatar_url === "string" ? metadata.avatar_url : "" };
}
async function uploadAvatar(userId: string, image: string): Promise<string> {
  if (!supabase || !image.startsWith("data:")) return image;
  const blob = await (await fetch(image)).blob();
  if (!["image/png", "image/jpeg"].includes(blob.type)) throw new Error("Please choose a PNG or JPEG photo.");
  const path = `${userId}/${crypto.randomUUID()}.${blob.type === "image/png" ? "png" : "jpg"}`;
  const { error } = await supabase.storage.from("Avatar").upload(path, blob, { contentType: blob.type });
  if (error) throw error;
  return supabase.storage.from("Avatar").getPublicUrl(path).data.publicUrl;
}
async function cleanPhotoMetadata(blob: Blob): Promise<Blob> {
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Could not open this photo."));
      image.src = url;
    });
    if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 40000000)
      throw new Error("Please choose a smaller photo.");
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare this photo.");
    context.drawImage(image, 0, 0);
    const result = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, blob.type, 0.94));
    if (!result || result.type !== blob.type) throw new Error("Could not prepare this photo.");
    return result;
  } finally { URL.revokeObjectURL(url); }
}
async function cleanupMemorialPhotos(): Promise<boolean> {
  if (!supabase) return false;
  const pending = await supabase.rpc("pending_memorial_photos");
  if (pending.error) return false;
  let complete = true;
  for (const item of pending.data || []) {
    const { error } = await supabase.storage.from("Photo").remove([item.path]);
    if (error) { complete = false; continue; }
    const ack = await supabase.rpc("ack_memorial_photo", { p_path: item.path });
    if (ack.error || !ack.data) complete = false;
  }
  return complete;
}
function authMessage(code?: string): string {
  if (code === "invalid_credentials") return "That email or password doesn't match. Please try again.";
  if (code === "email_not_confirmed") return "Please confirm your email before signing in.";
  if (code === "user_already_exists" || code === "email_exists") return "An account already exists for that email. Please sign in.";
  if (code === "over_request_rate_limit" || code === "over_email_send_rate_limit") return "Too many attempts. Please wait a little and try again.";
  if (code === "weak_password") return "Please choose a stronger password.";
  return "We couldn't complete that just now. Please check your connection and try again.";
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
  const [tombs, setTombs] = useState<Tomb[]>([]);
  const [memorialError, setMemorialError] = useState("");
  const [memorialLoading, setMemorialLoading] = useState(true);
  const [memorialPending, setMemorialPending] = useState(false);
  const [interactionPending, setInteractionPending] = useState(false);
  const [memorialVersion, setMemorialVersion] = useState(0);
  const hasLoadedMemorials = useRef(false);
  const [controlsTop, setControlsTop] = useState(0);
  const [controlsX, setControlsX] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [focused, setFocused] = useState<number | null>(null);
  const selectedIdRef = useRef<number | null>(null);
  const noteRequests = useRef<Record<string, string>>({});
  const cleaningPhotos = useRef(false);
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
  const [reading, setReading] = useState<boolean>(false);
  const [notesLoading, setNotesLoading] = useState(false);
  const [notesError, setNotesError] = useState("");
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
  useEffect(() => {
    if (view !== "garden" && view !== "profile") return;
    const refresh = () => {
      if (document.visibilityState === "visible") setMemorialVersion(v => v + 1);
    };
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [view]);
  const [garden, setGarden] = useState(0);
  const [archiveGarden, setArchiveGarden] = useState(0);
  const [profile, setProfile] = useState<PreviewProfile | null>(null);
  const [authPending, setAuthPending] = useState(false);
  const [authNotice, setAuthNotice] = useState("");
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
  const [avatarReading, setAvatarReading] = useState(false);
  const [avatarInvalid, setAvatarInvalid] = useState(false);
  const avatarReadVersion = useRef(0);
  useEffect(() => {
    sessionStorage.removeItem("tomb-profile-preview");
    if (!supabase) return;
    sessionStorage.removeItem("password-recovery");
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setProfile(session?.user ? profileFromUser(session.user) : null);
      if (!session) { setEditingProfile(false); avatarReadVersion.current++; setAvatarReading(false); }
    });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    let active = true;
    localStorage.removeItem("let-it-rest-demo");
    const load = async () => {
      if (!supabase) { setMemorialError("The memorial connection is not configured."); setMemorialLoading(false); return; }
      if (!hasLoadedMemorials.current) setMemorialLoading(true);
      const [memorials, activity] = await Promise.all([supabase.rpc("list_app_memorials"), supabase.rpc("list_app_interaction_summaries")]);
      const { data, error } = memorials;
      if (!active) return;
      if (error || activity.error) { setMemorialError("Could not load memorials. Please check your connection and try again."); setMemorialLoading(false); return; }
      const interactions = new Map<number, { flowers: number; flower_today: boolean; cleaned_at: string; note_count: number }>((activity.data || []).map((r: { tomb_id: number; flowers: number; flower_today: boolean; cleaned_at: string; note_count: number }) => [r.tomb_id, r]));
      const rows = data || [];
      if (selectedIdRef.current !== null && !rows.some((row: { id: number }) => row.id === selectedIdRef.current)) {
        selectedIdRef.current = null;
        setFocused(null); setSelected(null); setReading(false); setNoteOpen(false); setMemoryOpen(false); setInscriptionOpen(false);
        setNotice("This memorial is no longer available."); window.setTimeout(() => setNotice(""), 3000);
      }
      setTombs(previous => rows.map((r: { id: number; garden: number; slot: number; name: string; epitaph: string; description: string; image_path: string | null; anonymous: boolean; mine: boolean; author_id: string | null; author_name: string | null; author_avatar: string | null; author_image: string | null; created_at: string }) => {
        const cached = interactions.get(r.id);
        const kind = avatarOptions.some(a => a.id === r.author_avatar) ? r.author_avatar as AvatarKind : "flower";
        return { id: r.id, garden: r.garden, slot: r.slot, name: r.name, epitaph: r.epitaph, description: r.description || "", anonymous: r.anonymous, mine: r.mine, imagePath: r.image_path || undefined, image: r.image_path ? supabase!.storage.from("Photo").getPublicUrl(r.image_path).data.publicUrl : undefined, author: !r.anonymous && r.author_id ? { id: r.author_id, name: r.author_name || "A visitor", avatar: kind, image: r.author_image || "" } : undefined, flowers: cached?.flowers || 0, flowerDay: cached?.flower_today ? today() : "", cleanedAt: cached?.cleaned_at ? new Date(cached.cleaned_at).getTime() : new Date(r.created_at).getTime(), notes: previous.find(t => t.id === r.id)?.notes || [], noteCount: Number(cached?.note_count || 0) };
      }));
      hasLoadedMemorials.current = true;
      setMemorialError("");
      setMemorialLoading(false);
    };
    void load();
    return () => { active = false; };
  }, [profile?.id, memorialVersion]);
  useEffect(() => {
    if (!profile?.id || cleaningPhotos.current) return;
    cleaningPhotos.current = true;
    void cleanupMemorialPhotos().catch(() => false).finally(() => { cleaningPhotos.current = false; });
  }, [profile?.id, memorialVersion]);
  const selectPresetAvatar = (kind: AvatarKind) => {
    avatarReadVersion.current++; setAvatarReading(false); setAvatarChoice(kind); setAvatarImage(""); setAvatarError(""); setAvatarInvalid(false);
  };
  const closeProfileEdit = () => {
    if (authPending) return;
    avatarReadVersion.current++; setAvatarReading(false); setEditingProfile(false);
  };
  const chooseAvatarPhoto = (file?: File) => {
    if (!file) return;
    const version = ++avatarReadVersion.current;
    setAvatarReading(false);
    if (!["image/png", "image/jpeg"].includes(file.type)) { setAvatarImage(""); setAvatarError("Please choose a PNG or JPEG photo."); setAvatarInvalid(true); return; }
    if (file.size > 3 * 1024 * 1024) { setAvatarImage(""); setAvatarError("Please choose a photo smaller than 3 MB."); setAvatarInvalid(true); return; }
    setAvatarError(""); setAvatarInvalid(false); setAvatarReading(true);
    const reader = new FileReader();
    const fail = () => { if (version === avatarReadVersion.current) { setAvatarImage(""); setAvatarError("Could not open this image. Please try another."); setAvatarInvalid(true); setAvatarReading(false); } };
    reader.onload = () => {
      if (version !== avatarReadVersion.current) return;
      const image = new Image();
      image.onload = () => { if (version === avatarReadVersion.current) { setAvatarImage(String(reader.result)); setAvatarReading(false); } };
      image.onerror = fail;
      image.src = String(reader.result);
    };
    reader.onerror = fail;
    reader.readAsDataURL(file);
  };
  const [slot, setSlot] = useState(0);
  const [descriptionOpen, setDescriptionOpen] = useState(false);
  const [note, setNote] = useState("");
  const [anonymous, setAnonymous] = useState(false);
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
  const deleteMemorial = async (id: number) => {
    if (!supabase || memorialPending) return false;
    setMemorialPending(true);
    try {
      const item = tombs.find(t => t.id === id && t.mine);
      if (!item) throw new Error("Not found");
      const { data, error } = await supabase.rpc("delete_owned_memorial", { memorial_id: id });
      if (error || !data) throw error || new Error("Not allowed");
      setTombs(current => current.filter(t => t.id !== id));
      if (item.imagePath) {
        const cleaned = await cleanupMemorialPhotos().catch(() => false);
        if (!cleaned) flash("The memorial was removed. Its photo will be cleaned up when you reconnect.");
      }
      return true;
    } catch { flash("Could not delete this memorial. Please try again."); return false; }
    finally { setMemorialPending(false); }
  };
  const openPublicAuthor = (author: Author) => { closeFocus(); setPublicAuthor(profile && author.id === (profile.id || "preview-current") ? null : author); setArchiveGarden(0); setView("profile"); };
  const closeCreate = () => { createDrafts.current[`${garden}:${slot}`] = form; setDescriptionOpen(false); setPhotoError(""); setView("garden"); };
  const openCreate = (i: number) => { if (!requireAccount()) return; setForm(createDrafts.current[`${garden}:${i}`] || { ...emptyForm }); setPhotoError(""); setSlot(i); setView("create"); };
  const openNote = () => { if (!requireAccount()) return; const draft = selected === null ? undefined : noteDrafts.current[selected]; setNote(draft?.text || ""); setAnonymous(draft?.anonymous || false); setNoteOpen(true); };
  const closeNote = () => { if (selected !== null) noteDrafts.current[selected] = { text: note, anonymous }; setNoteOpen(false); };
  const tomb = tombs.find((t) => t.id === selected);
  const flash = (s: string) => {
    setNotice(s);
    window.setTimeout(() => setNotice(""), 3000);
  };
  const requireAccount = () => {
    if (profile?.id) return true;
    closeFocus(); setAuthMode("signin"); setAuthNotice("Please sign in to take part."); setView("auth");
    return false;
  };
  const performInteraction = async (name: string, args: Record<string, unknown>) => {
    if (!requireAccount() || !supabase || interactionPending) return null;
    setInteractionPending(true);
    try {
      const { data, error } = await supabase.rpc(name, args);
      if (error) throw error;
      return data;
    } catch { flash("Could not complete this just now. Please try again."); return null; }
    finally { setInteractionPending(false); }
  };
  const closeReading = () => { setReading(false); setRemoveNoteId(null); };
  useEffect(() => {
    if (!reading || selected === null || !supabase) return;
    let active = true;
    const loadNotes = async () => {
      setNotesLoading(true); setNotesError("");
      const { data, error } = await supabase!.rpc("list_app_memorial_notes", { p_tomb: selected });
      if (!active) return;
      if (error) setNotesError("Could not load notes. Please close and try again.");
      else setTombs(current => current.map(t => t.id === selected ? { ...t, notes: data || [] } : t));
      setNotesLoading(false);
    };
    void loadNotes();
    return () => { active = false; };
  }, [reading, selected, memorialVersion, profile?.id]);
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
    selectedIdRef.current = id;
    setFocused(id);
  };
  const closeFocus = () => { selectedIdRef.current = null; setMemoryOpen(false); setInscriptionOpen(false); setReading(false); setRemoveNoteId(null); setCleanBubble(false); setFocused(null); setSelected(null); };
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (gardenDeleteId !== null) setGardenDeleteId(null);
      else if (deleteId !== null) setDeleteId(null);
      else if (removeNoteId !== null) setRemoveNoteId(null);
      else if (descriptionOpen && view === "create") setDescriptionOpen(false);
      else if (editingProfile && !authPending) closeProfileEdit();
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
  const create = async () => {
    if (!profile?.id) { createDrafts.current[`${garden}:${slot}`] = form; flash("Please sign in before placing a memorial."); setAuthMode("signin"); setView("auth"); return; }
    if (!supabase || memorialPending || memorialLoading || memorialError) return;
    if (!form.name.trim() || !form.epitaph.trim()) { flash("Please add a name and an epitaph."); return; }
    setMemorialPending(true);
    let imagePath: string | null = null;
    try {
      if (form.image) {
        const sourceBlob = await (await fetch(form.image)).blob();
        const blob = await cleanPhotoMetadata(sourceBlob);
        const ext = blob.type === "image/png" ? "png" : blob.type === "image/jpeg" ? "jpg" : blob.type === "image/webp" ? "webp" : "";
        if (!ext) throw new Error("Please choose a PNG, JPEG or WebP photo.");
        imagePath = `memorials/${crypto.randomUUID()}.${ext}`;
        const uploaded = await supabase.storage.from("Photo").upload(imagePath, blob, { contentType: blob.type });
        if (uploaded.error) { imagePath = null; throw uploaded.error; }
        const tracked = await supabase.rpc("track_memorial_photo", { p_path: imagePath });
        if (tracked.error || !tracked.data) throw tracked.error || new Error("Could not prepare this photo.");
      }
      const { error } = await supabase.rpc("create_app_memorial", { p_garden: garden, p_slot: slot, p_name: form.name.trim(), p_epitaph: form.epitaph.trim(), p_description: form.description, p_anonymous: form.anonymous, p_image_path: imagePath });
      if (error) throw error;
      delete createDrafts.current[`${garden}:${slot}`];
      setForm({ ...emptyForm }); setView("garden"); setMemorialVersion(v => v + 1);
      flash("Your memorial has found its place.");
    } catch (error) {
      // The create request may have committed even if its response was lost.
      // Never remove its photo here: the cleanup queue excludes images in use.
      const message = error instanceof Error ? error.message : "";
      flash(message.startsWith("Please choose") ? message : "Could not place this memorial. The place may already be taken; please try again.");
      setMemorialVersion(v => v + 1);
    } finally { setMemorialPending(false); }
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
          {memorialError && <p role="alert">{memorialError} <button onClick={() => setMemorialVersion(v => v + 1)}>Try again</button></p>}
          {memorialLoading && <p role="status">Loading memorials…</p>}
          {[0, 1].map((section) => <div key={section} className={"plots " + (focused !== null ? "is-focused" : "")}>
            {Array.from({ length: 6 }, (_, position) => {
              const i = section * 6 + position;
              const item = tombs.find(
                (t) => t.garden === garden && t.slot === i,
              );
              return (
                <div
                  key={i}
                  className={
                    "map-place p" +
                    position +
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
                      {item.noteCount > 0 && (
                        <button
                          className={"map-note " + (focused === item.id && offeringArrival === "letter" ? "offering-arrived" : "")}
                          aria-label={"Read note at " + item.name}
                          onClick={() => { setSelected(item.id); setReading(true); }}
                        >
                          <img
                            src="/pastel-closed-invitation-envelope.png"
                            alt=""
                          />
                          <span>{item.noteCount}</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      className="map-empty"
                      disabled={memorialLoading || !!memorialError}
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
          </div>)}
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
                disabled={interactionPending}
                onClick={async () => {
                  if (!requireAccount()) return;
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
                  const result = await performInteraction("clean_app_memorial", { p_tomb: tomb.id });
                  if (result === null) return;
                  if (result) sendAnimation("clean");
                  setMemorialVersion(v => v + 1);
                }}
              >
                <span className="ritual-sparkle" aria-hidden="true">
                  ✨
                </span>
                <span>Gently clean</span>
              </button>
              <button disabled={!!offeringFlight || interactionPending} onClick={openNote}>
                <img className="ritual-image ritual-letter" src="/pastel-closed-invitation-envelope.png" alt="" />
                <span>Leave a note</span>
              </button>
              <button disabled={tomb.flowerDay === today() || !!offeringFlight || interactionPending} onClick={async (event) => {
                const source = event.currentTarget;
                const result = await performInteraction("leave_app_flower", { p_tomb: tomb.id });
                if (result === null) return;
                if (result) {
                  setTombs(current => current.map(t => t.id === tomb.id ? { ...t, flowers: t.flowers + 1, flowerDay: today() } : t));
                  sendOffering("flower", source, () => setMemorialVersion(v => v + 1));
                }
                else setMemorialVersion(v => v + 1);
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
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  if (!["image/png", "image/jpeg", "image/webp"].includes(f.type)) { setPhotoError("Please choose a PNG, JPEG or WebP photo."); return; }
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
            <button className="stone-create-submit" disabled={memorialPending || memorialLoading || !!memorialError} onClick={create}>
              Place this memorial <span>↗</span>
            </button>
          </div>
        </div>
      )}
      {view === "create" && descriptionOpen && (
        <div className="description-overlay" onClick={() => setDescriptionOpen(false)}>
          <div className="description-sheet" role="dialog" aria-modal="true" aria-label="Write more details" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="description-close" aria-label="Close writing paper" onClick={() => setDescriptionOpen(false)}>×</button>
            <textarea autoFocus maxLength={10000} aria-label="More details (optional)" value={form.description} onChange={(e) => setForm((current) => ({ ...current, description: e.target.value }))} placeholder="A little more, if you wish..." />
            <button type="button" className="description-done" onClick={() => setDescriptionOpen(false)}>Done ↗</button>
          </div>
        </div>
      )}
      {view === "auth" && (
        <main className="auth-page">
          <button className="auth-back" type="button" disabled={ticketTearing || authPending} onClick={() => setView("home")}>← <span>Back to the beginning</span></button>
          <div className={"auth-ticket " + (ticketTearing ? "is-tearing" : "")} key={authMode}>
          <div className="auth-card">
            <div className="ticket-intro">
            <div className="auth-doodles" aria-hidden="true"><span><PastelAvatar kind="flower" /></span><span><PastelAvatar kind="fish" /></span></div>
            <h1>{authMode === "signup" ? "A little place for you" : "Welcome back"}</h1>
            <p className="auth-subtitle">{authMode === "signup" ? "Come as you are. Stay as long as you need." : "Your little space is here for you."}</p>
            {authMode === "signup" && <div className="avatar-picker"><p>Pick a little piece of you</p><div className="avatar-options">{avatarOptions.map((option) => <button key={option.id} type="button" className={"avatar-option " + (!avatarImage && avatarChoice === option.id ? "is-selected" : "")} aria-label={option.label} aria-pressed={!avatarImage && avatarChoice === option.id} disabled={authPending || ticketTearing} onClick={() => selectPresetAvatar(option.id)}><PastelAvatar kind={option.id} /></button>)}<label className={"avatar-option avatar-upload " + (avatarImage ? "is-selected" : "")} aria-label="Upload an avatar">{avatarImage ? <PastelAvatar kind={avatarChoice} image={avatarImage} /> : <span>＋</span>}<input type="file" accept="image/png,image/jpeg" disabled={authPending || ticketTearing} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; chooseAvatarPhoto(file); }} /></label></div><small>Or bring a photo of your own</small>{avatarReading && <small role="status">Preparing photo…</small>}{avatarError && <small role="alert">{avatarError}</small>}</div>}
            </div>
            <div className="ticket-form-panel">
            <form className="auth-form" onSubmit={async (event) => {
              event.preventDefault();
              const displayName = authName.trim();
              if (authMode === "signup" && !displayName) { setAuthError("Please add a name."); return; }
              if (!supabase) { setAuthError("The account connection is not configured yet."); return; }
              if (authPending || ticketTearing || (authMode === "signup" && (avatarReading || avatarInvalid))) return;
              setAuthError(""); setAuthNotice(""); setAuthPending(true);
              try {
                const result = authMode === "signup"
                  ? await supabase.auth.signUp({ email: authEmail.trim(), password: authPassword, options: { data: { display_name: displayName, avatar_kind: avatarChoice } } })
                  : await supabase.auth.signInWithPassword({ email: authEmail.trim(), password: authPassword });
                if (result.error) { setAuthError(authMessage(result.error.code)); return; }
                if (!result.data.session || !result.data.user) {
                  setAuthPassword(""); setAuthMode("signin");
                  setAuthNotice("Please check your email to confirm your account, then sign in. If you chose a photo, add it in your profile after signing in.");
                  return;
                }
                if (authMode === "signup" && avatarImage.startsWith("data:")) {
                  try {
                    const url = await uploadAvatar(result.data.user.id, avatarImage);
                    const updated = await supabase.auth.updateUser({ data: { avatar_url: url } });
                    if (updated.error) throw updated.error;
                  } catch {
                    setAuthNotice("Your account was created, but the photo could not be uploaded. You can add it in your profile later.");
                  }
                }
                setAuthPassword(""); setTicketTearing(true);
                const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                ticketTimer.current = window.setTimeout(() => {
                  setTicketTearing(false); setPublicAuthor(null); setView("profile"); ticketTimer.current = null;
                }, reduceMotion ? 0 : 1450);
              } catch { setAuthError(authMessage()); }
              finally { setAuthPending(false); }
            }}>
              {authMode === "signup" && <label><span className="visually-hidden">Display name</span><input required disabled={authPending || ticketTearing} maxLength={32} autoComplete="nickname" value={authName} onChange={(e) => setAuthName(e.target.value)} placeholder="What should we call you?" /></label>}
              <label><span className="visually-hidden">Email</span><input type="email" required disabled={authPending || ticketTearing} autoComplete="email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="Your email" /></label>
              <label><span className="visually-hidden">Password</span><input type="password" required disabled={authPending || ticketTearing} minLength={authMode === "signup" ? 6 : undefined} autoComplete={authMode === "signup" ? "new-password" : "current-password"} value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="Password" /></label>
              <button className="auth-submit" type="submit" disabled={ticketTearing || authPending || (authMode === "signup" && (avatarReading || avatarInvalid))}>{authMode === "signup" ? "Create my account" : "Come on in"} <span>↗</span></button>
            </form>
            {authError && <p className="auth-error" role="alert">{authError}</p>}
            {authNotice && <p className="auth-preview-note" role="status">{authNotice}</p>}
            <p className="auth-switch">{authMode === "signup" ? "Already have an account?" : "New here?"} <button type="button" disabled={ticketTearing || authPending} onClick={() => { setAuthMode(authMode === "signup" ? "signin" : "signup"); setAuthPassword(""); setAuthError(""); setAuthNotice(""); }}>{authMode === "signup" ? "Sign in" : "Create an account"}</button></p>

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
                  {authNotice && <p className="auth-preview-note" role="status">{authNotice}</p>}
                  {!publicAuthor && profile && <button type="button" className="receipt-account-button" onClick={() => { setAuthName(profile.name); setAvatarChoice(profile.avatar); setAvatarImage(profile.image); setAvatarError(""); setAvatarInvalid(false); setEditingProfile(true); }}>My profile ✎</button>}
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
                            {t.noteCount > 0 && <div className="map-note"><img src="/pastel-closed-invitation-envelope.png" alt="" /><span>{t.noteCount}</span></div>}
                          </div>
                        </div>
                        <div className="receipt-memory-info"><span>{t.anonymous ? 'ANONYMOUS' : 'SHARED WITH MY NAME'}</span><div className="receipt-stats"><span>✿ Flowers: {t.flowers}</span><span>✉ Notes: {t.noteCount}</span><span>{now - t.cleanedAt >= 86400000 ? 'Needs care' : 'Clean'}</span></div>
                          <div className="receipt-actions"><button onClick={() => { setGarden(archiveGarden); setView('garden'); window.setTimeout(() => { const el = document.querySelector<HTMLButtonElement>(`[data-tomb-id="${t.id}"]`); if (el) { el.scrollIntoView({ block: 'center', behavior: 'instant' }); window.requestAnimationFrame(() => visitStone(t.id, el)); } }, 100); }}>Visit ↗</button>{!publicAuthor && (deleteId === t.id ? <div className="receipt-delete-confirm" role="group" aria-label="Confirm deletion"><span>Delete this memorial and its flowers and notes?</span><div><button type="button" onClick={() => { void deleteMemorial(t.id).then(ok => { if (ok) { setDeleteId(null); } }); }}>Delete memorial</button><button type="button" onClick={() => setDeleteId(null)}>Keep it</button></div></div> : <button onClick={() => setDeleteId(t.id)}>Delete</button>)}</div>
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
        <div className="profile-edit-overlay" onClick={closeProfileEdit}>
          <section className="profile-edit-card" role="dialog" aria-modal="true" aria-label="Edit my profile" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="profile-edit-close" aria-label="Close" disabled={authPending} onClick={closeProfileEdit}>×</button>
            <h2>A little about you</h2><label className="profile-name-label">Your name<input value={authName} disabled={authPending} maxLength={32} onChange={(e) => setAuthName(e.target.value)} /></label>
            <div className="avatar-picker"><p>Choose a little avatar</p><div className="avatar-options">{avatarOptions.map((option) => <button key={option.id} type="button" className={"avatar-option " + (!avatarImage && avatarChoice === option.id ? "is-selected" : "")} aria-label={option.label} aria-pressed={!avatarImage && avatarChoice === option.id} disabled={authPending || ticketTearing} onClick={() => selectPresetAvatar(option.id)}><PastelAvatar kind={option.id} /></button>)}<label className={"avatar-option avatar-upload " + (avatarImage ? "is-selected" : "")} aria-label="Upload an avatar">{avatarImage ? <PastelAvatar kind={avatarChoice} image={avatarImage} /> : <span>＋</span>}<input type="file" accept="image/png,image/jpeg" disabled={authPending || ticketTearing} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; chooseAvatarPhoto(file); }} /></label></div><small>Or add a photo of your own</small>{avatarReading && <small role="status">Preparing photo…</small>}{avatarError && <small role="alert">{avatarError}</small>}</div>
            <button type="button" className="profile-save" disabled={!authName.trim() || authPending || avatarReading || avatarInvalid} onClick={async () => {
              if (!supabase || !profile.id) return;
              setAuthPending(true); setAvatarError("");
              try {
                const image = await uploadAvatar(profile.id, avatarImage);
                const { data, error } = await supabase.auth.updateUser({ data: { display_name: authName.trim(), avatar_kind: avatarChoice, avatar_url: image } });
                if (error || !data.user) throw error;
                const updated = profileFromUser(data.user);
                const author: Author = { id: profile.id, name: updated.name, avatar: updated.avatar, image: updated.image };
                setTombs(current => current.map(t => ({ ...t, author: !t.anonymous && t.author?.id === author.id ? author : t.author, notes: t.notes.map(n => ({ ...n, author: !n.anonymous && n.author?.id === author.id ? author : n.author })) })));
                setAuthNotice(""); setEditingProfile(false);
              } catch { setAvatarError("Could not save your profile. Please check your connection and try again."); }
              finally { setAuthPending(false); }
            }}>Save changes ↗</button>
            <button type="button" className="profile-signout" disabled={authPending} onClick={async () => {
              if (!supabase) return;
              setAuthPending(true); setAvatarError("");
              try {
                const { error } = await supabase.auth.signOut({ scope: "local" });
                if (error) throw error;
                setEditingProfile(false); setAuthNotice(""); avatarReadVersion.current++; setAvatarReading(false); setAvatarInvalid(false); setAvatarImage(""); setAvatarChoice("flower"); setAuthName(""); setAuthEmail(""); setAuthPassword(""); setView("home");
              } catch { setAvatarError("Could not complete sign out. Please try again."); }
              finally { setAuthPending(false); }
            }}>Sign out</button>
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
                void deleteMemorial(id).then(ok => { if (ok) { setGardenDeleteId(null); if (focused === id) closeFocus(); } });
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
              {notesLoading && <p>Loading notes…</p>}
              {notesError && <p role="alert">{notesError}</p>}
              {!notesLoading && !notesError && tomb.notes.map((letter) => (
                <article className="letter-card" key={letter.id}>
                  <div className="letter-card-inner">
                    <span className="eyebrow">A NOTE LEFT WITH CARE</span>
                    <p className="letter-card-message">{letter.text}</p>
                    <p className="letter-signature">— {letter.anonymous ? "Anonymous" : letter.author ? <button className="note-author" type="button" onClick={() => openPublicAuthor(letter.author!)}>{letter.author.name}</button> : letter.mine ? "You" : "A visitor"}</p>
                    {letter.mine && (removeNoteId === letter.id ? <div className="note-remove-confirm"><span>Remove this note?</span><button type="button" disabled={interactionPending} onClick={async () => { const result = await performInteraction("remove_app_note", { p_note: letter.id }); if (result) { setRemoveNoteId(null); if (tomb.noteCount === 1) closeReading(); setMemorialVersion(v => v + 1); } }}>Remove</button><button type="button" onClick={() => setRemoveNoteId(null)}>Keep it</button></div> : <button className="letter-card-remove" onClick={() => setRemoveNoteId(letter.id)}>Remove this note</button>)}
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
                maxLength={5000}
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
                disabled={interactionPending}
                onClick={async (event) => {
                  if (!note.trim()) { flash("Please write a little note first."); return; }
                  const source = event.currentTarget;
                  const text = note.trim();
                  const signature = JSON.stringify([profile?.id, tomb.id, text, anonymous]);
                  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(signature));
                  const key = `note-request-${Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("")}`;
                  let requestId = noteRequests.current[key];
                  try { requestId ||= localStorage.getItem(key) || ""; } catch { /* Keep the retry key in memory. */ }
                  if (!requestId) requestId = crypto.randomUUID();
                  noteRequests.current[key] = requestId;
                  try { localStorage.setItem(key, requestId); } catch { /* Keep the retry key in memory. */ }
                  const result = await performInteraction("leave_app_note_once", { p_tomb: tomb.id, p_text: text, p_anonymous: anonymous, p_request: requestId });
                  if (!result) return;
                  delete noteRequests.current[key];
                  try { localStorage.removeItem(key); } catch { /* No persistent retry key to remove. */ }
                  const author = profile ? { id: profile.id || "", name: profile.name, avatar: profile.avatar, image: profile.image } : undefined;
                  const newNote: Note = { id: Number(result), text, anonymous, mine: true, author: anonymous ? undefined : author };
                  setTombs(current => current.map(t => t.id === tomb.id && !t.notes.some(n => n.id === newNote.id) ? { ...t, noteCount: t.noteCount + 1, notes: [...t.notes, newNote] } : t));
                  if (selected !== null) delete noteDrafts.current[selected];
                  sendOffering("letter", source, () => setMemorialVersion(v => v + 1));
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
        Memories and care, shared together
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
