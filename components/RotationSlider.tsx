"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLayoutEffect, useRef } from "react";

const REDUCED_PERSPECTIVE = "4800px";

const MOBILE_BREAKPOINT = 640;
const TABLET_BREAKPOINT = 1025;

const MOBILE_STEP = 2;
const TABLET_STEP = 6;
const DESKTOP_STEP = 10;

const MOBILE_ROTATE_IN = -60;
const TABLET_ROTATE_IN = -80;
const DESKTOP_ROTATE_IN = -100;

const MOBILE_ROTATE_OUT = 50;
const TABLET_ROTATE_OUT = 65;
const DESKTOP_ROTATE_OUT = 80;

const ROTATE_X_NEGATIVE = 5;
const ROTATE_X_POSITIVE = -5;
const ROTATION_REDUCTION_FACTOR = 0.15;

gsap.registerPlugin(ScrollTrigger);

export type RotationSlide = {
  src: string;
  text: string;
};

type RotationSliderProps = {
  images: RotationSlide[];
  onSelect?: (index: number, element: HTMLButtonElement) => void;
  rotationAmount?: number;
  verticalDrift?: number;
  scrollSmoothing?: number;
  perspective?: number;
};

export function RotationSlider({
  images,
  onSelect,
  rotationAmount = 1,
  verticalDrift = 1,
  scrollSmoothing = 1,
  perspective = 1200,
}: RotationSliderProps) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const stickyRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const cardsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const wrappersRef = useRef<(HTMLDivElement | null)[]>([]);
  const sources = images.map((image) => image.src).join("\0");

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const sticky = stickyRef.current;
    const stage = stageRef.current;
    const track = trackRef.current;

    if (!outer || !sticky || !stage || !track) return;

    const fit = () => {
      const travel = Math.max(0, track.scrollWidth - window.innerWidth);
      const stickyHeight = `${window.innerHeight}px`;
      const outerHeight = `${travel + window.innerHeight}px`;
      if (sticky.style.height !== stickyHeight) sticky.style.height = stickyHeight;
      if (outer.style.height !== outerHeight) outer.style.height = outerHeight;
    };

    ScrollTrigger.addEventListener("refreshInit", fit);

    const mm = gsap.matchMedia();

    mm.add(
      {
        isMobile: `(max-width: ${MOBILE_BREAKPOINT - 1}px)`,
        isTablet: `(min-width: ${MOBILE_BREAKPOINT}px) and (max-width: ${TABLET_BREAKPOINT - 1}px)`,
        isDesktop: `(min-width: ${TABLET_BREAKPOINT}px)`,
        reduce: "(prefers-reduced-motion: reduce)",
      },
      (context) => {
        const isMobile = Boolean(context.conditions?.isMobile);
        const isTablet = Boolean(context.conditions?.isTablet);
        const reducedMotion = Boolean(context.conditions?.reduce);
        const rotationScale = reducedMotion ? ROTATION_REDUCTION_FACTOR : 1;

        stage.style.perspective = reducedMotion ? REDUCED_PERSPECTIVE : `${perspective}px`;
        fit();

        const horizontalTween = gsap.to(track, {
          x: () => -(track.scrollWidth - window.innerWidth),
          ease: "none",
          scrollTrigger: {
            trigger: outer,
            start: "top top",
            end: () => `+=${Math.max(0, track.scrollWidth - window.innerWidth)}`,
            scrub: reducedMotion ? true : scrollSmoothing,
            invalidateOnRefresh: true,
          },
        });

        cardsRef.current.forEach((card, index) => {
          const wrapper = wrappersRef.current[index];
          if (!card || !wrapper) return;

          const total = images.length;
          const mid = Math.floor(total / 2);
          const step =
            (isMobile ? MOBILE_STEP : isTablet ? TABLET_STEP : DESKTOP_STEP) * verticalDrift;
          const offset = index < mid ? -((mid - index) * step) : (index - mid + 1) * step;
          const rotateXValue = (offset < 0 ? ROTATE_X_NEGATIVE : ROTATE_X_POSITIVE) * rotationScale;
          const rotateInValue =
            (isMobile ? MOBILE_ROTATE_IN : isTablet ? TABLET_ROTATE_IN : DESKTOP_ROTATE_IN) *
            rotationScale *
            rotationAmount;
          const rotateOutValue =
            (isMobile ? MOBILE_ROTATE_OUT : isTablet ? TABLET_ROTATE_OUT : DESKTOP_ROTATE_OUT) *
            rotationScale *
            rotationAmount;

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: wrapper,
              containerAnimation: horizontalTween,
              start: "left 100%",
              end: "right 0%",
              scrub: true,
            },
          });

          tl.fromTo(
            card,
            {
              rotateY: rotateInValue,
              rotateX: rotateXValue,
              opacity: 0.8,
              y: `${offset}vh`,
            },
            {
              rotateY: 0,
              rotateX: 0,
              opacity: 1,
              y: 0,
              ease: "none",
            },
          ).to(card, {
            rotateY: rotateOutValue,
            opacity: 0.9,
            y: `${-offset}vh`,
            ease: "none",
          });
        });
      },
    );

    fit();
    ScrollTrigger.refresh();

    return () => {
      ScrollTrigger.removeEventListener("refreshInit", fit);
      mm.revert();
    };
  }, [sources, images.length, rotationAmount, verticalDrift, scrollSmoothing, perspective]);

  return (
    <div ref={outerRef} className="rot-outer">
      <div ref={stickyRef} className="rot-sticky">
        <div ref={stageRef} className="rot-stage">
          <div ref={trackRef} className="rot-track">
            {images.map((image, index) => (
              <div
                key={image.src}
                ref={(element) => {
                  wrappersRef.current[index] = element;
                }}
                className="rot-wrap"
              >
                <button
                  type="button"
                  ref={(element) => {
                    cardsRef.current[index] = element;
                  }}
                  className="rot-card"
                  style={{ zIndex: images.length - index }}
                  onClick={(event) => onSelect?.(index, event.currentTarget)}
                >
                  <img src={image.src} alt="" />
                  <span>{image.text}</span>
                  <i className="work-go" aria-hidden="true">
                    <svg className="icon-arrow" viewBox="0 0 16 16">
                      <path
                        d="M2.5 8h10M9 4.5 12.5 8 9 11.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </i>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
