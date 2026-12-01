import React from "react";

// Renders admin-supplied HTML snippets (<script>, <meta>, <link>, <style>)
// as real React elements so they work inside <head>/<body>.
const attrsOf = (str = "") => {
  const attrs = {};
  const rx = /([a-zA-Z_:][\w:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let m;
  while ((m = rx.exec(str))) {
    const name = m[1];
    const value = m[2] ?? m[3] ?? m[4] ?? true;
    const key = { class: "className", charset: "charSet", crossorigin: "crossOrigin", async: "async", defer: "defer" }[name] || name;
    attrs[key] = value;
  }
  return attrs;
};

export default function HeadCode({ html, idPrefix = "code" }) {
  if (!html || !html.trim()) return null;
  const nodes = [];
  const rx = /<script\b([^>]*)>([\s\S]*?)<\/script>|<style\b([^>]*)>([\s\S]*?)<\/style>|<(meta|link)\b([^>]*?)\/?>|<noscript>([\s\S]*?)<\/noscript>/gi;
  let m;
  let i = 0;
  while ((m = rx.exec(html))) {
    const key = `${idPrefix}-${i++}`;
    if (m[0].toLowerCase().startsWith("<script")) {
      const attrs = attrsOf(m[1]);
      nodes.push(
        m[2].trim()
          ? <script key={key} {...attrs} dangerouslySetInnerHTML={{ __html: m[2] }} />
          : <script key={key} {...attrs} />
      );
    } else if (m[0].toLowerCase().startsWith("<style")) {
      nodes.push(<style key={key} {...attrsOf(m[3])} dangerouslySetInnerHTML={{ __html: m[4] }} />);
    } else if (m[5]) {
      const Tag = m[5].toLowerCase();
      nodes.push(<Tag key={key} {...attrsOf(m[6])} />);
    } else if (m[7] !== undefined) {
      nodes.push(<noscript key={key} dangerouslySetInnerHTML={{ __html: m[7] }} />);
    }
  }
  return <>{nodes}</>;
}
