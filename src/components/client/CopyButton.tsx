"use client";
import { useState } from "react";
import { Icon } from "../Icon";
import { useToast } from "./Toaster";
import { useLang } from "./i18n";

export function CopyButton({ value, label, what = "Text" }: { value: string; label?: string; what?: string }) {
  const toast = useToast();
  const { t } = useLang();
  label ??= t("Copy");
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    const text = value === "__CURRENT_URL__" ? window.location.href.split("#")[0]! : value;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast(t("{what} copied to clipboard", { what: t(what) }), "success");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast(t("Could not copy automatically — select the text and copy it manually."), "error");
    }
  };
  return (
    <button type="button" className="btn btn-ghost btn-sm" onClick={copy} aria-label={`${label}: ${t(what)}`}>
      <Icon name={copied ? "check" : "copy"} size={16} /> {copied ? t("Copied") : label}
    </button>
  );
}

export function PrintButton({ label = "Print" }: { label?: string }) {
  return (
    <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.print()}>
      <Icon name="printer" size={16} /> {label}
    </button>
  );
}
