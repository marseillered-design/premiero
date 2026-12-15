'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { Kind } from '@/lib/types';
import { useEnv } from './AppProvider';
import * as I from './icons';

export interface Slide { key: string; href: string; image: string; srcSet?: string; title: string; kind: Kind; rating: number | null; date: string }

const STEP_MS = 6000;

/**
 * Лента главных премьер с автопрокруткой, без отдельных кнопок управления.
 * Пауза — при наведении, фокусе и скрытой вкладке; любое действие посетителя
 * (точка, свайп, прокрутка колёсиком, касание) останавливает ленту до конца визита.
 * Тем, кто просил систему уменьшить движение, лента сама не крутится.
 */
export default function FeaturedRail({ slides, heading }: { slides: Slide[]; heading?: string }) {
  const { t, lang, country } = useEnv();
  const title = heading ?? t('featured');
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [stopped, setStopped] = useState(false);   // посетитель сам листал ленту
  const [hold, setHold] = useState(false);         // временно: наведение или фокус внутри
  const [hidden, setHidden] = useState(false);     // вкладка браузера не видна
  const [reduced, setReduced] = useState(false);
  const [all, setAll] = useState(false);           // посетитель сам листает: картинки нужны все сразу
  const [fits, setFits] = useState(2);             // сколько карточек видно сразу (на широком экране 4–5)

  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    /* eslint-disable react-hooks/set-state-in-effect */
    setReduced(mq.matches);
    setStopped(mq.matches);
    /* eslint-enable react-hooks/set-state-in-effect */
    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Сколько карточек помещается в ленту: на них сразу нужны картинки, иначе на широком экране
  // третья и четвёртая карточки стояли пустыми, пока лента до них не докрутится
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => {
      const card = el.children[0] as HTMLElement | undefined;
      if (card?.offsetWidth) setFits(Math.max(1, Math.ceil(el.clientWidth / card.offsetWidth)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const goTo = useCallback((i: number) => {
    const el = track.current;
    const n = slides.length;
    const next = ((i % n) + n) % n;
    const target = el?.children[next] as HTMLElement | undefined;
    if (!el || !target) return;
    setIndex(next); // сразу, не дожидаясь событий прокрутки (в фоновой вкладке их нет)
    // .feat-track позиционирован, поэтому offsetLeft карточки отсчитывается от начала ленты
    el.scrollTo({ left: target.offsetLeft, behavior: reduced ? 'auto' : 'smooth' });
  }, [slides.length, reduced]);

  // Номер текущей карточки по положению прокрутки: работает и для свайпа, и для стрелок
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const kids = [...el.children] as HTMLElement[];
        const left = el.scrollLeft;
        let best = 0;
        kids.forEach((k, i) => { if (Math.abs(k.offsetLeft - left) < Math.abs(kids[best].offsetLeft - left)) best = i; });
        // у правого края последние карточки не могут встать в начало: считаем активной последнюю
        if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) best = kids.length - 1;
        setIndex(best);
      }, 60);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => { el.removeEventListener('scroll', onScroll); clearTimeout(timer); };
  }, []);

  const running = !stopped && !hold && !hidden;
  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => goTo(index + 1 >= slides.length ? 0 : index + 1), STEP_MS);
    return () => clearTimeout(id);
  }, [running, index, slides.length, goTo]);

  const stop = () => { setStopped(true); setAll(true); };

  return (
    <section className="featured" aria-roledescription="carousel" aria-label={title}
      onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setHold(false); }}>
      <div className="feat-top">
        <h2 className="feat-h">{title}</h2>
        <Link prefetch={false} className="feat-more" href={`/${lang}/${country}/upcoming`}>{t('up_link')}</Link>
      </div>
      <div className="feat-track" ref={track} aria-live={running ? 'off' : 'polite'} onPointerDown={stop} onWheel={e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) stop(); }}>
        {slides.map((s, i) => (
          <Link prefetch={false} key={s.key} className={`feat t-${s.kind}`} href={s.href}>
            {/* кадры грузим по мере показа: первый сразу и первым делом, следующий — заранее, но без спешки
                (на телефоне его покажут только через 6 с, а сразу он отнимал канал у первого), остальные — когда до них дойдёт лента */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {(all || i <= Math.max(2, index + fits)) && <img src={s.image} srcSet={s.srcSet} sizes="(max-width: 640px) 86vw, (min-width: 3400px) 840px, (min-width: 2880px) 630px, (min-width: 2200px) 504px, 420px" alt="" loading={i === 0 ? 'eager' : 'lazy'} fetchPriority={i === 0 ? 'high' : 'low'} />}
            <span className="feat-body">
              <span className="feat-meta"><span className="tag">{t('ty_' + s.kind)}</span>{s.rating ? <span className="stars"><I.Star />{s.rating.toFixed(1)}</span> : null}</span>
              <span className="feat-title">{s.title}</span>
              <span className="feat-date">{s.date}</span>
            </span>
          </Link>
        ))}
      </div>
      <div className="feat-dots" role="group" aria-label={title}>
        {slides.map((s, i) => (
          <button key={s.key} className={`fdot${i === index ? ' on' : ''}${i === index && running ? ' run' : ''}`} style={{ ['--step' as string]: `${STEP_MS}ms` }}
            aria-label={`${t('feat_slide', i + 1, slides.length)}: ${s.title}`} aria-current={i === index ? 'true' : undefined} onClick={() => { stop(); goTo(i); }}>
            <span />
          </button>
        ))}
      </div>
    </section>
  );
}

