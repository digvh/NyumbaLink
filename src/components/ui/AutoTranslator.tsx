'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useLangStore } from '@/store/langStore';
import { Lang, translateUiString } from '@/lib/i18n';

const ATTRS = ['placeholder', 'title', 'aria-label'] as const;
type TranslatableAttr = (typeof ATTRS)[number];

function shouldSkipElement(el: Element | null): boolean {
  let cur: Element | null = el;
  while (cur) {
    const tag = cur.tagName;
    if (
      tag === 'SCRIPT' ||
      tag === 'STYLE' ||
      tag === 'NOSCRIPT' ||
      tag === 'CODE' ||
      tag === 'PRE' ||
      tag === 'SVG' ||
      tag === 'TEXTAREA' ||
      cur.hasAttribute('data-no-translate') ||
      cur.getAttribute('translate') === 'no' ||
      (cur as HTMLElement).isContentEditable
    ) {
      return true;
    }
    cur = cur.parentElement;
  }
  return false;
}

export default function AutoTranslator() {
  const lang = useLangStore((s) => s.lang);
  const pathname = usePathname();
  const langRef = useRef<Lang>(lang);
  langRef.current = lang;

  const originalTextRef = useRef(new WeakMap<Text, string>());
  const appliedTextRef = useRef(new WeakMap<Text, string>());
  const originalAttrsRef = useRef(new WeakMap<Element, Partial<Record<TranslatableAttr, string>>>());
  const appliedAttrsRef = useRef(new WeakMap<Element, Partial<Record<TranslatableAttr, string>>>());
  const isApplyingRef = useRef(false);

  useEffect(() => {
    document.documentElement.lang = lang;

    const processTextNode = (node: Text, targetLang: Lang) => {
      if (shouldSkipElement(node.parentElement)) return;
      const current = node.nodeValue ?? '';
      if (!current.trim()) return;

      const origMap = originalTextRef.current;
      const appliedMap = appliedTextRef.current;

      const prevApplied = appliedMap.get(node);
      if (!origMap.has(node) || (current !== prevApplied && current !== origMap.get(node))) {
        origMap.set(node, current);
      }

      const source = origMap.get(node) ?? current;
      const desired = targetLang === 'sw' ? translateUiString(source, 'sw') : source;

      if (desired !== current) {
        appliedMap.set(node, desired);
        node.nodeValue = desired;
      } else {
        appliedMap.set(node, desired);
      }
    };

    const processElementAttrs = (el: Element, targetLang: Lang) => {
      if (shouldSkipElement(el)) return;
      const origAttrMap = originalAttrsRef.current;
      const appliedAttrMap = appliedAttrsRef.current;

      for (const attr of ATTRS) {
        const val = el.getAttribute(attr);
        if (!val) continue;

        let elOrig = origAttrMap.get(el);
        if (!elOrig) {
          elOrig = {};
          origAttrMap.set(el, elOrig);
        }
        let elApplied = appliedAttrMap.get(el);
        if (!elApplied) {
          elApplied = {};
          appliedAttrMap.set(el, elApplied);
        }

        if (elOrig[attr] === undefined || (val !== elApplied[attr] && val !== elOrig[attr])) {
          elOrig[attr] = val;
        }

        const source = elOrig[attr] ?? val;
        const desired = targetLang === 'sw' ? translateUiString(source, 'sw') : source;
        if (desired !== val) {
          elApplied[attr] = desired;
          el.setAttribute(attr, desired);
        } else {
          elApplied[attr] = desired;
        }
      }
    };

    const applyToSubtree = (root: Node, targetLang: Lang) => {
      if (!root) return;
      isApplyingRef.current = true;
      try {
        if (root.nodeType === Node.TEXT_NODE) {
          processTextNode(root as Text, targetLang);
          return;
        }
        if (root.nodeType === Node.ELEMENT_NODE) {
          processElementAttrs(root as Element, targetLang);
          const rootEl = root as Element;
          const allEls = rootEl.querySelectorAll('[placeholder], [title], [aria-label]');
          for (let i = 0; i < allEls.length; i += 1) {
            processElementAttrs(allEls[i], targetLang);
          }
        }
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let cur = walker.nextNode();
        while (cur) {
          processTextNode(cur as Text, targetLang);
          cur = walker.nextNode();
        }
      } finally {
        isApplyingRef.current = false;
      }
    };

    // Initial full-document pass on mount, route change, or language switch
    if (document.body) {
      applyToSubtree(document.body, lang);
    }

    // Only keep a live observer active while Kiswahili mode is active (zero overhead in English after restoration)
    if (lang !== 'sw' || !document.body) {
      return;
    }

    let rafId: number | null = null;
    const pendingNodes = new Set<Node>();

    const flush = () => {
      rafId = null;
      const currentLang = langRef.current;
      if (currentLang !== 'sw') {
        pendingNodes.clear();
        return;
      }
      const batch = Array.from(pendingNodes);
      pendingNodes.clear();
      for (const node of batch) {
        if (node.isConnected) {
          applyToSubtree(node, currentLang);
        }
      }
    };

    const schedule = (node: Node) => {
      pendingNodes.add(node);
      if (rafId === null) {
        rafId = window.requestAnimationFrame(flush);
      }
    };

    const observer = new MutationObserver((mutations) => {
      if (isApplyingRef.current || langRef.current !== 'sw') return;
      for (const m of mutations) {
        if (m.type === 'characterData') {
          schedule(m.target);
        } else if (m.type === 'attributes') {
          schedule(m.target);
        } else if (m.type === 'childList') {
          for (let i = 0; i < m.addedNodes.length; i += 1) {
            schedule(m.addedNodes[i]);
          }
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...ATTRS],
    });

    // Follow-up sweep shortly after navigation/hydration settles
    const t = window.setTimeout(() => {
      if (document.body && langRef.current === 'sw') {
        applyToSubtree(document.body, 'sw');
      }
    }, 200);

    return () => {
      observer.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.clearTimeout(t);
    };
  }, [lang, pathname]);

  return null;
}
