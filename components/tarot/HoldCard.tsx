"use client";

import { useEffect, useRef, useState } from "react";
import { Layers, Tilt } from "@/components/tarot/Card3D";
import type { TarotCard } from "@/utils/tarot";

const HOLD = 1000;

// 按住才會翻開的牌；鍵盤按 Enter 直接翻
export default function HoldCard({
  card,
  reversed,
  open,
  label,
  onOpen,
  onHold,
}: {
  card: TarotCard;
  reversed: boolean;
  open: boolean;
  label: string;
  onOpen: () => void;
  onHold: (on: boolean) => void;
}) {
  const [holding, setHolding] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  function down() {
    if (open) return;
    setHolding(true);
    onHold(true);
    navigator.vibrate?.(15);
    timer.current = window.setTimeout(() => {
      setHolding(false);
      onHold(false);
      navigator.vibrate?.(50);
      onOpen();
    }, HOLD);
  }
  function up() {
    clearTimeout(timer.current);
    if (holding) onHold(false);
    setHolding(false);
  }

  return (
    <button
      type="button"
      className={`th ${holding ? "is-holding" : ""} ${open ? "is-open" : ""} ${reversed ? "is-reversed" : ""}`}
      aria-label={
        open ? `${label}：${card.name}・${card.animal}${reversed ? "（逆位）" : "（正位）"}` : `${label}：按住翻開`
      }
      onPointerDown={(e) => e.button === 0 && down()}
      onPointerUp={up}
      onPointerLeave={up}
      onPointerCancel={up}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (!open && !e.repeat && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onOpen();
        }
      }}
      // 螢幕報讀的點擊沒有滑鼠座標，直接翻
      onClick={(e) => e.detail === 0 && !open && onOpen()}
    >
      <Tilt on={open}>
        <span className="th-in">
          <img src="/img/tarot/back.webp" alt="" draggable={false} />
          <span className="th-face">
            <Layers id={card.key} />
          </span>
        </span>
      </Tilt>
    </button>
  );
}
