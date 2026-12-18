import { summarise, attemptPayload, addRetry } from "./review.js";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutGrid,
  History,
  CircleHelp,
  X,
  ChevronDown,
  CodeXml,
  Upload,
  GraduationCap,
  BriefcaseBusiness,
  ScanLine,
  Settings2,
  ArrowRight,
  Copy,
  Trash2,
  Maximize2,
  Minimize2,
  Check,
  LoaderCircle,
  FileCode2,
  Plus,
  Clock3,
  ArrowLeft,
  ChevronRight,
  Sparkles,
  Shuffle,
  ShieldCheck,
  RotateCcw,
  Lightbulb,
  SkipForward,
  Download,
} from "lucide-react";
import Editor from "./Editor.jsx";
import Wave from "./Wave.jsx";
import * as db from "./db.js";
import {
  examples,
  checkout,
  modes,
  languages,
  languageOf,
  descriptions,
} from "./samples.js";
import "./style.css";
const icons = [GraduationCap, BriefcaseBusiness, ScanLine];
const levels = {
  strong: "Strong",
  partial: "Partial",
  revise: "Needs revision",
  skip: "Unassessed",
};
const date = (n) =>
  new Date(n).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
const range = (q) =>
  q.start === q.end ? "Line " + q.start : "Lines " + q.start + "–" + q.end;
