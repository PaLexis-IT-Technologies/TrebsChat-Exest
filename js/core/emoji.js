const APPLE_EMOJI_BASE = 'https://cdn.jsdelivr.net/npm/emoji-datasource-apple/img/apple/64/';
const EMOJI_SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'CODE', 'PRE', 'NOSCRIPT']);
const EMOJI_RE = /(?:[\u{1F1E6}-\u{1F1FF}]{2}|(?:\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?(?:\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?(?:\p{Emoji_Modifier})?)*))/gu;

function emojiToCodepoints(str, stripFe0f) {
  const parts = [];
  for (const ch of str) {
    const cp = ch.codePointAt(0);
    if (stripFe0f && cp === 0xfe0f) continue;
    parts.push(cp.toString(16));
  }
  return parts.join('-');
}

function createAppleEmojiImg(match) {
  const img = document.createElement('img');
  img.className = 'apple-emoji';
  img.alt = match;
  img.draggable = false;
  img.decoding = 'async';
  img.loading = 'lazy';
  const fullHex = emojiToCodepoints(match, false);
  const shortHex = emojiToCodepoints(match, true);
  img.src = `${APPLE_EMOJI_BASE}${fullHex}.png`;
  img.addEventListener('error', function onErr() {
    if (!img.dataset.retried && shortHex && shortHex !== fullHex) {
      img.dataset.retried = '1';
      img.src = `${APPLE_EMOJI_BASE}${shortHex}.png`;
      return;
    }
    img.removeEventListener('error', onErr);
    img.replaceWith(document.createTextNode(match));
  });
  return img;
}

function replaceEmojisInTextNode(textNode) {
  const text = textNode.nodeValue;
  if (!text || !EMOJI_RE.test(text)) return;
  EMOJI_RE.lastIndex = 0;

  const frag = document.createDocumentFragment();
  let lastIdx = 0;
  let m;
  while ((m = EMOJI_RE.exec(text)) !== null) {
    if (m.index > lastIdx) {
      frag.appendChild(document.createTextNode(text.slice(lastIdx, m.index)));
    }
    frag.appendChild(createAppleEmojiImg(m[0]));
    lastIdx = m.index + m[0].length;
  }
  if (lastIdx < text.length) {
    frag.appendChild(document.createTextNode(text.slice(lastIdx)));
  }
  textNode.replaceWith(frag);
}

function applyAppleEmojis(root) {
  if (!root) return;
  if (root.nodeType === Node.TEXT_NODE) {
    const parent = root.parentElement;
    if (parent && !EMOJI_SKIP_TAGS.has(parent.tagName) && !parent.isContentEditable) {
      replaceEmojisInTextNode(root);
    }
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  if (EMOJI_SKIP_TAGS.has(root.tagName) || root.isContentEditable) return;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const p = node.parentElement;
      if (!p || EMOJI_SKIP_TAGS.has(p.tagName) || p.isContentEditable) {
        return NodeFilter.FILTER_REJECT;
      }
      if (p.classList.contains('apple-emoji')) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });

  const nodes = [];
  let cur;
  while ((cur = walker.nextNode())) nodes.push(cur);
  nodes.forEach(replaceEmojisInTextNode);
}

function startAppleEmojiObserver() {
  applyAppleEmojis(document.body);
  const observer = new MutationObserver(mutations => {
    for (const mut of mutations) {
      if (mut.type === 'characterData') {
        applyAppleEmojis(mut.target);
      } else {
        mut.addedNodes.forEach(node => applyAppleEmojis(node));
      }
    }
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startAppleEmojiObserver);
} else {
  startAppleEmojiObserver();
}