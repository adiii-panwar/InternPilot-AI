import React, {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowUpRight,
  Bell,
  Bookmark,
  Check,
  ChevronDown,
  Columns3,
  Compass,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
  Users,
  User,
  X,
} from "lucide-react";
import {
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { Toaster, toast } from "sonner";
import {
  fields,
  friends,
  internships,
  match,
  skillsets,
  statuses,
} from "./data";
import InternshipCard from "./InternshipCard";
import AuthPage from "./AuthPage";
import ProfilePage from "./ProfilePage";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import {
  answerFriendRequest,
  cancelFriendRequest,
  createCareerActivity,
  deleteApplication,
  dismissNotification,
  loadWorkspace,
  markNotificationsRead,
  removeFriend,
  saveInternship,
  sendFriendRequest,
  shareInternship,
  toggleActivityLike,
  toggleRoadmapProgress,
  trackApplication,
  updateApplication,
  updatePrivacySettings,
  updateStudentProfile,
} from "./lib/supabaseWorkspace";

const ApplicationChart = lazy(() => import("./ApplicationChart"));
const DiscoverPage = lazy(() => import("./DiscoverPage"));
const RoleDetails = lazy(() => import("./RoleDetails"));
const ApplicationTrackerPage = lazy(() => import("./ApplicationTrackerPage"));
const CareerCirclePage = lazy(() => import("./CareerCirclePage"));
const CareerAssistantPage = lazy(() => import("./CareerAssistantPage"));

const nav = [
  ["Overview", "/app", LayoutDashboard],
  ["Find Internships", "/app/find", Search],
  ["Saved Roles", "/app/saved", Bookmark],
  ["Application Tracker", "/app/tracker", Columns3],
  ["Career Circle", "/app/circle", Users],
  ["AI Career Assistant", "/app/assistant", Sparkles],
  ["Skill Roadmap", "/app/roadmap", MapIcon],
  ["My Profile", "/app/profile", User],
  ["Settings", "/app/settings", Settings],
];

function PageLoading() {
  return <div className="page-loading skeleton" role="status">Loading workspace…</div>;
}

function normalizeStoredValue(key, value, fallback) {
  const isRecord = value && typeof value === "object" && !Array.isArray(value);
  if (key === "profile" && isRecord) {
    const safeText = (candidate, fallbackValue) =>
      typeof candidate === "string" && candidate.trim() ? candidate : fallbackValue;
    return {
      ...fallback,
      name: safeText(value.name, fallback.name),
      username: safeText(value.username, fallback.username),
      college: safeText(value.college, fallback.college),
      year: [1, 2, 3, 4].includes(Number(value.year)) ? Number(value.year) : fallback.year,
      skills: Array.isArray(value.skills) ? value.skills.filter((skill) => typeof skill === "string") : fallback.skills,
      interests: Array.isArray(value.interests) ? value.interests.filter((interest) => typeof interest === "string") : fallback.interests,
      private: typeof value.private === "boolean" ? value.private : fallback.private,
    };
  }

  if (key === "theme") return value === "dark" || value === "light" ? value : fallback;
  if (key === "session") return typeof value === "boolean" ? value : fallback;

  if (Array.isArray(value)) {
    switch (key) {
      case "saved":
      case "friends":
        return value.filter((id) => Number.isSafeInteger(id) && id > 0);
      case "apps":
        const validApplications = value
          .filter((item) =>
            item &&
            typeof item === "object" &&
            !Array.isArray(item) &&
            Number.isSafeInteger(item.id) &&
            item.id > 0 &&
            statuses.includes(item.status),
          )
          .map((item) => ({
            id: item.id,
            status: item.status,
            date: typeof item.date === "string" ? item.date : "",
            notes: typeof item.notes === "string" ? item.notes : "",
          }));
        return Array.from(
          new Map(validApplications.map((application) => [application.id, application])).values(),
        );
      case "updates":
        return value.filter((item) =>
          item &&
          typeof item === "object" &&
          (typeof item.id === "string" || Number.isSafeInteger(item.id)) &&
          typeof item.text === "string",
        );
      case "likes":
        return value.filter((id) => typeof id === "string" || Number.isSafeInteger(id));
      case "progress":
        return value.filter((item) => typeof item === "string");
      case "notifications":
        return value.filter((item) =>
          item &&
          typeof item === "object" &&
          Number.isSafeInteger(item.id) &&
          typeof item.text === "string" &&
          typeof item.read === "boolean",
        );
      default:
        return fallback;
    }
  }

  console.warn(`Invalid LocalStorage value for "ip-${key}"; using defaults.`);
  return fallback;
}

function readStoredValue(key, fallback) {
  let serialized;
  try {
    serialized = window.localStorage.getItem(`ip-${key}`);
  } catch (error) {
    console.warn(`Unable to read LocalStorage key "ip-${key}".`, error);
    return fallback;
  }
  if (serialized === null) return fallback;

  try {
    return normalizeStoredValue(key, JSON.parse(serialized), fallback);
  } catch (error) {
    console.warn(`Unable to parse LocalStorage key "ip-${key}".`, error);
    return fallback;
  }
}

function useStored(key, fallback) {
  const [value, setValue] = useState(() => readStoredValue(key, fallback));

  useEffect(() => {
    try {
      window.localStorage.setItem(`ip-${key}`, JSON.stringify(value));
    } catch (error) {
      console.error(`Unable to persist LocalStorage key "ip-${key}".`, error);
    }
  }, [key, value]);

  return [value, setValue];
}

function AmbientScene() {
  return (
    <div className="ambient-scene" aria-hidden="true">
      <div className="ambient-glow" />
      <div className="aurora aurora-one" />
      <div className="aurora aurora-two" />
      <div className="particle-field">
        {Array.from({ length: 4 }, (_, index) => (
          <i className={`particle particle-${index % 7}`} key={index} />
        ))}
      </div>
    </div>
  );
}

function Reveal({ children, className = "", ...props }) {
  return <div className={className} {...props}>{children}</div>;
}

function CountUp({ value }) {
  return <span>{value}</span>;
}

function Confetti() {
  return (
    <div className="confetti-layer" aria-hidden="true">
      {Array.from({ length: 18 }, (_, index) => (
        <i
          key={index}
          style={{
            "--x": `${(index * 37) % 100}%`,
            "--delay": `${(index % 11) * 35}ms`,
            "--hue": `${(index * 41) % 360}`,
          }}
        />
      ))}
    </div>
  );
}

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [demoProfile, setDemoProfile] = useStored("profile", {
    name: "Student",
    username: "student",
    year: 1,
    skills: ["HTML", "CSS"],
    interests: ["Web Development"],
    college: "",
    private: true,
  });
  const [demoSaved, setDemoSaved] = useStored("saved", []);
  const [demoApps, setDemoApps] = useStored("apps", []);
  const [demoConnections, setDemoConnections] = useStored("friends", []);
  const [demoUpdates, setDemoUpdates] = useStored("updates", []);
  const [demoLikes, setDemoLikes] = useStored("likes", []);
  const [demoProgress, setDemoProgress] = useStored("progress", []);
  const [theme, setTheme] = useStored("theme", "dark");
  const [demoSession, setDemoSession] = useStored("session", false);
  const [demoNotes, setDemoNotes] = useStored("notifications", []);
  const [authUser, setAuthUser] = useState(null);
  const [authPending, setAuthPending] = useState(Boolean(supabase));
  const [authInitError, setAuthInitError] = useState("");
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [workspace, setWorkspace] = useState(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState("");
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState("");
  const [year, setYear] = useState("");
  const [sort, setSort] = useState("match");
  const [list, setList] = useState(false);
  const [menu, setMenu] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [panel, setPanel] = useState(false);
  const [command, setCommand] = useState(false);
  const [share, setShare] = useState(null);
  const [path, setPath] = useState(fields[0]);
  const [chat, setChat] = useState([]);
  const [message, setMessage] = useState("");
  const [typing, setTyping] = useState(false);
  const [post, setPost] = useState("");
  const [celebrate, setCelebrate] = useState(false);
  const workspaceRequest = useRef(0);
  const authEventSeen = useRef(false);
  const applicationNoteTimers = useRef(new Map());
  const answerTimers = useRef(new Map());
  const pendingAnswers = useRef(new Set());
  const chatSequence = useRef(0);
  const celebrationTimer = useRef(null);
  const activeProfile = authUser
    ? workspace?.profile ?? {
        name: "Student",
        username: "student",
        year: 1,
        skills: [],
        interests: [],
        college: "",
        private: true,
      }
    : demoProfile;
  const profile = activeProfile;
  const saved = authUser ? workspace?.saved ?? [] : demoSaved;
  const apps = authUser ? workspace?.apps ?? [] : demoApps;
  const connections = authUser ? workspace?.connections ?? [] : demoConnections;
  const friendsList = authUser ? workspace?.friends ?? [] : friends;
  const updates = authUser ? workspace?.updates ?? [] : demoUpdates;
  const likes = authUser ? workspace?.likes ?? [] : demoLikes;
  const progress = authUser ? workspace?.progress ?? [] : demoProgress;
  const notes = authUser ? workspace?.notifications ?? [] : demoNotes;
  const roleList = authUser ? workspace?.internships ?? [] : internships;
  const incomingRequests = authUser ? workspace?.incomingRequests ?? [] : [];
  const outgoingRequests = authUser ? workspace?.outgoingRequests ?? [] : [];
  const savedIds = useMemo(() => new Set(saved), [saved]);
  const trackedIds = useRef(new Set(apps.map((application) => application.id)));

  useEffect(() => {
    if (!supabase) {
      setAuthPending(false);
      return undefined;
    }

    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event !== "INITIAL_SESSION") authEventSeen.current = true;
      if (event === "PASSWORD_RECOVERY") setPasswordRecovery(true);
      if (event === "SIGNED_OUT") setPasswordRecovery(false);
      setAuthUser(session?.user ?? null);
      if (session) setAuthInitError("");
      if (!session) {
        setWorkspace(null);
        setWorkspaceError("");
      }
      setAuthPending(false);
    });

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setAuthInitError(error.message);
          console.error("Unable to restore the Supabase session.", error);
        } else if (!authEventSeen.current) {
          setAuthUser(data.session?.user ?? null);
        }
        setAuthPending(false);
      })
      .catch((error) => {
        if (!active) return;
        setAuthInitError(error?.message || "Unable to restore the Supabase session.");
        console.error("Unable to restore the Supabase session.", error);
        setAuthPending(false);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const closeOverlays = useCallback(() => {
    setCommand(false);
    setPanel(false);
    setShare(null);
    setMenu(false);
  }, []);

  useEffect(() => {
    closeOverlays();
  }, [closeOverlays, location.key]);

  useEffect(() => {
    trackedIds.current = new Set(apps.map((application) => application.id));
  }, [apps]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommand((open) => !open);
      }
      if (event.key === "Escape") {
        closeOverlays();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeOverlays]);

  useEffect(
    () => () => {
      answerTimers.current.forEach((timer) => window.clearTimeout(timer));
      answerTimers.current.clear();
      pendingAnswers.current.clear();
      applicationNoteTimers.current.forEach((timer) => window.clearTimeout(timer));
      applicationNoteTimers.current.clear();
      window.clearTimeout(celebrationTimer.current);
    },
    [],
  );

  const reloadWorkspace = useCallback(async ({ silent = false } = {}) => {
    if (!authUser) return false;
    const requestId = ++workspaceRequest.current;
    if (!silent) {
      setWorkspaceLoading(true);
      setWorkspaceError("");
    }
    try {
      const nextWorkspace = await loadWorkspace(authUser.id);
      if (requestId === workspaceRequest.current) setWorkspace(nextWorkspace);
      return true;
    } catch (error) {
      if (requestId === workspaceRequest.current) {
        if (!silent) setWorkspaceError(error?.message || "Your account data could not be loaded.");
        console.error("Unable to load Supabase workspace.", error);
        toast.error("Unable to load your account data", {
          description: error?.message || "Please check your connection and database setup.",
        });
      }
      return false;
    } finally {
      if (!silent && requestId === workspaceRequest.current) setWorkspaceLoading(false);
    }
  }, [authUser?.id]);

  useEffect(() => {
    if (!authUser) {
      workspaceRequest.current += 1;
      setWorkspace(null);
      setWorkspaceLoading(false);
      setWorkspaceError("");
      return undefined;
    }
    reloadWorkspace();
    return () => {
      workspaceRequest.current += 1;
    };
  }, [authUser?.id, reloadWorkspace]);

  const reportFailure = useCallback((action, error) => {
    console.error(`Unable to ${action}.`, error);
    toast.error(`Unable to ${action}`, {
      description: error?.message || "Please try again.",
    });
  }, []);

  const notify = useCallback((text) => {
    toast.success(text);
    if (!authUser) {
      setDemoNotes((items) => [{ id: Date.now(), text, read: false }, ...items]);
    }
  }, [authUser, setDemoNotes]);

  const save = useCallback(async (id) => {
    const wasSaved = saved.includes(id);
    if (authUser) {
      try {
        await saveInternship(authUser.id, id, !wasSaved);
        setWorkspace((current) => current && ({
          ...current,
          saved: wasSaved
            ? current.saved.filter((item) => item !== id)
            : [...current.saved, id],
        }));
        toast.success(wasSaved ? "Bookmark removed" : "Role saved");
      } catch (error) {
        reportFailure("update your saved roles", error);
      }
      return;
    }
    setDemoSaved((items) =>
      wasSaved ? items.filter((item) => item !== id) : [...items, id],
    );
    toast(wasSaved ? "Bookmark removed" : "Role saved");
  }, [authUser, reportFailure, saved, setDemoSaved]);

  const track = useCallback(async (id) => {
    if (trackedIds.current.has(id) || apps.some((application) => application.id === id)) {
      toast("Already tracked");
      return;
    }
    trackedIds.current.add(id);
    if (authUser) {
      try {
        const application = await trackApplication(authUser.id, id);
        setWorkspace((current) => current && ({
          ...current,
          apps: [{
            id,
            applicationId: application.id,
            status: application.status,
            date: application.applied_at,
            notes: application.notes,
          }, ...current.apps],
        }));
        toast.success("Application added");
        await reloadWorkspace({ silent: true });
      } catch (error) {
        trackedIds.current.delete(id);
        reportFailure("add this application", error);
      }
      return;
    }
    setDemoApps((items) => items.some((application) => application.id === id) ? items : [
      ...items, {
        id,
        status: "Applied",
        date: new Date().toISOString().slice(0, 10),
        notes: "",
      },
    ]);
    notify("Demo application added");
  }, [apps, authUser, notify, reloadWorkspace, reportFailure, setDemoApps]);

  const changeStatus = useCallback(async (id, nextStatus) => {
    if (!statuses.includes(nextStatus)) return;
    if (authUser) {
      try {
        await updateApplication(authUser.id, id, { status: nextStatus });
        setWorkspace((current) => current && ({
          ...current,
          apps: current.apps.map((application) =>
            application.id === id ? { ...application, status: nextStatus } : application,
          ),
        }));
        toast.success(`Application moved to ${nextStatus}`);
        await reloadWorkspace({ silent: true });
      } catch (error) {
        reportFailure("update the application status", error);
        return;
      }
    } else {
      setDemoApps((items) =>
        items.map((application) =>
          application.id === id ? { ...application, status: nextStatus } : application,
        ),
      );
      notify(`Application moved to ${nextStatus}`);
    }
    if (nextStatus === "Selected") {
      setCelebrate(true);
      window.clearTimeout(celebrationTimer.current);
      celebrationTimer.current = window.setTimeout(() => setCelebrate(false), 1800);
    }
  }, [authUser, notify, reloadWorkspace, reportFailure, setDemoApps]);

  const changeNotes = useCallback((id, nextNotes) => {
    if (!authUser) {
      setDemoApps((items) => items.map((item) =>
        item.id === id ? { ...item, notes: nextNotes } : item,
      ));
      return;
    }
    setWorkspace((current) => current && ({
      ...current,
      apps: current.apps.map((item) => item.id === id ? { ...item, notes: nextNotes } : item),
    }));
    const priorTimer = applicationNoteTimers.current.get(id);
    if (priorTimer) window.clearTimeout(priorTimer);
    const timer = window.setTimeout(async () => {
      try {
        await updateApplication(authUser.id, id, { notes: nextNotes });
      } catch (error) {
        reportFailure("save your application notes", error);
      } finally {
        applicationNoteTimers.current.delete(id);
      }
    }, 500);
    applicationNoteTimers.current.set(id, timer);
  }, [authUser, reportFailure, setDemoApps]);

  const removeApplication = useCallback(async (id) => {
    if (!authUser) {
      setDemoApps((items) => items.filter((item) => item.id !== id));
      return;
    }
    try {
      await deleteApplication(authUser.id, id);
      const timer = applicationNoteTimers.current.get(id);
      if (timer) window.clearTimeout(timer);
      applicationNoteTimers.current.delete(id);
      setWorkspace((current) => current && ({
        ...current,
        apps: current.apps.filter((item) => item.id !== id),
      }));
      toast.success("Application removed");
    } catch (error) {
      reportFailure("remove the application", error);
    }
  }, [authUser, reportFailure, setDemoApps]);

  const enter = useCallback(() => {
    setDemoSession(true);
    navigate("/app");
  }, [navigate, setDemoSession]);

  const signIn = useCallback(async ({ email, password }) => {
    if (!supabase) throw new Error("Supabase is not configured. Add the project URL and publishable key.");
    setDemoSession(false);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (!data.session) throw new Error("Sign-in did not create an active session.");
    setAuthUser(data.user);
    setDemoSession(false);
    setAuthInitError("");
    navigate("/app");
  }, [navigate, setDemoSession]);

  const signUp = useCallback(async ({ name, email, password }) => {
    if (!supabase) throw new Error("Supabase is not configured. Add the project URL and publishable key.");
    setDemoSession(false);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name.trim() },
        emailRedirectTo: `${window.location.origin}/app`,
      },
    });
    if (error) throw error;
    if (data.session) {
      setAuthUser(data.user);
      setDemoSession(false);
      navigate("/app");
      return;
    }
    return { message: "Check your email for a verification link before signing in." };
  }, [navigate, setDemoSession]);

  const requestPasswordReset = useCallback(async ({ email }) => {
    if (!supabase) throw new Error("Supabase is not configured. Add the project URL and publishable key.");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password?mode=update`,
    });
    if (error) throw error;
    return { message: "If an account exists for that address, a password reset link is on its way." };
  }, []);

  const updatePassword = useCallback(async ({ password }) => {
    if (!supabase) throw new Error("Supabase is not configured. Add the project URL and publishable key.");
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    setPasswordRecovery(false);
    navigate("/app");
  }, [navigate]);

  const logOut = useCallback(async () => {
    if (authUser && supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        reportFailure("log out", error);
        return;
      }
      setDemoSession(false);
    } else {
      setDemoSession(false);
    }
    navigate("/");
  }, [authUser, navigate, reportFailure, setDemoSession]);

  const saveProfile = useCallback(async (nextProfile) => {
    if (authUser) {
      try {
        await updateStudentProfile(authUser.id, nextProfile);
        setWorkspace((current) => current && ({
          ...current,
          profile: { ...current.profile, ...nextProfile },
        }));
        toast.success("Profile saved");
      } catch (error) {
        reportFailure("save your profile", error);
        throw error;
      }
      return;
    }
    setDemoProfile(nextProfile);
    notify("Profile saved");
  }, [authUser, notify, reportFailure, setDemoProfile]);

  const updateProfilePrivacy = useCallback(async (isPrivate) => {
    if (!authUser) {
      setDemoProfile((current) => ({ ...current, private: isPrivate }));
      return;
    }
    try {
      await updatePrivacySettings(authUser.id, { profile_visible: !isPrivate });
      setWorkspace((current) => current && ({
        ...current,
        privacy: { ...current.privacy, profile_visible: !isPrivate },
        profile: { ...current.profile, private: isPrivate },
      }));
      toast.success("Privacy preference saved");
    } catch (error) {
      reportFailure("save your privacy preference", error);
    }
  }, [authUser, reportFailure, setDemoProfile]);

  const toggleProgress = useCallback(async (careerPath, skill) => {
    const value = careerPath + skill;
    const completed = !progress.includes(value);
    if (!authUser) {
      setDemoProgress((items) => completed
        ? [...items, value]
        : items.filter((item) => item !== value),
      );
      return;
    }
    try {
      await toggleRoadmapProgress(authUser.id, careerPath, skill, completed);
      setWorkspace((current) => current && ({
        ...current,
        progress: completed
          ? [...current.progress, value]
          : current.progress.filter((item) => item !== value),
      }));
    } catch (error) {
      reportFailure("save roadmap progress", error);
    }
  }, [authUser, progress, reportFailure, setDemoProgress]);

  const connectFriend = useCallback(async (friendId) => {
    if (!authUser) {
      const connected = connections.includes(friendId);
      setDemoConnections((items) => connected
        ? items.filter((id) => id !== friendId)
        : [...items, friendId],
      );
      notify(connected ? "Connection removed" : "Demo friend added");
      return;
    }
    try {
      if (connections.includes(friendId)) {
        await removeFriend(friendId);
        toast.success("Connection removed");
      } else {
        const incoming = incomingRequests.find((request) => request.from_user_id === friendId);
        const outgoing = outgoingRequests.find((request) => request.to_user_id === friendId);
        if (incoming) {
          await answerFriendRequest(incoming.id, true);
          toast.success("Friend request accepted");
        } else if (outgoing) {
          await cancelFriendRequest(outgoing.id);
          toast.success("Friend request cancelled");
        } else {
          await sendFriendRequest(authUser.id, friendId);
          toast.success("Friend request sent");
        }
      }
      await reloadWorkspace({ silent: true });
    } catch (error) {
      reportFailure("update your Career Circle connection", error);
    }
  }, [authUser, connections, incomingRequests, notify, outgoingRequests, reloadWorkspace, reportFailure, setDemoConnections]);

  const postActivity = useCallback(async (text) => {
    if (!authUser) {
      setDemoUpdates((items) => [{ id: Date.now(), text }, ...items]);
      notify("Career update shared");
      return true;
    }
    try {
      await createCareerActivity(authUser.id, text);
      await reloadWorkspace({ silent: true });
      toast.success("Career update shared");
      return true;
    } catch (error) {
      reportFailure("share your career update", error);
      return false;
    }
  }, [authUser, notify, reloadWorkspace, reportFailure, setDemoUpdates]);

  const toggleLike = useCallback(async (activityId) => {
    const shouldLike = !likes.includes(activityId);
    if (!authUser) {
      setDemoLikes((items) => shouldLike
        ? [...items, activityId]
        : items.filter((id) => id !== activityId),
      );
      return;
    }
    try {
      await toggleActivityLike(authUser.id, activityId, shouldLike);
      setWorkspace((current) => current && ({
        ...current,
        likes: shouldLike
          ? [...current.likes, activityId]
          : current.likes.filter((id) => id !== activityId),
      }));
      await reloadWorkspace({ silent: true });
    } catch (error) {
      reportFailure("update your reaction", error);
    }
  }, [authUser, likes, reloadWorkspace, reportFailure, setDemoLikes]);

  const sendRoleShare = useCallback(async (friendId) => {
    if (!share) return;
    if (!authUser) {
      const recipient = friendsList.find((friend) => friend.id === friendId);
      notify(`Demo role shared with ${recipient?.name ?? "your friend"}`);
      setShare(null);
      return;
    }
    try {
      await shareInternship(authUser.id, friendId, share.id);
      await reloadWorkspace({ silent: true });
      toast.success("Internship shared");
      setShare(null);
    } catch (error) {
      reportFailure("share this internship", error);
    }
  }, [authUser, friendsList, notify, reloadWorkspace, reportFailure, share]);

  const markAllNotificationsRead = useCallback(async () => {
    if (!authUser) {
      setDemoNotes((items) => items.map((item) => ({ ...item, read: true })));
      return;
    }
    try {
      await markNotificationsRead(authUser.id);
      setWorkspace((current) => current && ({
        ...current,
        notifications: current.notifications.map((item) => ({ ...item, read: true })),
      }));
    } catch (error) {
      reportFailure("mark notifications as read", error);
    }
  }, [authUser, reportFailure, setDemoNotes]);

  const removeNotification = useCallback(async (notificationId) => {
    if (!authUser) {
      setDemoNotes((items) => items.filter((item) => item.id !== notificationId));
      return;
    }
    try {
      await dismissNotification(authUser.id, notificationId);
      setWorkspace((current) => current && ({
        ...current,
        notifications: current.notifications.filter((item) => item.id !== notificationId),
      }));
    } catch (error) {
      reportFailure("dismiss the notification", error);
    }
  }, [authUser, reportFailure, setDemoNotes]);

  const ask = useCallback((question) => {
    const text = question.trim();
    if (!text) return;
    const eligibleRoles = roleList.filter((role) =>
      role.eligible_years.includes(Number(profile.year)),
    );
    const relevantRoles = text.toLowerCase().includes("remote")
      ? eligibleRoles.filter((role) => role.mode === "Remote")
      : eligibleRoles;
    relevantRoles.sort(
      (a, b) =>
        match(b, profile.skills).percent - match(a, profile.skills).percent,
    );
    const bestRole = relevantRoles[0];
    const response = bestRole
      ? `Based on your ${authUser ? "profile" : "demo profile"}, explore ${relevantRoles
          .slice(0, 3)
          .map(
            (role) =>
              `${role.title} (${match(role, profile.skills).percent}% skill match)`,
          )
          .join(", ")}. Suggested skills: ${match(bestRole, profile.skills).missing.join(", ") || "keep building your portfolio"}. Eligibility is separate from skill match.`
      : `I couldn't find a matching ${authUser ? "role" : "demo role"} for that filter. Try asking about all internships or update your profile year.`;
    const turnId = ++chatSequence.current;
    pendingAnswers.current.add(turnId);
    setTyping(true);
    setChat((items) => [...items, { id: turnId, q: text, a: "" }]);
    const timer = window.setTimeout(() => {
      setChat((items) =>
        items.map((item) => item.id === turnId ? { ...item, a: response } : item),
      );
      answerTimers.current.delete(turnId);
      pendingAnswers.current.delete(turnId);
      setTyping(pendingAnswers.current.size > 0);
    }, 750);
    answerTimers.current.set(turnId, timer);
    setMessage("");
  }, [authUser, profile.skills, profile.year, roleList]);

  const clearChat = useCallback(() => {
    answerTimers.current.forEach((timer) => window.clearTimeout(timer));
    answerTimers.current.clear();
    pendingAnswers.current.clear();
    setTyping(false);
    setChat([]);
  }, []);

  const isAppRoute = location.pathname.startsWith("/app");
  if (isAppRoute && authPending) return <PageLoading />;
  if (isAppRoute && !authUser && (!demoSession || authInitError)) {
    return <Navigate to="/login" replace />;
  }

  if (!isAppRoute) {
    const authMode = location.pathname === "/signup"
      ? "signup"
      : location.pathname === "/reset-password"
        ? "reset"
        : location.pathname === "/login"
          ? "login"
          : null;
    return (
      <div className="public-shell">
        <AmbientScene />
        <header className="site-nav">
          <Link to="/" className="brand"><Compass /> InternPilot <span>AI</span></Link>
          <nav aria-label="Main navigation">
            <a href="#features">Platform</a><a href="#how-it-works">How it works</a>
          </nav>
          <div className="nav-actions">
            <Link to="/login" className="login-link">Log in</Link>
            <button className="primary" onClick={enter}>Launch demo <ArrowUpRight size={16} /></button>
          </div>
        </header>
        {authMode ? (
          <AuthPage
            mode={authMode}
            configured={isSupabaseConfigured}
            recovery={passwordRecovery || new URLSearchParams(location.search).get("mode") === "update"}
            initialError={authInitError}
            onSignIn={signIn}
            onSignUp={signUp}
            onRequestReset={requestPasswordReset}
            onUpdatePassword={updatePassword}
          />
        ) : (
          <main className="landing">
            <section className="hero">
              <div className="hero-copy">
                <span className="hero-pill"><i /> BUILT FOR YOUR NEXT CHAPTER</span>
                <h1>Your ambition,<br /><span className="gradient-text">in orbit.</span></h1>
                <p>Discover internships, make your skills visible, and find your people. Your next chapter starts with one small step.</p>
                <div className="hero-actions">
                  <button className="primary" onClick={() => { setDemoSession(true); navigate("/app/find"); }}>
                    Explore internships <ArrowUpRight size={17} />
                  </button>
                  <button className="secondary-cta" onClick={enter}>Take a quick tour <ArrowUpRight size={17} /></button>
                </div>
                <div className="social-proof"><div className="avatar-stack"><span>A</span><span>M</span><span>I</span><span>+</span></div><p>Make progress, together.</p></div>
              </div>
              <div className="hero-visual">
                <div className="orbit orbit-large" /><div className="orbit orbit-small" />
                <div className="dashboard-preview glass-panel">
                  <div className="preview-top"><span><i /><i /><i /></span><small>YOUR CAREER DASHBOARD</small><span className="preview-spark"><Sparkles size={15} /></span></div>
                  <div className="preview-welcome"><small>MONDAY, YOUR NEXT CHAPTER</small><h3>Good things are<br />in motion.</h3></div>
                  <div className="preview-metrics"><div><small>SKILL MATCH</small><b>92<span>%</span></b><div className="mini-bar"><i /></div></div><div><small>OPPORTUNITIES</small><b>24</b><span className="metric-note">curated for you</span></div></div>
                  <div className="preview-opportunity"><div className="preview-company">N</div><div><b>Product Design Intern</b><small>Northstar Labs · Remote</small></div><span className="preview-match">92%</span></div>
                </div>
                <div className="float-card float-card-top glass-panel"><span className="float-icon"><Check size={17} /></span><div><b>Application updated</b><small>You're making progress</small></div></div>
                <div className="float-card float-card-bottom glass-panel"><span className="float-avatar">M</span><div><b>Meera joined your circle</b><small>Shared interest · AI</small></div><span className="online-dot" /></div>
              </div>
              <a className="scroll-cue" href="#features"><span /> SCROLL TO EXPLORE</a>
            </section>
            <section id="features" className="feature-section">
              <Reveal className="section-heading"><span className="eyebrow">A BETTER WAY FORWARD</span><h2>Build momentum.<br /><span className="gradient-text">Not just a resume.</span></h2><p>Everything you need to explore, grow, and get ready for what’s next.</p></Reveal>
              <div className="feature-grid">
                {[
                  ["01", "Find your fit", "Discover early-career opportunities matched to your skills and interests.", Search],
                  ["02", "See your progress", "Keep applications, next steps, and small wins in one calm workspace.", Columns3],
                  ["03", "Grow together", "Connect with peers sharing your interests and career direction.", Users],
                  ["04", "Learn with intention", "Turn skill gaps into a clear, personalized learning roadmap.", MapIcon],
                ].map(([number, title, description, Icon]) => (
                  <Reveal className="feature-card card" key={number}>
                    <div className="feature-card-top"><span>{number}</span><Icon size={20} /></div><h3>{title}</h3><p>{description}</p><span className="feature-arrow"><ArrowUpRight size={16} /></span>
                  </Reveal>
                ))}
              </div>
            </section>
            <section id="how-it-works" className="closing-cta">
              <Reveal className="closing-card glass-panel"><span className="eyebrow">YOUR JOURNEY STARTS HERE</span><h2>One small step<br />can change your <span className="gradient-text">trajectory.</span></h2><button className="primary" onClick={enter}>Open your workspace <ArrowUpRight size={17} /></button><p>Demo data only · No account required</p></Reveal>
            </section>
            <footer className="site-footer"><Link to="/" className="brand"><Compass /> InternPilot <span>AI</span></Link><p>University project · Fictional demo listings · No guarantee of selection.</p><span>Discover. Connect. Grow.</span></footer>
          </main>
        )}
      </div>
    );
  }

  return (
    <div className="shell">
      {menu && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setMenu(false)} />}
      <aside className={`${menu ? "open" : ""} ${collapsed ? "sidebar-collapsed" : ""}`} style={{ width: collapsed ? 78 : 248 }}>
        <Link className="brand" to="/app"><Compass /><span>InternPilot <b>AI</b></span></Link>
        <small className="workspace-label">WORKSPACE <span>/</span> {authUser ? "ACCOUNT" : "DEMO"}</small>
        <nav className="side-nav" aria-label="Workspace navigation">
          {nav.map(([title, route, Icon]) => (
            <Link key={route} className={location.pathname === route ? "selected" : ""} to={route} onClick={() => setMenu(false)}>
              <Icon size={18} /><span>{title}</span>{location.pathname === route && <i className="nav-active-indicator" />}
            </Link>
          ))}
        </nav>
        <div className="sidebar-profile"><span className="avatar">{profile.name[0] || "S"}</span><div><b>{profile.name}</b><small>{authUser?.email ?? "Student workspace"}</small></div><ChevronDown size={15} /></div>
        <div className="sidebottom"><span className="status-pulse" /> Your next chapter is in motion</div>
      </aside>
      <main className="app-main">
        <header className="app-header">
          <button className="icon-button mobile-menu" aria-label="Toggle navigation" onClick={() => { if (window.matchMedia("(max-width: 850px)").matches) { setCollapsed(false); setMenu((open) => !open); } else setCollapsed((value) => !value); }}><Menu size={19} /></button>
          <button className="command-trigger" onClick={() => setCommand(true)}><Search size={16} /><span>Search anything</span><kbd>Ctrl K</kbd></button>
          <div className="spacer" />
          <button className="icon-button theme-toggle" aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button>
          <button className="icon-button notification-button" aria-label={`Notifications, ${notes.filter((item) => !item.read).length} unread`} onClick={() => setPanel(true)}><Bell size={18} />{notes.some((item) => !item.read) && <i className="notification-dot" />}</button>
          <Link to="/app/profile" className="avatar header-avatar" aria-label="Open profile">{profile.name[0] || "S"}</Link>
        </header>
        <div className="content">
          {authUser && (!workspace || workspaceLoading) ? (
            <PageLoading />
          ) : authUser && workspaceError ? (
            <div className="empty-state card" role="alert">
              <h1>Account data unavailable</h1>
              <p>{workspaceError}</p>
              <button className="primary" onClick={() => reloadWorkspace()}>Retry loading account</button>
            </div>
          ) : (
          <Routes>
                <Route path="/app" element={
                  <>
                    <section className="welcome card">
                      <div><span className="eyebrow">YOUR CAREER COMMAND CENTER</span><h1>Welcome, {profile.name}.</h1><p>Small steps today. Big opportunities tomorrow.</p><Link className="primary" to="/app/find">Discover opportunities <ArrowUpRight size={16} /></Link></div>
                      <div className="welcome-art" aria-hidden="true"><div className="welcome-orbit"><Sparkles /></div><span /><span /></div>
                    </section>
                    <div className="stats">
                      {[["Available internships", roleList.length, "curated opportunities"], ["Saved roles", saved.length, "in your shortlist"], ["Applications", apps.length, "steps in motion"], ["Interviews", apps.filter((item) => item.status === "Interviewing").length, "upcoming conversations"]].map(([label, value, note]) => (
                        <div className="card stat-card" key={label}>
                          <div className="between"><small>{label}</small><span className="stat-spark"><Sparkles size={15} /></span></div><h2><CountUp value={value} /></h2><span className="stat-note">{note}</span>
                        </div>
                      ))}
                    </div>
                    <div className="dashboard-grid">
                      <Reveal className="card chart-card"><div className="between"><div><span className="eyebrow">YOUR MOMENTUM</span><h2>Application overview</h2></div><span className="chart-label">THIS JOURNEY</span></div>
                        {apps.length ? <Suspense fallback={<div className="chart-skeleton skeleton" aria-label="Loading application chart" />}><ApplicationChart applications={apps} statuses={statuses} /></Suspense> : <div className="chart-empty"><div className="chart-empty-graphic"><span /><span /><span /><span /></div><p>Your progress will show up here.</p><Link to="/app/tracker">Track your first application <ArrowUpRight size={14} /></Link></div>}
                      </Reveal>
                      <Reveal className="card circle-widget"><div className="between"><div><span className="eyebrow">YOUR PEOPLE</span><h2>Career Circle</h2></div><Link to="/app/circle" className="icon-link" aria-label="Explore career circle"><ArrowUpRight size={17} /></Link></div>
                        {friendsList.slice(0, 3).map((friend, index) => <div className="friend-row" key={friend.id}><span className={`avatar friend-avatar friend-${index}`}>{friend.name[0]}</span><div><b>{friend.name}</b><small>Learning {friend.skills[0] || friend.field}</small></div><span className="interest-dot" /></div>)}
                        <Link className="text-link" to="/app/circle">Find your people <ArrowUpRight size={14} /></Link>
                      </Reveal>
                    </div>
                    <div className="section-title"><div><span className="eyebrow">A GOOD PLACE TO START</span><h2>Picked for you</h2></div><Link to="/app/find">See all opportunities <ArrowUpRight size={15} /></Link></div>
                    <div className="grid role-grid">
                      {roleList
                        .filter((role) => role.eligible_years.includes(Number(profile.year)))
                        .sort((a, b) => match(b, profile.skills).percent - match(a, profile.skills).percent)
                        .slice(0, 3)
                        .map((role) => (
                          <InternshipCard
                            key={role.id}
                            role={role}
                            profile={profile}
                            saved={savedIds}
                            onSave={save}
                            onShare={setShare}
                          />
                        ))}
                    </div>
                  </>
                } />
                <Route path="/app/find" element={
                  <Suspense fallback={<PageLoading />}>
                    <DiscoverPage
                      internships={roleList}
                      query={query} setQuery={setQuery}
                      mode={mode} setMode={setMode}
                      year={year} setYear={setYear}
                      sort={sort} setSort={setSort}
                      list={list} setList={setList}
                      profile={profile} saved={savedIds}
                      onSave={save} onShare={setShare}
                    />
                  </Suspense>
                } />
                <Route path="/app/saved" element={
                  <Suspense fallback={<PageLoading />}>
                    <DiscoverPage
                      onlySaved
                      internships={roleList}
                      query={query} setQuery={setQuery}
                      mode={mode} setMode={setMode}
                      year={year} setYear={setYear}
                      sort={sort} setSort={setSort}
                      list={list} setList={setList}
                      profile={profile} saved={savedIds}
                      onSave={save} onShare={setShare}
                    />
                  </Suspense>
                } />
                <Route path="/app/role/:id" element={
                  <Suspense fallback={<PageLoading />}>
                    <RoleDetails internships={roleList} profile={profile} onSave={save} onTrack={track} onShare={setShare} />
                  </Suspense>
                } />
                <Route path="/app/tracker" element={
                  <Suspense fallback={<PageLoading />}>
                    <ApplicationTrackerPage
                      apps={apps}
                      internships={roleList}
                      isDemo={!authUser}
                      onNotesChange={changeNotes}
                      onDelete={removeApplication}
                      track={track}
                      changeStatus={changeStatus}
                    />
                  </Suspense>
                } />
                <Route path="/app/circle" element={
                  <Suspense fallback={<PageLoading />}>
                    <CareerCirclePage
                      query={query} setQuery={setQuery}
                      profile={profile}
                      friends={friendsList}
                      isDemo={!authUser}
                      connections={connections}
                      incomingRequests={incomingRequests}
                      outgoingRequests={outgoingRequests}
                      onConnect={connectFriend}
                      updates={updates}
                      likes={likes}
                      onToggleLike={toggleLike}
                      post={post} setPost={setPost}
                      onPost={postActivity}
                    />
                  </Suspense>
                } />
                <Route path="/app/assistant" element={
                  <Suspense fallback={<PageLoading />}>
                    <CareerAssistantPage
                      chat={chat} typing={typing} onAsk={ask}
                      message={message} setMessage={setMessage}
                      onClear={clearChat}
                    />
                  </Suspense>
                } />
                <Route path="/app/roadmap" element={
                  <>
                    <div className="page-heading"><span className="eyebrow">SMALL STEPS, REAL MOMENTUM</span><h1>Skill roadmap</h1><p>Build a practical foundation for the path you want to explore.</p></div>
                    <label className="roadmap-select">Choose a career path<select value={path} onChange={(event) => setPath(event.target.value)}>{fields.map((field) => <option key={field}>{field}</option>)}</select></label>
                    <div className="card roadmap-card">
                      <span className="eyebrow">YOUR LEARNING PATH</span><h2>{path}</h2>
                      <div className="roadmap-list">
                        {[...skillsets[fields.indexOf(path)], "Build a portfolio project"].map((skill, index) => (
                          <label className="roadmap-step" key={skill}>
                            <input type="checkbox" checked={progress.includes(path + skill)} onChange={() => toggleProgress(path, skill)} />
                            <span className="step-number">{progress.includes(path + skill) ? <Check size={14} /> : `0${index + 1}`}</span>
                            <span>{skill}</span><small>{progress.includes(path + skill) ? "Complete" : "In your path"}</small>
                          </label>
                        ))}
                      </div>
                      <div className="between"><small>PATH PROGRESS</small><small>{Math.min(progress.filter((item) => item.startsWith(path)).length, 4)} / 4 complete</small></div>
                      <div className="progress-track"><span style={{ width: `${Math.min(progress.filter((item) => item.startsWith(path)).length, 4) * 25}%` }} /></div>
                    </div>
                  </>
                } />
                <Route path="/app/profile" element={<ProfilePage profile={profile} onSave={saveProfile} />} />
                <Route path="/app/settings" element={
                  <>
                    <div className="page-heading"><span className="eyebrow">YOUR WORKSPACE, YOUR WAY</span><h1>Settings</h1><p>Manage your account and workspace preferences.</p></div>
                    <section className="card settings-card">
                      <div className="setting-row"><div><b>Appearance</b><small>Switch between the dark and light workspace.</small></div><button onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? <><Sun size={16} /> Light theme</> : <><Moon size={16} /> Dark theme</>}</button></div>
                      <div className="setting-row"><div><b>Profile privacy</b><small>{authUser ? "Control whether other students can discover your profile." : "Demo preference only; no profile is shared externally."}</small></div><label className="switch"><input type="checkbox" checked={profile.private} onChange={(event) => updateProfilePrivacy(event.target.checked)} /><span /></label></div>
                      {authUser && <div className="setting-row"><div><b>Signed in</b><small>{authUser.email} · {authUser.email_confirmed_at ? "Email verified" : "Email verification pending"}</small></div><button onClick={logOut}>Log out</button></div>}
                      {!authUser && <div className="setting-row"><div><b>Demo session</b><small>End this session on the current device.</small></div><button onClick={logOut}>Log out</button></div>}
                      {!authUser && <div className="setting-row"><div><b>Reset demo data</b><small>Clear saved roles, profile, and demo activity from this browser.</small></div><button className="danger-button" onClick={() => { if (confirm("Reset all demo data?")) { Object.keys(localStorage).filter((key) => key.startsWith("ip-")).forEach((key) => localStorage.removeItem(key)); window.location.href = "/"; } }}>Reset demo</button></div>}
                    </section>
                  </>
                } />
                <Route path="*" element={<div className="empty-state card"><h1>404 — Page not found</h1><Link to="/app">Back to overview</Link></div>} />
          </Routes>
          )}
        </div>
      </main>
      <button className="floating-assistant primary" onClick={() => navigate("/app/assistant")} aria-label="Open AI career assistant"><span className="floating-glow" /><Sparkles size={18} /><span>Ask AI</span></button>
      {panel && (
        <div className="overlay" onClick={() => setPanel(false)}>
          <div className="card modal" role="dialog" aria-modal="true" aria-labelledby="notification-title" onClick={(event) => event.stopPropagation()}>
            <div className="between">
              <h2 id="notification-title">Notifications</h2>
              <button className="icon-button" aria-label="Close notifications" onClick={() => setPanel(false)}><X size={18} /></button>
            </div>
            <button onClick={markAllNotificationsRead}>Mark all read</button>
            {notes.length
              ? notes.map((item) => <p className="notification-row" key={item.id}>{item.text}<button aria-label="Dismiss notification" onClick={() => removeNotification(item.id)}>×</button></p>)
              : <p>You’re all caught up.</p>}
          </div>
        </div>
      )}
      {command && (
        <div className="overlay" onClick={() => setCommand(false)}>
          <div className="card modal command-modal" role="dialog" aria-modal="true" aria-labelledby="command-title" onClick={(event) => event.stopPropagation()}>
            <div className="command-search">
              <Search size={18} />
              <h2 id="command-title">Quick navigation</h2>
              <button className="icon-button" aria-label="Close navigation" onClick={() => setCommand(false)}><X size={17} /></button>
            </div>
            {nav.map(([title, route, Icon]) => <Link className="command-link" key={route} to={route} onClick={closeOverlays}><Icon size={17} />{title}<ArrowUpRight size={14} /></Link>)}
          </div>
        </div>
      )}
      {share && (
        <div className="overlay" onClick={() => setShare(null)}>
          <div className="card modal" role="dialog" aria-modal="true" aria-labelledby="share-title" onClick={(event) => event.stopPropagation()}>
            <div className="between">
              <h2 id="share-title">Share {share.title}</h2>
              <button className="icon-button" aria-label="Close share dialog" onClick={() => setShare(null)}><X size={18} /></button>
            </div>
            {friendsList.filter((friend) => connections.includes(friend.id)).map((friend) => <p key={friend.id}><button onClick={() => sendRoleShare(friend.id)}>{friend.name}</button></p>)}
            {!connections.length && <p>{authUser ? "Connect with a student before sharing an internship." : "Add a demo friend first."}</p>}
            <button onClick={() => setShare(null)}>Close</button>
          </div>
        </div>
      )}
      {celebrate && <Confetti />}
      <Toaster position="top-right" richColors closeButton toastOptions={{ className: "premium-toast" }} />
    </div>
  );
}

export default App;