const fileShape = (s) => ({ lang: s.lang, code: s.code, name: s.name });
const Git = ({ size = 17 }) => (
  <svg
    role="img"
    aria-label="GitHub"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
  >
    <path d="M12 .7a11.6 11.6 0 0 0-3.7 22.6c.6.1.8-.2.8-.6V20c-3.4.7-4.1-1.4-4.1-1.4-.55-1.4-1.35-1.8-1.35-1.8-1.1-.75.08-.74.08-.74 1.2.09 1.85 1.25 1.85 1.25 1.1 1.9 2.83 1.34 3.52 1 .1-.78.42-1.33.77-1.63-2.68-.3-5.5-1.34-5.5-5.96 0-1.32.47-2.4 1.25-3.25-.12-.3-.54-1.53.12-3.2 0 0 1.02-.33 3.34 1.24a11.8 11.8 0 0 1 6.05 0c2.32-1.57 3.33-1.24 3.33-1.24.67 1.67.25 2.9.13 3.2.78.85 1.24 1.93 1.24 3.25 0 4.63-2.82 5.65-5.51 5.95.43.38.82 1.11.82 2.26v3.77c0 .4.2.7.83.58A11.6 11.6 0 0 0 12 .7" />
  </svg>
);
function Icon({ label, children, ...props }) {
  return (
    <button
      className="icon"
      type="button"
      title={label}
      aria-label={label}
      {...props}
    >
      {children}
    </button>
  );
}
function Modal({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-label={title}
    >
      <section>
        <div className="row between">
          <h2>{title}</h2>
          <Icon label="Close" onClick={close}>
            <X />
          </Icon>
        </div>
        {children}
      </section>
    </dialog>
  );
}
function Select({ label, items, value, change, children }) {
  const [show, toggle] = useState(false),
    ref = useRef();
  useEffect(() => {
    const close = (e) => {
      if (!ref.current.contains(e.target) || e.key === "Escape") toggle(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  return (
    <div className="select" ref={ref}>
      <button
        aria-label={label}
        aria-expanded={show}
        onClick={() => toggle(!show)}
      >
        {children}
        <ChevronDown size={14} />
      </button>
      {show && (
        <div className="options">
          {items.map((item) => (
            <button
              key={item}
              onClick={() => {
                change(item);
                toggle(false);
              }}
            >
              {item}
              {value === item && <Check size={15} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
async function post(name, data) {
  const res = await fetch("/api/" + name, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(39000),
  });
  const json = await res
    .json()
    .catch(() => ({ error: "The service is unavailable. Please retry." }));
  if (!res.ok || json.error)
    throw Object.assign(new Error(json.error || "Please try again."), {
      status: res.status,
    });
  return json;
}
function ImportPR({ close, load }) {
  const [url, set] = useState(""),
    [files, list] = useState([]),
    [busy, wait] = useState(false),
    [err, error] = useState("");
  async function submit(e) {
    e.preventDefault();
    wait(true);
    error("");
    try {
      list((await post("pull", { url })).files);
    } catch (e) {
      error(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <Modal title="Import a public pull request" close={close}>
      <p>
        Choose a file from a small public PR to practise on its changed lines.
        We include the surrounding context and omit deleted lines.
      </p>
      <form onSubmit={submit}>
        <input
          required
          type="url"
          value={url}
          onChange={(e) => {
            set(e.target.value);
            list([]);
          }}
          placeholder="https://github.com/owner/repo/pull/123"
          aria-label="Pull request URL"
        />
        <button className="primary" disabled={busy}>
          {busy ? "Fetching changes…" : "Find changed files"}
          <ArrowRight />
        </button>
      </form>
      {err && <div className="problem">{err}</div>}
      {files.map((f) => (
        <button
          className="file"
          key={f.name}
          onClick={() => {
            load({ ...f, lang: languageOf(f.name) });
            close();
          }}
        >
          <FileCode2 />
          {f.name}
          <ChevronRight />
        </button>
      ))}
    </Modal>
  );
}
function Lang({ lang }) {
  return (
    <span className={"lang " + lang}>
      {lang === "JavaScript"
        ? "JS"
        : lang === "TypeScript"
          ? "TS"
          : lang.substring(0, 2).toUpperCase()}
    </span>
  );
}
function Source({
  source,
  set,
  notify,
  readOnly = false,
  focus = 0,
  ranges = [],
}) {
  const [big, expand] = useState(false),
    [modal, show] = useState(""),
    [copied, copy] = useState(false),
    [drag, hover] = useState(false);
  const file = useRef();
  useEffect(() => {
    function key(e) {
      if (e.key === "Escape") expand(false);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  async function upload(f) {
    if (!f) return;
    if (f.size > 50000)
      return notify("Select a text file with up to 12,000 characters.");
    const code = await f.text();
    if (code.includes("\0") || code.length > 12000 || !code.trim())
      return notify("Choose a non-empty text file under 12,000 characters.");
    set({
      code: code.replace(/\r\n?/g, "\n"),
      lang: languageOf(f.name),
      name: f.name,
    });
    show("");
  }
  const count = source.code.split("\n").length;
  return (
    <section
      className={
        "panel source " + (big ? "full " : "") + (readOnly ? "readonly" : "")
      }
      onDragOver={(e) => {
        if (!readOnly) {
          e.preventDefault();
          hover(true);
        }
      }}
      onDragLeave={() => hover(false)}
      onDrop={(e) => {
        e.preventDefault();
        hover(false);
        if (!readOnly) upload(e.dataTransfer.files[0]);
      }}
    >
      {drag && <div className="drop">Drop your code file</div>}
      {!readOnly && (
        <div className="tabs row">
          <button
            className="current"
            onClick={() => document.querySelector(".cm-content")?.focus()}
          >
            <CodeXml size={18} />
            Paste code
          </button>
          <button onClick={() => show("upload")}>
            <Upload size={16} />
            Upload file
          </button>
          <button onClick={() => show("github")}>
            <Git />
            GitHub PR
          </button>
        </div>
      )}
      <div className="filebar row between">
        <div className="filename row">
          <Lang lang={source.lang} />
          <span title={source.name}>{source.name}</span>
        </div>
        <div className="row fileactions">
          {!readOnly && (
            <>
              <Select
                label="Choose language"
                items={Object.keys(languages)}
                value={source.lang}
                change={(lang) =>
                  set({
                    ...source,
                    lang,
                    name:
                      source.name.replace(/\.[^./]+$/, "") +
                      "." +
                      languages[lang],
                  })
                }
              >
                {source.lang}
              </Select>
              <i />
            </>
          )}
          <Icon
            label="Copy code"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(source.code);
                copy(true);
                setTimeout(() => copy(false), 1600);
              } catch {
                notify("Select your code and copy it with the keyboard.");
              }
            }}
          >
            {copied ? <Check /> : <Copy />}
          </Icon>
          {!readOnly && (
            <Icon
              label="Clear code"
              onClick={() => {
                if (source.code) show("clear");
              }}
            >
              <Trash2 />
            </Icon>
          )}
          <Icon
            label={big ? "Exit fullscreen" : "Expand editor"}
            onClick={() => expand(!big)}
          >
            {big ? <Minimize2 /> : <Maximize2 />}
          </Icon>
        </div>
      </div>
      <div className="editor">
        <Editor
          source={source}
          change={
            readOnly
              ? undefined
              : (code) => {
                  if (code !== source.code)
                    set({
                      ...source,
                      code,
                      name:
                        examples.some((e) => e.name === source.name) &&
                        !examples.some((e) => e.code === code)
                          ? "snippet." + languages[source.lang]
                          : source.name,
                    });
                }
          }
          ranges={ranges}
          focus={focus}
          wrap={true}
        />
      </div>
      <div className="sourcefooter row between">
        {!readOnly ? (
          <Select
            label="Choose a sample"
            items={examples.map((s) => s.name)}
            change={(name) => set(examples.find((s) => s.name === name))}
          >
            <Shuffle size={15} />
            Load sample
          </Select>
        ) : (
          <span>{source.lang}</span>
        )}
        <span className={source.code.length > 12000 ? "warn" : ""}>
          {count} {count === 1 ? "line" : "lines"} <b>·</b>{" "}
          {source.code.length.toLocaleString("en-US")} characters
        </span>
      </div>
      {modal === "github" && <ImportPR load={set} close={() => show("")} />}
      {modal === "upload" && (
        <Modal title="Upload a code file" close={() => show("")}>
          <p>
            Drop a plain-text source file here or browse your device. Maximum
            12,000 characters. Remove credentials and private information first.
          </p>
          <button className="primary" onClick={() => file.current.click()}>
            <Upload />
            Browse files
          </button>
        </Modal>
      )}
      <input
        hidden
        type="file"
        ref={file}
        onChange={(e) => {
          upload(e.target.files[0]);
          e.target.value = "";
        }}
      />
      {modal === "clear" && (
        <Modal title="Clear the editor?" close={() => show("")}>
          <p>This clears the current code. Saved interviews are unaffected.</p>
          <button
            className="primary"
            onClick={() => {
              set({
                ...source,
                code: "",
                name: "snippet." + languages[source.lang],
              });
              show("");
            }}
          >
            Clear code
          </button>
        </Modal>
      )}
    </section>
  );
}
function Setup({ mode, choose, count, quantity, begin, busy, valid }) {
  return (
    <section className="panel setup">
      <div className="row setuphead">
        <Settings2 size={20} />
        <h2>Interview setup</h2>
      </div>
      <h3>Interview mode</h3>
      <div className="modes">
        {modes.map((name, i) => {
          const Mark = icons[i];
          return (
            <button
              key={name}
              aria-pressed={mode === i}
              className={"mode m" + i}
              onClick={() => choose(i)}
            >
              <span className="square">
                <Mark size={21} />
              </span>
              <span>
                <strong>{name}</strong>
                <small>{descriptions[i]}</small>
              </span>
              <span className="radio" />
            </button>
          );
        })}
      </div>
      <div className="row between questionlabel">
        <h3>Questions</h3>
        <small className="row">
          <Clock3 size={13} />~{count * 2} min
        </small>
      </div>
      <div className="choices">
        {[3, 5, 8].map((n) => (
          <button
            key={n}
            aria-pressed={count === n}
            onClick={() => quantity(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <button
        className="primary start"
        disabled={busy || !valid}
        onClick={() => begin(false)}
      >
        {busy ? (
          <>
            <LoaderCircle className="spin" />
            Preparing interview…
          </>
        ) : (
          <>
            Start interview
            <ArrowRight size={19} />
          </>
        )}
      </button>
    </section>
  );
}
function App() {
  const [page, go] = useState("home"),
    [source, set] = useState(examples[0]),
    [mode, choose] = useState(0),
    [count, quantity] = useState(5);
  const [busy, wait] = useState(false),
    [toast, say] = useState(""),
    [modal, show] = useState(""),
    [session, current] = useState(null),
    [error, issue] = useState(""),
    [rows, load] = useState(null),
    [saveFail, failed] = useState(false);
  const timer = useRef();
  function notify(message) {
    clearTimeout(timer.current);
    say(message);
    timer.current = setTimeout(() => say(""), 3600);
  }
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title =
      "DiffViva · " +
      {
        home: "Workspace",
        history: "History",
        live: "Practice interview",
        report: "Interview report",
      }[page];
    if (page === "history") {
      load(null);
      db.list()
        .then(load)
        .catch(() => {
          load([]);
          notify(
            "Unable to open local history. Allow browser storage and retry.",
          );
        });
    }
  }, [page]);
  function nav(p) {
    if (busy) return;
    issue("");
    show("");
    go(p);
  }
  async function persist(s) {
    current(s);
    go(s.done ? "report" : "live");
    db.save(s)
      .then(() => failed(false))
      .catch(() => failed(true));
  }
  async function begin(practice = false) {
    issue("");
    show("");
    wait(true);
    const session = {
      ...fileShape(source),
      mode,
      count: practice ? 3 : count,
      practice,
      id: crypto.randomUUID(),
      date: Date.now(),
      turns: [],
      done: false,
    };
    try {
      const result = await post("viva", session);
      await persist({ ...session, q: result.next, engine: result.engine });
    } catch (e) {
      issue(e.message);
      if (source.code === checkout && mode === 0) show("offline");
    } finally {
      wait(false);
    }
  }
  async function respond(answer, skipped, hint) {
    issue("");
    wait(true);
    const s = session;
    try {
      const { review, next } = await post("viva", {
        ...s,
        answer,
        skipped,
        hint,
      });
      const turns = [
        ...s.turns,
        { ...s.q, answer, skipped, usedHint: hint, review },
      ];
      await persist({ ...s, turns, q: next, done: !next });
    } catch (e) {
      issue(e.message);
    } finally {
      wait(false);
    }
  }
  async function recheck(index, answer) {
    const original = session;
    wait(true);
    try {
      const { review } = await post(
        "viva",
        attemptPayload(original, index, answer),
      );
      await persist(addRetry(original, index, answer, review));
    } finally {
      wait(false);
    }
  }
  function retry(s) {
    set(fileShape(s));
    choose(s.mode);
    quantity(s.count);
    nav("home");
  }
  const close = () => show("");
  const size = source.code.length;
  const valid = source.code.trim().length >= 8 && size <= 12000;
  const working = page === "live";
  return (
    <>
      <header>
        <div className="container header row between">
          <button className="brand" onClick={() => nav("home")}>
            <img src="/mark.svg" width="34" height="34" alt="" />
            DiffViva
          </button>
          <nav className="row">
            <button
              className={page !== "history" ? "active" : ""}
              onClick={() => nav("home")}
            >
              <LayoutGrid />
              Workspace
            </button>
            <button
              className={page === "history" ? "active" : ""}
              onClick={() => nav("history")}
            >
              <History />
              History
            </button>
          </nav>
          <div className="row utilities">
            <button onClick={() => show("about")} aria-label="How it works">
              <CircleHelp size={17} />
              <span>How it works</span>
            </button>
            <i />
            <button
              aria-label="Guest profile"
              className="profile"
              onClick={() => show("guest")}
            >
              <svg
                width="32"
                height="32"
                viewBox="0 0 32 32"
                aria-hidden="true"
              >
                <rect width="32" height="32" fill="#e8beac" />
                <path fill="#352745" d="M7 10h3V6h12v3h3v13h-4v3h-9v-3H7z" />
                <path fill="#fb997a" d="M10 12h12v10H10z" />
                <path fill="#362244" d="M12 14h2v4h-2zm6 0h2v4h-2z" />
                <path fill="#7459ab" d="M5 32v-5h5v-3h12v3h5v5z" />
                <path fill="#fff4db" d="M13 24h6v3h-6z" />
              </svg>
            </button>
          </div>
        </div>
      </header>
      <main className="container">
        {page === "home" && (
          <>
            <div className="hero">
              <Wave />
              <div className="heroText">
                <h1>
                  Start a new viva<span>.</span>
                </h1>
                <p>Turn your code into a personalized AI interview.</p>
              </div>
            </div>
            <div
              className={"grid workspace " + (busy ? "pending" : "")}
              inert={busy || undefined}
            >
              <Source {...{ source, set, notify }} />
              <Setup
                {...{ mode, choose, count, quantity, begin, busy, valid }}
              />
            </div>
            {!valid && (
              <div className="problem">
                Enter 8 to 12,000 characters of code to start.
              </div>
            )}
            {error && (
              <div role="alert" className="problem">
                {error}
              </div>
            )}
            <div className="privacy row">
              <ShieldCheck size={15} />
              Only submit public or sample code. Interviews use AI and history
              stays in this browser.
              <button onClick={() => show("guest")}>Details</button>
            </div>
          </>
        )}
        {page === "history" && (
          <>
            <div className="titleline row between">
              <h1>Interview history</h1>
              <button className="minor" onClick={() => nav("home")}>
                <Plus />
                New viva
              </button>
            </div>
            {rows == null ? (
              <LoaderCircle className="spin" />
            ) : !rows.length ? (
              <section className="panel empty">
                <History size={35} />
                <h2>Your first viva starts here</h2>
                <p>
                  Practice with a sample or use your own code. Your sessions
                  will appear here on this device.
                </p>
                <button className="primary" onClick={() => nav("home")}>
                  Open workspace
                  <ArrowRight />
                </button>
              </section>
            ) : (
              <>
                <Progress sessions={rows} />
                <section className="panel records">
                  {rows.map((s) => (
                    <div className="row record" key={s.id}>
                      <button
                        className="session"
                        onClick={() => {
                          current(s);
                          nav(s.done ? "report" : "live");
                        }}
                      >
                        <Lang lang={s.lang} />
                        <span>
                          <strong>{s.name}</strong>
                          <small>
                            {modes[s.mode]} · {date(s.date)}
                          </small>
                        </span>
                        {s.done && (
                          <small className="recordStats">
                            {summarise(s).strong} strong ·{" "}
                            {s.retries?.length || 0}{" "}
                            {s.retries?.length === 1 ? "retry" : "retries"}
                          </small>
                        )}
                        <span className="status">
                          {s.done
                            ? "View report"
                            : "Resume " + s.turns.length + "/" + s.count}
                          <ChevronRight size={15} />
                        </span>
                      </button>
                      <Icon
                        label={"Delete " + s.name}
                        onClick={() => {
                          current(s);
                          show("delete");
                        }}
                      >
                        <Trash2 />
                      </Icon>
                    </div>
                  ))}
                </section>
              </>
            )}
            <p className="privacy">Saved in this browser on this device.</p>
          </>
        )}
        {(working || page === "report") && (
          <>
            <div className="titleline row between">
              <div>
                <button
                  className="back"
                  onClick={() => nav("home")}
                  disabled={busy}
                >
                  <ArrowLeft />
                  Workspace
                </button>
                <h1>{working ? modes[session.mode] : "Interview report"}</h1>
              </div>
              {working ? (
                <button
                  className="minor"
                  disabled={busy}
                  onClick={() => show("end")}
                >
                  End interview
                </button>
              ) : (
                <button
                  className="minor"
                  disabled={busy}
                  onClick={() => retry(session)}
                >
                  <RotateCcw />
                  New interview
                </button>
              )}
            </div>
            {saveFail && (
              <div className="problem">
                Browser storage unavailable. This session is only in memory.
              </div>
            )}
            {working ? (
              <Live
                key={session.id + ":" + session.turns.length}
                {...{ session, busy, respond, notify, error }}
              />
            ) : (
              <Report {...{ session, notify, recheck, busy }} />
            )}
          </>
        )}
      </main>
      {modal === "about" && (
        <Modal title="How it works" close={close}>
          <p>
            <strong>1. Choose your code</strong>
            <br />
            Use the checkout example, paste a snippet, upload a file or import
            changes from a public GitHub PR.
          </p>
          <p>
            <strong>2. Explain what happens</strong>
            <br />
            Pick a mode and a question count. Each turn focuses on highlighted
            lines. Your answer guides the next question. Use a hint or skip if
            you get stuck.
          </p>
          <p>
            <strong>3. Review your map</strong>
            <br />
            Check your reasoning against the feedback. Unassessed lines stay
            gray. Retry any question from your report and compare the result
            with the original. History keeps both attempts.
          </p>
          <button
            className="minor"
            onClick={() => {
              set(examples[0]);
              choose(0);
              quantity(3);
              nav("home");
            }}
          >
            Load checkout example
            <ArrowRight />
          </button>
        </Modal>
      )}
      {modal === "guest" && (
        <Modal title="Guest workspace" close={close}>
          <p>
            <strong>Saved on this device</strong>
            <br />
            Your submitted code and interview answers are saved in this browser.
            Delete sessions in History. Clearing site data also clears your
            sessions.
          </p>
          <p>
            <strong>AI processing</strong>
            <br />
            MiniLM compares explanations with reference answers on our server.
            Numeric exercises use rules to check values and operators. Open an
            answer in the report to see how it was checked. Semantic matches can
            miss negation and incorrect details. Remove secrets and personal
            data. AI feedback can be wrong. We never execute your code.
          </p>
          <p>
            Want a guided exercise without AI? Try a three-question, rule-based
            checkout walkthrough.
          </p>
          <button
            className="minor"
            onClick={() => {
              set(examples[0]);
              choose(0);
              quantity(3);
              nav("home");
              show("practice");
            }}
          >
            Guided practice
            <ArrowRight />
          </button>
        </Modal>
      )}
      {["practice", "offline"].includes(modal) && (
        <Modal
          title={
            modal === "offline"
              ? "Live AI is unavailable"
              : "Guided checkout practice"
          }
          close={close}
        >
          <p>
            {modal === "offline" && error + " "}Try the three-question checkout
            exercise with fixed rules for equality, totals and shipping. This
            exercise uses no AI.
          </p>
          <button className="primary" onClick={() => begin(true)}>
            Start guided practice
            <ArrowRight />
          </button>
        </Modal>
      )}
      {modal === "delete" && (
        <Modal title="Delete this interview?" close={close}>
          <p>
            Delete {session.name} from {date(session.date)}, including the code
            and answers saved on this device?
          </p>
          <button
            className="primary"
            onClick={async () => {
              try {
                await db.remove(session.id);
                load(rows.filter((s) => s.id !== session.id));
                close();
              } catch {
                notify("Could not delete this session.");
              }
            }}
          >
            Delete session
          </button>
        </Modal>
      )}
      {modal === "end" && (
        <Modal title="Finish early?" close={close}>
          <p>
            Only submitted answers will appear in the report. To pause instead,
            open History and resume later.
          </p>
          <button
            className="primary"
            onClick={() => {
              close();
              persist({ ...session, done: true, q: null });
            }}
          >
            Finish and review
          </button>
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
function Live({ session: s, busy, respond, notify, error }) {
  const [answer, write] = useState(""),
    [hint, reveal] = useState(false),
    [used, track] = useState(false);
  const q = s.q,
    last = s.turns.at(-1);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  function submit(e) {
    e?.preventDefault();
    if (!busy && answer.trim()) respond(answer.trim(), false, used);
  }
  return (
    <>
      <div className="grid interview">
        <Source
          source={s}
          notify={notify}
          readOnly
          ranges={[q]}
          focus={q.start}
        />
        <section className="panel talk">
          <div className="row between">
            <span className="eyebrow row">
              <Sparkles size={16} />
              {s.practice
                ? "Guided practice"
                : s.engine === "MiniLM"
                  ? "AI interviewer · MiniLM"
                  : "AI interviewer"}
            </span>
            <small>
              {s.turns.length + 1} of {s.count}
            </small>
          </div>
          <div className="steps">
            {Array.from({ length: s.count }, (_, i) => (
              <div key={i} className={i <= s.turns.length ? "lit" : ""} />
            ))}
          </div>
          {last && (
            <details className="previous" open>
              <summary>Previous answer · {levels[last.review.level]}</summary>
              <p>{last.review.reason}</p>
            </details>
          )}
          <span className="tag">{range(q)}</span>
          <h2>{q.text}</h2>
          <button
            className="hint"
            onClick={() => {
              reveal(!hint);
              track(true);
            }}
          >
            <Lightbulb size={15} />
            {hint ? "Hide hint" : "Get a hint"}
          </button>
          {hint && <p className="clue">{q.hint}</p>}
          <form onSubmit={submit}>
            <textarea
              key={q.text}
              aria-label="Your answer"
              rows="5"
              placeholder="Explain your reasoning…"
              value={answer}
              onChange={(e) => write(e.target.value)}
              maxLength={1500}
              disabled={busy}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submit(e);
              }}
            />
            <div className="row between count">
              <small>{answer.length} / 1,500</small>
              <small>⌘ / Ctrl + Enter</small>
            </div>
            {error && (
              <div className="problem" role="alert">
                {error}
              </div>
            )}
            <div className="row">
              <button
                type="button"
                className="skip"
                onClick={() => respond("", true, used)}
                disabled={busy}
              >
                Skip
                <SkipForward size={15} />
              </button>
              <button className="primary" disabled={busy || !answer.trim()}>
                {busy ? (
                  <>
                    <LoaderCircle className="spin" />
                    Reviewing…
                  </>
                ) : (
                  <>
                    {s.turns.length + 1 === s.count
                      ? "Finish interview"
                      : "Submit answer"}
                    <ArrowRight />
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      </div>
      <div className="privacy">
        {s.practice
          ? "Guided practice uses simple pattern checks. Review the answer key for accuracy."
          : "Compare the feedback with your code. Semantic similarity can miss mistakes."}
      </div>
    </>
  );
}
function Progress({ sessions }) {
  const reports = sessions.filter((s) => s.done).map(summarise);
  if (!reports.length) return null;
  const total = reports.reduce((n, s) => n + s.answered.length, 0);
  const improved = reports.reduce((n, s) => n + s.improved, 0);
  const strong = reports.reduce((n, s) => n + s.strong, 0);
  return (
    <section className="panel progress" aria-label="Practice overview">
      {[
        [reports.length, "Completed interviews"],
        [total, "Answered questions"],
        [strong, "Strong answers"],
        [improved, "Improved to strong"],
      ].map(([n, t]) => (
        <div key={t}>
          <strong>{n}</strong>
          <small>{t}</small>
        </div>
      ))}
    </section>
  );
}
function Evidence({ evidence }) {
  if (!evidence) return null;
  const { method, match, alternative } = evidence;
  return (
    <details className="previous evidence">
      <summary>How this was checked</summary>
      {method === "exact" ? (
        <p>
          Rule check · The expected values and the explanation are checked
          separately using numbers and phrases. This question uses no model
          score.
        </p>
      ) : (
        <>
          <p>
            MiniLM compares your wording with two reference explanations. The
            closer match has a cosine similarity of <b>{match?.toFixed(2)}</b>
            {alternative !== undefined ? (
              <>
                . Similarity to a common misconception is{" "}
                <b>{alternative.toFixed(2)}</b>
              </>
            ) : null}
            .
          </p>
          <p>
            {method === "hybrid"
              ? "The predicted result must also match the calculation."
              : method === "contrast"
                ? "The review checks key details too. Explicit results such as which key was removed can outweigh similarity."
                : "Specific details help distinguish a complete answer from a partial one."}{" "}
            Similarity measures meaning on a scale from −1 to 1. It is not a
            probability of correctness.
          </p>
        </>
      )}
    </details>
  );
}
function Report({ session: s, notify, recheck, busy }) {
  const [index, select] = useState(0);
  const [editing, edit] = useState(false),
    [draft, write] = useState(""),
    [failure, fail] = useState("");
  const {
    turns,
    marks,
    answered: assessed,
    strong,
    firstStrong,
    retries,
  } = summarise(s);
  const selected = turns[index],
    initial = s.turns[index];
  const previous = retries.filter((t) => t.index === index);
  async function submitRetry(e) {
    e.preventDefault();
    if (!draft.trim() || busy) return;
    fail("");
    try {
      await recheck(index, draft.trim());
      edit(false);
      write("");
    } catch (e) {
      fail(e.message);
    }
  }
  const ranges = Array.from(marks, ([n, level]) => ({
    start: n,
    end: n,
    level,
  }));
  const lines = s.code.split("\n").length;

  function download() {
    const report = [
      "DiffViva • " + s.name,
      modes[s.mode] + " • " + date(s.date),
      s.practice ? "Guided exercise (rules)" : "AI practice",
      "Strong answers: " + firstStrong + " initially, " + strong + " now",
      ...s.turns.map((t, i) =>
        [
          i + 1 + ". " + range(t) + " | " + levels[t.review.level],
          t.text,
          "Answer: " + (t.answer || "Skipped"),
          t.usedHint ? "Hint used" : "",
          t.review.reason,
          "Practice: " + t.review.revision,
        ].join("\n"),
      ),
      ...retries.map((t) =>
        [
          "Retry of question " +
            (t.index + 1) +
            " · " +
            date(t.at) +
            " | " +
            levels[t.review.level],
          t.text,
          "Answer: " + t.answer,
          t.review.reason,
        ].join("\n"),
      ),
      "Source snapshot",
      s.code,
    ].join("\n\n");
    const link = document.createElement("a");
    link.download = "DiffViva-" + s.date + ".txt";
    link.href = URL.createObjectURL(new Blob([report], { type: "text/plain" }));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <>
      <div className="panel summary">
        <div>
          <small>
            {s.practice ? "Guided practice · Rules only" : modes[s.mode]} ·{" "}
            {date(s.date)}
          </small>
          <h2>
            {assessed.length} of {s.count} questions answered
          </h2>
        </div>
        <div className="row numbers">
          {Object.keys(levels)
            .slice(0, 3)
            .map((l) => (
              <div key={l}>
                <strong className={l}>
                  {assessed.filter((t) => t.review.level === l).length}
                </strong>
                <small>{levels[l]}</small>
              </div>
            ))}
        </div>
        <button className="minor" onClick={download}>
          <Download />
          Save report
        </button>
      </div>
      {retries.length > 0 && (
        <div className="gain row">
          <RotateCcw size={16} />
          <span>
            Strong answers{" "}
            <b>
              {firstStrong} → {strong}
            </b>{" "}
            across {retries.length} {retries.length === 1 ? "retry" : "retries"}
            . Original attempts are saved.
          </span>
        </div>
      )}
      <div className="grid report">
        <div className="map">
          <h2>Code Ownership Map</h2>
          <p>
            {marks.size} of {lines} lines assessed · Latest feedback per line
          </p>
          <Source
            source={s}
            readOnly
            ranges={ranges}
            focus={selected?.start}
            notify={notify}
          />
          <div className="legend row">
            {Object.entries(levels).map(([key, v]) => (
              <small className={key} key={key}>
                ● {v}
              </small>
            ))}
          </div>
        </div>
        <section className="panel answers">
          <div className="row between">
            <h2>Answer review</h2>
            {turns.length > 0 && (
              <small>
                {index + 1} of {turns.length}
              </small>
            )}
          </div>
          {!turns.length && (
            <p>
              No answers submitted. Start a new session to see your feedback.
            </p>
          )}
          <div className="row picks">
            {turns.map((t, i) => (
              <button
                key={i}
                className={t.review.level + (i === index ? " chosen" : "")}
                aria-label={"Answer " + (i + 1)}
                title={levels[t.review.level]}
                disabled={editing}
                aria-pressed={i === index}
                onClick={() => select(i)}
              >
                {i + 1}
              </button>
            ))}
          </div>
          {selected && (
            <>
              <div className="row between">
                <span className="tag">{range(selected)}</span>
                <strong className={selected.review.level}>
                  {levels[selected.review.level]}
                </strong>
              </div>
              <h3>{selected.text}</h3>
              {editing ? (
                <form className="retryForm" onSubmit={submitRetry}>
                  <label htmlFor="revised">
                    Explain it again without a hint
                  </label>
                  <textarea
                    autoFocus
                    rows={5}
                    id="revised"
                    disabled={busy}
                    placeholder="Write a new answer…"
                    value={draft}
                    maxLength={1500}
                    onChange={(e) => write(e.target.value)}
                  />
                  {failure && (
                    <div className="problem" role="alert">
                      {failure}
                    </div>
                  )}
                  <div className="row">
                    <button
                      type="button"
                      disabled={busy}
                      className="minor"
                      onClick={() => edit(false)}
                    >
                      Cancel
                    </button>
                    <button
                      className="primary"
                      disabled={busy || !draft.trim()}
                    >
                      {busy ? "Reviewing…" : "Check retry"}
                      <ArrowRight />
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  {previous.length > 0 && (
                    <details className="previous attempts">
                      <summary>
                        First attempt · {levels[initial.review.level]}
                      </summary>
                      {[initial, ...previous.slice(0, -1)].map((attempt, i) => (
                        <div key={i}>
                          <small>
                            {i ? "Retry " + i + " · " : ""}
                            {levels[attempt.review.level]}
                            {attempt.usedHint ? " · Hint used" : ""}
                          </small>
                          <blockquote>{attempt.answer || "Skipped"}</blockquote>
                          <p>{attempt.review.reason}</p>
                        </div>
                      ))}
                    </details>
                  )}
                  {!selected.skipped && (
                    <>
                      <small>
                        {previous.length ? "Latest answer" : "Your answer"}{" "}
                        {selected.usedHint ? "· Hint used" : ""}
                      </small>
                      <blockquote>{selected.answer}</blockquote>
                    </>
                  )}
                  <p>{selected.review.reason}</p>
                  <Evidence key={index} evidence={selected.review.evidence} />
                  <div className="revision">
                    <strong>Next practice</strong>
                    <p>{selected.review.revision}</p>
                  </div>
                  <button
                    className="minor retryOne"
                    onClick={() => {
                      edit(true);
                      write("");
                      fail("");
                    }}
                  >
                    <RotateCcw />
                    Retry this question
                  </button>
                </>
              )}
            </>
          )}
        </section>
      </div>
      <p className="privacy">
        This map reflects your answers in this session. It cannot establish
        authorship.
      </p>
    </>
  );
}
