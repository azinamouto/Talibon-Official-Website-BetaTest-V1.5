import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Globe } from "lucide-react";
import styles from "./Hero.module.css";

interface HeroProps {
  overrideTitle?: string;
  overrideSubtitle?: string;
}
const HERO_VIDEO_URL = "https://talibon.gov.ph/wp-content/uploads/2025/11/AQNfA76VxqBsdOkCQGUI91qEDtBLVfxVALb-H9LBY6HdxHPZYsDhTPqmq4uncItBA1u5CUFmq7KAQA3usI2om9XI_dJCwqeJLyINzeVU7fug1A.mp4";

const Hero: React.FC<HeroProps> = ({
  overrideTitle,
  overrideSubtitle,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  const [isMuted, setIsMuted] = useState(false);
  const userWantsAudioRef = useRef(true);
  const isHeroInViewRef = useRef(true);
  const playbackRequestRef = useRef(0);

  const syncAudio = useCallback((muted: boolean) => {
    setIsMuted(muted);
    window.dispatchEvent(new CustomEvent("hero-audio-sync", { detail: { muted } }));
  }, []);

  const startVideo = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;

    const request = ++playbackRequestRef.current;
    const muted = !userWantsAudioRef.current || !isHeroInViewRef.current;
    video.muted = muted;
    syncAudio(muted);

    try {
      await video.play();
      if (request === playbackRequestRef.current) syncAudio(video.muted);
    } catch {
      if (request !== playbackRequestRef.current) return;
      // Keep the video playing if the browser requires a gesture for sound.
      // Retain the audio preference so the next interaction can enable it.
      video.muted = true;
      syncAudio(true);
      if (!muted) await video.play().catch(() => {});
    }
  }, [syncAudio]);

  useEffect(() => {
    const video = videoRef.current;
    const section = sectionRef.current;
    if (!video || !section) return;

    video.defaultMuted = false;
    video.playsInline = true;
    void startVideo();

    const handleCanPlay = () => { void startVideo(); };
    const handleInteraction = (event: Event) => {
      if (event.target instanceof Element && event.target.closest("[data-hero-audio-control]")) return;
      if (userWantsAudioRef.current && isHeroInViewRef.current && video.muted) {
        void startVideo();
      }
    };
    const handleAudioToggle = (event: Event) => {
      const muted = (event as CustomEvent<{ muted?: boolean }>).detail?.muted;
      if (typeof muted !== "boolean") return;
      userWantsAudioRef.current = !muted;
      void startVideo();
    };
    const observer = new IntersectionObserver(([entry]) => {
      const visible = entry.isIntersecting;
      if (visible === isHeroInViewRef.current) return;
      isHeroInViewRef.current = visible;
      if (visible) {
        void startVideo();
      } else {
        ++playbackRequestRef.current;
        video.muted = true;
        syncAudio(true);
      }
    }, { threshold: 0.15 });

    observer.observe(section);
    video.addEventListener("canplay", handleCanPlay);
    window.addEventListener("click", handleInteraction);
    window.addEventListener("touchend", handleInteraction, { passive: true });
    window.addEventListener("keydown", handleInteraction);
    window.addEventListener("hero-audio-toggle", handleAudioToggle);

    return () => {
      ++playbackRequestRef.current;
      observer.disconnect();
      video.removeEventListener("canplay", handleCanPlay);
      window.removeEventListener("click", handleInteraction);
      window.removeEventListener("touchend", handleInteraction);
      window.removeEventListener("keydown", handleInteraction);
      window.removeEventListener("hero-audio-toggle", handleAudioToggle);
      video.muted = true;
      window.dispatchEvent(new CustomEvent("hero-audio-sync", { detail: { muted: true } }));
    };
  }, [startVideo, syncAudio]);

  return (
    <section
      ref={sectionRef}
      id="home"
      className={styles.hero}
    >
      {/* BACKGROUND VIDEO */}
      <div className="absolute inset-0 z-0 overflow-hidden bg-black">
        <video
          ref={videoRef}
          autoPlay
          muted={isMuted}
          loop
          playsInline
          preload="metadata"
          disablePictureInPicture
          aria-hidden="true"
          onLoadedMetadata={() => {
            console.log("[Hero] Metadata loaded");
          }}
          onLoadedData={() => {
            console.log("[Hero] Video data loaded");
          }}
          onCanPlay={() => {
            console.log("[Hero] Video can play");
          }}
          onPlaying={() => {
            console.log("[Hero] Video playing");
          }}
          onError={(event) => {
            console.error(
              "[Hero] Video error:",
              event.currentTarget.error
            );

            console.error(
              "[Hero] Video path:",
              HERO_VIDEO_URL
            );
          }}
          className="absolute inset-0 w-full h-full min-w-full min-h-full object-cover object-center"
        >
          <source
            src={HERO_VIDEO_URL}
            type="video/mp4"
          />

          Your browser does not support HTML5 video.
        </video>

        <div className="absolute inset-0 z-10 pointer-events-none bg-[linear-gradient(100deg,rgba(2,15,38,0.82)_0%,rgba(2,15,38,0.5)_55%,rgba(2,15,38,0.12)_100%)]" />
      </div>

      {/* HERO CONTENT */}
      <div className="site-container relative z-20 text-left my-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">

          <motion.div
            initial={{
              opacity: 0,
              x: -40,
            }}
            animate={{
              opacity: 1,
              x: 0,
            }}
            transition={{
              duration: 0.8,
            }}
            className={`lg:col-span-12 flex flex-col items-start ${styles.content}`}
          >
            {/* Tagline */}
            <div className={styles.eyebrow}>
              <Globe
                size={16}
                className="text-[#4FA8D8] shrink-0 filter drop-shadow"
              />

              <span>
                Home of the Most Illustrious Son of Bohol
              </span>
            </div>

            {/* TALIBOOM */}
            <h2
              className={styles.tagline}
              style={{
                fontFamily: "'Outfit', sans-serif",
              }}
            >
              #TALIBOOM!
            </h2>

            {/* Main Heading */}
            <h1
              className={styles.title}
              style={{
                fontFamily: "'Outfit', sans-serif",
              }}
            >
              {overrideTitle || (
                <>
                  Seafood Terminal
                  <br />

                  <span className={styles.accent}>
                    & Eco-Agri Hub.
                  </span>
                </>
              )}
            </h1>

            {/* Description */}
            <p
              className={styles.description}
              style={{
                fontFamily:
                  "'Plus Jakarta Sans', sans-serif",
              }}
            >
              {overrideSubtitle ||
                "Fishing and farming shape daily life here on the northern coast of Bohol. From the reefs of Danajon Bank to Holy Trinity Cathedral, there is plenty to discover in Talibon."}
            </p>

          </motion.div>

        </div>
      </div>
    </section>
  );
};

export default Hero;
