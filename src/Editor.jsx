import React, { useMemo, useRef, useEffect } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { EditorView, Decoration } from "@codemirror/view";
import { syntaxHighlighting, HighlightStyle } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { java } from "@codemirror/lang-java";
import { cpp } from "@codemirror/lang-cpp";
import { go } from "@codemirror/lang-go";
import { rust } from "@codemirror/lang-rust";
import { sql } from "@codemirror/lang-sql";
import { php } from "@codemirror/lang-php";
const parsers = {
  JavaScript: () => javascript({ jsx: true }),
  TypeScript: () => javascript({ typescript: true, jsx: true }),
  Python: python,
  Java: java,
  C: cpp,
  "C++": cpp,
  Go: go,
  Rust: rust,
  SQL: sql,
  PHP: php,
};
const syntax = syntaxHighlighting(
  HighlightStyle.define([
    { tag: t.comment, color: "#8d90a3", fontStyle: "italic" },
    { tag: [t.keyword, t.modifier], color: "#d69bff" },
    {
      tag: [
        t.function(t.variableName),
        t.function(t.propertyName),
        t.labelName,
      ],
      color: "#85bdff",
    },
    { tag: [t.string, t.regexp], color: "#9bddaf" },
    { tag: [t.number, t.bool, t.null], color: "#ffbc83" },
    { tag: [t.operator, t.compareOperator], color: "#fe92a5" },
    {
      tag: [t.typeName, t.className, t.definition(t.typeName)],
      color: "#6bded3",
    },
    { tag: t.propertyName, color: "#a2d5ff" },
    { tag: t.definition(t.variableName), color: "#eddbbb" },
  ]),
);
const theme = EditorView.theme(
  {
    "&": {
      height: "100%",
      background: "transparent",
      color: "#dddcea",
      fontSize: "13px",
    },
    "&.cm-focused": { outline: "none" },
    ".cm-content": { padding: "17px 0", caretColor: "#ff967c" },
    ".cm-scroller": {
      fontFamily: "var(--mono)",
      lineHeight: "1.78",
      overflow: "auto",
    },
    ".cm-line": { paddingLeft: "15px", paddingRight: "15px" },
    ".cm-gutters": {
      backgroundColor: "transparent",
      border: "none",
      color: "#676878",
      paddingLeft: "12px",
    },
    ".cm-lineNumbers .cm-gutterElement": {
      minWidth: "31px",
      paddingRight: "7px",
      fontSize: "12px",
    },
    ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "transparent" },
    "&.cm-focused .cm-activeLine": { backgroundColor: "#ffffff04" },
    ".cm-cursor": { borderLeftColor: "#ffb080" },
    "&.cm-focused .cm-selectionBackground, ::selection, .cm-selectionBackground":
      { backgroundColor: "#67428690!important" },
  },
  { dark: true },
);
const setup = {
  foldGutter: false,
  highlightActiveLineGutter: false,
  autocompletion: false,
  highlightSelectionMatches: false,
  searchKeymap: false,
  indentOnInput: false,
};
export default function Editor({
  source,
  change,
  ranges = [],
  focus = 0,
  wrap = false,
}) {
  const ref = useRef();
  const marks = JSON.stringify(ranges);
  const extensions = useMemo(() => {
    const ex = [
      theme,
      syntax,
      EditorView.contentAttributes.of({
        "aria-label": "Source code",
        spellcheck: "false",
      }),
    ];
    if (parsers[source.lang]) ex.push(parsers[source.lang]());
    if (wrap) ex.push(EditorView.lineWrapping);
    if (!change) {
      const colored = new Map();
      for (const r of JSON.parse(marks))
        for (let i = r.start; i <= r.end; i++)
          colored.set(i, r.level || "focus");
      ex.push(
        EditorView.decorations.of((view) =>
          Decoration.set(
            [...colored]
              .filter(([n]) => n >= 1 && n <= view.state.doc.lines)
              .map(([n, color]) =>
                Decoration.line({ class: "mark " + color }).range(
                  view.state.doc.line(n).from,
                ),
              ),
            true,
          ),
        ),
      );
    }
    return ex;
  }, [source.lang, marks, !!change, wrap]);
  useEffect(() => {
    const view = ref.current?.view;
    if (focus && view && focus <= view.state.doc.lines)
      view.dispatch({
        effects: EditorView.scrollIntoView(view.state.doc.line(focus).from, {
          y: "center",
        }),
      });
  }, [focus, marks]);
  return (
    <CodeMirror
      ref={ref}
      value={source.code}
      placeholder="Paste your code here…"
      height="100%"
      theme="none"
      basicSetup={setup}
      extensions={extensions}
      onChange={change}
      readOnly={!change}
      editable={!!change}
    />
  );
}
