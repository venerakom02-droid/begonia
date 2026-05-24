"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

/* ───── Кластер из 3 круглых фоторамок в Hero ─────
 * Каждая рамка независимо перебирает свой набор фото с плавным крослидом.
 * Все фото — реальные снимки растений Венеры (см. /public).
 *
 * Правила:
 * - ничего AI-сгенерированного на самих растениях (см. AGENTS.md §1, §10).
 * - фон под фото — пастельный шалфейный (#A8C79A), класс .product-photo-bg.
 * - изображения через next/image — авто WebP/AVIF, responsive sizes,
 *   важная мера против долгой загрузки на мобиле (см. AGENTS.md §9).
 */

const BIG = [
  { src: "/sl-charovnica.png", alt: "Бегония СЛ Чаровница" },
  { src: "/sv-transylvania.png", alt: "Бегония СВ Трансильвания" },
  { src: "/lerex-white-dragon.png", alt: "Бегония LeRex Белый дракон" },
];

const MID = [
  { src: "/ds-rozhdenie-ognya-1.png", alt: "Бегония DS Рождение огня" },
  { src: "/hn-vulkan-1.png", alt: "Бегония ХН Вулкан" },
  { src: "/ds-amor-amor.png", alt: "Бегония DS Amor-amor" },
];

const SMALL = [
  { src: "/fireworks.png", alt: "Бегония Фейерверк" },
  { src: "/ka-sakura.png", alt: "Бегония КА Сакура" },
  { src: "/sals-comet.png", alt: "Бегония Salsa Comet" },
];

const ROTATE_MS = 5000;

function useRotatingIndex(length: number, delayMs: number) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (length <= 1) return;
    let interval: number | undefined;
    const startTimeout = window.setTimeout(() => {
      setIdx((i) => (i + 1) % length);
      interval = window.setInterval(() => {
        setIdx((i) => (i + 1) % length);
      }, ROTATE_MS);
    }, delayMs);
    return () => {
      window.clearTimeout(startTimeout);
      if (interval !== undefined) window.clearInterval(interval);
    };
  }, [length, delayMs]);

  return idx;
}

interface RotatingFrameProps {
  photos: { src: string; alt: string }[];
  activeIndex: number;
  className: string;
  borderClass: string;
  shadow: string;
  sizes: string;
  priorityFirst?: boolean;
}

function RotatingFrame({
  photos,
  activeIndex,
  className,
  borderClass,
  shadow,
  sizes,
  priorityFirst = false,
}: RotatingFrameProps) {
  return (
    <div
      className={`absolute rounded-full overflow-hidden border-2 product-photo-bg ${borderClass} ${className}`}
      style={{ boxShadow: shadow }}
    >
      {photos.map((p, i) => (
        <Image
          key={p.src}
          src={p.src}
          alt={p.alt}
          fill
          sizes={sizes}
          priority={priorityFirst && i === 0}
          loading={priorityFirst && i === 0 ? undefined : "lazy"}
          className="object-cover transition-opacity duration-700 ease-in-out"
          style={{ opacity: i === activeIndex ? 1 : 0 }}
        />
      ))}
    </div>
  );
}

export default function HeroPhotos() {
  const bigIdx = useRotatingIndex(BIG.length, 0);
  const midIdx = useRotatingIndex(MID.length, 1700);
  const smallIdx = useRotatingIndex(SMALL.length, 3400);

  return (
    <div className="relative mx-auto w-[min(86vw,360px)] aspect-square sm:w-[400px] sm:h-[400px] md:w-[460px] md:h-[460px]">
      <RotatingFrame
        photos={BIG}
        activeIndex={bigIdx}
        className="top-0 right-0 w-[72%] h-[72%]"
        borderClass="border-gold"
        shadow="0 8px 40px -8px rgba(201,164,74,0.4)"
        sizes="(max-width: 640px) 62vw, (max-width: 768px) 290px, 330px"
        priorityFirst
      />
      <RotatingFrame
        photos={MID}
        activeIndex={midIdx}
        className="bottom-[4%] left-0 w-[60%] h-[60%]"
        borderClass="border-gold"
        shadow="0 8px 40px -8px rgba(201,164,74,0.35)"
        sizes="(max-width: 640px) 52vw, (max-width: 768px) 240px, 276px"
      />
      <RotatingFrame
        photos={SMALL}
        activeIndex={smallIdx}
        className="top-[18%] left-[12%] w-[42%] h-[42%]"
        borderClass="border-gold-light/80"
        shadow="0 6px 24px -6px rgba(201,164,74,0.5)"
        sizes="(max-width: 640px) 36vw, (max-width: 768px) 168px, 193px"
      />
    </div>
  );
}
