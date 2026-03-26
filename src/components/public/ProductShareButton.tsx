"use client";

import { useState } from "react";

type Props = {
  productName: string;
};

export function ProductShareButton({ productName }: Props) {
  const [message, setMessage] = useState("");

  async function handleShare() {
    const url = window.location.href;
    setMessage("");

    if (navigator.share) {
      try {
        await navigator.share({
          title: productName,
          url,
        });
        return;
      } catch {
        // User canceled share or API failed. We fallback to copy.
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copiado!");
    } catch {
      setMessage("Não foi possível compartilhar agora.");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => void handleShare()}
        className="w-full rounded-xl border border-zinc-300 px-4 py-3 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-50 active:scale-[0.99] dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
      >
        Compartilhar produto
      </button>
      {message ? <p className="text-xs text-zinc-600 dark:text-zinc-400">{message}</p> : null}
    </div>
  );
}
