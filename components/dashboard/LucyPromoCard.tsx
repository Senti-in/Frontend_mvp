"use client";
import React, { useEffect, useState } from "react";
import {
  imgLightToast,
  imgOverlayBlur,
  imgOverlayBlur1,
  imgImageRemovebgPreview11,
  imgComponentIcon1,
  imgComponentIcon2,
  imgComponentIcon3,
  imgComponentIcon4,
  imgComponentIcon5,
  imgEllipse14,
  imgVector,
  imgVector1,
} from "@/constants/images";

/* --- small subcomponents kept identical but responsive --- */
const ComponentIcon: React.FC = () => (
  <div className="relative w-2 h-2 md:w-5 md:h-5 flex-shrink-0">
    <div style={{ position: "absolute", inset: "8.33% 8.32% 8.33% 8.34%" }}>
      <img src={imgComponentIcon1} alt="" style={{ width: "100%", height: "100%" }} />
    </div>
    <div style={{ position: "absolute", inset: "12.5% 16.67% 70.83% 83.33%" }}>
      <img src={imgComponentIcon2} alt="" style={{ width: "100%", height: "100%" }} />
    </div>
    <div style={{ position: "absolute", bottom: "79.17%", left: "75%", right: "8.33%", top: "20.83%" }}>
      <img src={imgComponentIcon3} alt="" style={{ width: "100%", height: "100%" }} />
    </div>
    <div style={{ position: "absolute", inset: "70.83% 83.33% 20.83% 16.67%" }}>
      <img src={imgComponentIcon4} alt="" style={{ width: "100%", height: "100%" }} />
    </div>
    <div style={{ position: "absolute", bottom: "25%", left: "12.5%", right: "79.17%", top: "75%" }}>
      <img src={imgComponentIcon5} alt="" style={{ width: "100%", height: "100%" }} />
    </div>
  </div>
);

const ArrowIcon: React.FC = () => (
  <div className="w-2 h-2 md:w-4 md:h-4 flex items-center justify-center transform rotate-180">
    <div className="relative w-3.5 h-3.5 md:w-4 md:h-4">
      <div style={{ position: "absolute", bottom: "20.83%", left: "20.83%", right: "50%", top: "20.83%" }}>
        <img src={imgVector} alt="" style={{ width: "100%", height: "100%" }} />
      </div>
      <div style={{ position: "absolute", bottom: "50%", left: "20.83%", right: "20.83%", top: "50%" }}>
        <img src={imgVector1} alt="" style={{ width: "100%", height: "100%" }} />
      </div>
    </div>
  </div>
);

/* --- Charts preserved but made responsive (smaller on mobile) --- */
const PortfolioChart: React.FC = () => (
  <div className="w-[100px] h-[60px] md:w-[200px] md:h-[140px] flex items-center justify-center">
    <svg width="200" height="140" viewBox="0 0 200 140" className="w-full h-full">
      <defs>
        <linearGradient id="portfolioGradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="rgba(101, 139, 236, 0.8)" />
          <stop offset="100%" stopColor="rgba(101, 139, 236, 0.1)" />
        </linearGradient>
      </defs>
      <line x1="20" y1="10" x2="20" y2="110" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
      <line x1="20" y1="110" x2="190" y2="110" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
      <text x="15" y="15" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="end">$10K</text>
      <text x="15" y="45" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="end">$7.5K</text>
      <text x="15" y="75" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="end">$5K</text>
      <text x="15" y="105" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="end">$2.5K</text>
      <text x="50" y="125" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="middle">Jan</text>
      <text x="90" y="125" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="middle">Mar</text>
      <text x="130" y="125" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="middle">May</text>
      <text x="170" y="125" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="middle">Jul</text>
      <line x1="20" y1="40" x2="190" y2="40" stroke="rgba(255,255,255,0.1)" strokeWidth="0.5" strokeDasharray="2,2" />
      <line x1="20" y1="70" x2="190" y2="70" stroke="rgba(255,255,255,0.1)" strokeWidth="0.5" strokeDasharray="2,2" />
      <line x1="20" y1="100" x2="190" y2="100" stroke="rgba(255,255,255,0.1)" strokeWidth="0.5" strokeDasharray="2,2" />
      <polyline
        points="30,85 50,65 70,75 100,45 130,55 160,35 170,40"
        fill="none"
        stroke="rgba(101, 139, 236, 1)"
        strokeWidth="2"
        className="chartLine"
      />
      <polygon
        points="30,85 50,65 70,75 100,45 130,55 160,35 170,40 170,110 30,110"
        fill="url(#portfolioGradient)"
        className="chartArea"
      />
      <circle cx="170" cy="40" r="3" fill="rgba(101, 139, 236, 1)" className="chartDot" />
      <text x="170" y="25" fill="rgba(101, 139, 236, 1)" fontSize="9" fontWeight="600" textAnchor="end" className="chartStat">+24.5%</text>
    </svg>
  </div>
);

const YieldChart: React.FC = () => (
  <div className="w-[100px] h-[60px] md:w-[200px] md:h-[140px] flex items-center justify-center">
    <svg width="200" height="140" viewBox="0 0 200 140" className="w-full h-full">
      <defs>
        <linearGradient id="yieldGradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="rgba(0, 211, 123, 0.8)" />
          <stop offset="100%" stopColor="rgba(0, 211, 123, 0.1)" />
        </linearGradient>
      </defs>
      <line x1="20" y1="10" x2="20" y2="110" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
      <line x1="20" y1="110" x2="190" y2="110" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
      <text x="15" y="15" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="end">15%</text>
      <text x="15" y="45" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="end">12%</text>
      <text x="15" y="75" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="end">9%</text>
      <text x="15" y="105" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="end">6%</text>
      <text x="50" y="125" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="middle">Q1</text>
      <text x="90" y="125" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="middle">Q2</text>
      <text x="130" y="125" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="middle">Q3</text>
      <text x="170" y="125" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="middle">Q4</text>
      <line x1="20" y1="40" x2="190" y2="40" stroke="rgba(255,255,255,0.1)" strokeWidth="0.5" strokeDasharray="2,2" />
      <line x1="20" y1="70" x2="190" y2="70" stroke="rgba(255,255,255,0.1)" strokeWidth="0.5" strokeDasharray="2,2" />
      <line x1="20" y1="100" x2="190" y2="100" stroke="rgba(255,255,255,0.1)" strokeWidth="0.5" strokeDasharray="2,2" />
      <polyline
        points="30,105 50,90 70,75 90,60 110,50 130,40 160,30"
        fill="none"
        stroke="rgba(0, 211, 123, 1)"
        strokeWidth="2"
        className="chartLine"
      />
      <polygon
        points="30,105 50,90 70,75 90,60 110,50 130,40 160,30 160,110 30,110"
        fill="url(#yieldGradient)"
        className="chartArea"
      />
      <circle cx="160" cy="30" r="3" fill="rgba(0, 211, 123, 1)" className="chartDot" />
      <text x="160" y="20" fill="rgba(0, 211, 123, 1)" fontSize="9" fontWeight="600" textAnchor="end" className="chartStat">14.2% APY</text>
    </svg>
  </div>
);

const MarketChart: React.FC = () => (
  <div className="w-[100px] h-[60px] md:w-[200px] md:h-[140px] flex items-center justify-center">
    <svg width="200" height="140" viewBox="0 0 200 140" className="w-full h-full">
      <defs>
        <linearGradient id="marketGradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="rgba(39, 170, 225, 0.8)" />
          <stop offset="100%" stopColor="rgba(39, 170, 225, 0.1)" />
        </linearGradient>
      </defs>
      <line x1="20" y1="10" x2="20" y2="110" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
      <line x1="20" y1="110" x2="190" y2="110" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
      <text x="15" y="15" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="end">100</text>
      <text x="15" y="45" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="end">75</text>
      <text x="15" y="75" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="end">50</text>
      <text x="15" y="105" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="end">25</text>
      <text x="45" y="125" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="middle">Mon</text>
      <text x="75" y="125" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="middle">Tue</text>
      <text x="105" y="125" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="middle">Wed</text>
      <text x="135" y="125" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="middle">Thu</text>
      <text x="165" y="125" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="middle">Fri</text>
      <line x1="20" y1="40" x2="190" y2="40" stroke="rgba(255,255,255,0.1)" strokeWidth="0.5" strokeDasharray="2,2" />
      <line x1="20" y1="70" x2="190" y2="70" stroke="rgba(255,255,255,0.1)" strokeWidth="0.5" strokeDasharray="2,2" />
      <line x1="20" y1="100" x2="190" y2="100" stroke="rgba(255,255,255,0.1)" strokeWidth="0.5" strokeDasharray="2,2" />
      <rect x="30" y="75" width="20" height="30" fill="rgba(39, 170, 225, 0.6)" className="chartBar" />
      <rect x="55" y="55" width="20" height="50" fill="rgba(39, 170, 225, 0.6)" className="chartBar" />
      <rect x="80" y="65" width="20" height="40" fill="rgba(39, 170, 225, 0.6)" className="chartBar" />
      <rect x="105" y="45" width="20" height="60" fill="rgba(39, 170, 225, 0.6)" className="chartBar" />
      <rect x="130" y="35" width="20" height="70" fill="rgba(39, 170, 225, 0.6)" className="chartBar" />
      <text x="175" y="25" fill="rgba(39, 170, 225, 1)" fontSize="9" fontWeight="600" textAnchor="end" className="chartStat">+87%</text>
    </svg>
  </div>
);

const SecurityVisual: React.FC = () => (
  <div className="w-[150px] h-[110px] md:w-[200px] md:h-[140px] flex items-center justify-center">
    <svg width="200" height="140" viewBox="0 0 200 140" className="w-full h-full">
      <rect x="30" y="20" width="140" height="90" rx="8" fill="rgba(101,139,236,0.07)" stroke="rgba(101,139,236,0.25)" strokeWidth="1" />
      <circle cx="100" cy="50" r="30" fill="none" stroke="rgba(101,139,236,0.25)" strokeWidth="2" className="chartCircle" />
      <circle cx="100" cy="50" r="22" fill="none" stroke="rgba(101,139,236,0.45)" strokeWidth="2" className="chartCircle" />
      <circle cx="100" cy="50" r="14" fill="rgba(101,139,236,0.16)" className="chartCircle" />
      <path d="M 88 50 L 95 57 L 112 42" fill="none" stroke="rgba(0, 211, 123, 1)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="checkMark" />
      <text x="100" y="85" fill="rgba(255,255,255,0.9)" fontSize="10" fontWeight="600" textAnchor="middle" className="chartStat">99.9%</text>
      <text x="100" y="100" fill="rgba(255,255,255,0.6)" fontSize="8" textAnchor="middle" className="axisLabel">Uptime</text>
    </svg>
  </div>
);

/* ---------- Main component (responsive sizing + overflow containment) ---------- */
const LucyPromoCard: React.FC = () => {
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    {
      title: "Meet Lucy - Your AI Yield Expert",
      description: "Get intelligent staking recommendations and maximize your earnings with AI-powered strategies.",
      buttonText: "Stake now",
    },
    {
      title: "Smart Portfolio Management",
      description: "Let Lucy optimize your crypto portfolio with advanced analytics and risk assessment algorithms.",
      buttonText: "Explore",
    },
    {
      title: "Automated Yield Farming",
      description: "Discover the best DeFi opportunities and earn passive income with AI-driven yield optimization.",
      buttonText: "Get started",
    },
    {
      title: "Real-time Market Insights",
      description: "Stay ahead with instant notifications and personalized recommendations based on market trends.",
      buttonText: "Learn more",
    },
    {
      title: "Secure & Transparent",
      description: "Your assets are protected with enterprise-grade security while maintaining full transparency.",
      buttonText: "View details",
    },
  ];

  const totalSlides = slides.length;
  const SLIDE_DURATION = 5000;

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((s) => (s + 1) % totalSlides);
    }, SLIDE_DURATION);
    return () => clearInterval(interval);
  }, [totalSlides]);

  const goToSlide = (idx: number) => {
    if (idx !== currentSlide) setCurrentSlide(idx);
  };

  // percentage each slide occupies of the track (so each slide visually equals 100% of container)
  const slidePercent = 100 / totalSlides;

  return (
    <div className="relative px-1 py-3 md:p-8 rounded-lg overflow-hidden w-full mx-auto">
      {/* Background overlays */}
      <div className="absolute inset-0 pointer-events-none rounded-lg">
        <div className="absolute inset-0 opacity-[0.54] overflow-hidden rounded-lg">
          <img src={imgLightToast} alt="" className="absolute" style={{ height: "440.77%", width: "138.7%", left: 0, top: "-170.39%" }} />
        </div>
        <div className="absolute inset-0 bg-black/30 rounded-lg" />
      </div>

      <div className="absolute right-[6%] top-[-18%] w-[220px] h-[160px] md:w-[280px] md:h-[200px] opacity-60 z-10 pointer-events-none">
        <img src={imgOverlayBlur} alt="" className="w-full h-full" />
      </div>
      <div className="absolute left-[-4%] bottom-[8%] w-[160px] h-[160px] md:w-[200px] md:h-[200px] opacity-50 z-10 pointer-events-none">
        <img src={imgOverlayBlur1} alt="" className="w-full h-full" />
      </div>

      {/* ---------- Carousel container & track ---------- */}
      <div className="relative z-20 overflow-hidden w-full max-w-[350px] xs:max-w-md  sm:max-w-xl md:max-w-xl lg:max-w-3xl xl:max-w-full">
        <div
          className="flex transition-transform duration-600 ease-[cubic-bezier(0.4,0,0.2,1)]"
          // track width = totalSlides * 100% of container
          style={{
            width: `${totalSlides * 100}%`,
            transform: `translateX(-${currentSlide * slidePercent}%)`,
          }}
        >
          {slides.map((slide, idx) => (
            /* slide width is a percentage of the track so it equals exactly one container width */
            <div
              key={idx}
              className="relative flex items-center w-fit"
              style={{
                width: `${slidePercent}%`,
                flexShrink: 0,
                overflow: "hidden", // important — keeps absolute visuals inside each slide
                minHeight: 1,
              }}
            >
              {/* slide visual: image or SVG */}
              <div className="max-lg:hidden">
                {idx === 0 ? (
                <div className="absolute right-[4%] top-1/2 transform -translate-y-1/2 w-[140px] h-[140px] md:w-[180px] md:h-[180px] z-10 pointer-events-none overflow-hidden">
                  <img src={imgImageRemovebgPreview11} alt="Lucy" className="" />
                </div>
              ) : (
                <div className="absolute right-[4%] top-1/2 transform -translate-y-1/2 w-[160px] h-[110px] md:w-[200px] md:h-[140px] z-10 pointer-events-none">
                  {idx === 1 && <PortfolioChart />}
                  {idx === 2 && <YieldChart />}
                  {idx === 3 && <MarketChart />}
                  {idx === 4 && <SecurityVisual />}
                </div>
              )}

              </div>
              {/* slide content */}
              <div className="w-full max-sm:max-w-[350px] sm:max-w-md md:max-w-md  xl:max-w-full z-20 px-3 py-2">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2 md:gap-3">
                    <div className="flex items-center gap-2">
                      <ComponentIcon />
                      <p className="uppercase tracking-[1px] text-[6px] md:text-[11px] font-semibold text-white/80">Powered by Lucy AI</p>
                    </div>
                  </div>

                  <div>
                    <h3 className="md:text-2xl font-extrabold text-white leading-[1.15]">{slide.title}</h3>
                    <p className="mt-1 md:mt-2 text-[10px] md:text-sm text-white/85 max-w-sm md:max-w-[550px]">{slide.description}</p>
                  </div>

                  <button
                    className="flex w-fit items-center gap-2 md:gap-3 bg-white rounded-lg px-5 md:px-8 py-1.5 md:py-3 mt-0 hover:bg-gray-100 transition transform hover:-translate-y-0.5"
                    type="button"
                  >
                    <span className="font-semibold text-xs sm:text-base text-black">{slide.buttonText}</span>
                    <ArrowIcon />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Dots */}
      <div className="absolute bottom-2 md:bottom-6 left-1/2 -translate-x-1/2 z-30 flex gap-2 items-center">
        {slides.map((_, i) => {
          const active = i === currentSlide;
          return (
            <button
              key={i}
              onClick={() => goToSlide(i)}
              aria-label={`Go to slide ${i + 1}`}
              className="p-0 m-0 border-none bg-transparent cursor-pointer transform transition-transform hover:scale-110"
            >
              {active ? (
                <div className="relative h-1 md:h-1.5 w-3 md:w-4 rounded-full bg-white">
                  <div
                    className="absolute top-0 left-0 h-1 md:h-1.5 bg-zinc-400 rounded-l-sm"
                    style={{
                      width: "0",
                      animation: `fillProgress ${SLIDE_DURATION}ms linear forwards`,
                    }}
                  />
                </div>
              ) : (
                <div className="w-2 h-2 md:w-1.5 md:h-1.5 bg-white/40 rounded-full" />
              )}
            </button>
          );
        })}
      </div>

      {/* optional decorative ellipse (commented) */}
      {/* <img src={imgEllipse14} alt="" className="absolute right-4 top-4 w-6 h-6 opacity-40 pointer-events-none z-0" /> */}

      <style jsx>{`
        .chartLine {
          animation: drawLine 1s ease-out forwards;
          stroke-dasharray: 200;
          stroke-dashoffset: 200;
        }
        @keyframes drawLine { to { stroke-dashoffset: 0; } }
        .chartArea { animation: fadeInArea 0.8s ease-out 0.3s forwards; opacity: 0; }
        @keyframes fadeInArea { to { opacity: 1; } }
        .chartDot { animation: scaleIn 0.4s ease-out 1s forwards; transform: scale(0); transform-origin: center; }
        @keyframes scaleIn { to { transform: scale(1); } }
        .chartBar { animation: growBar 0.6s ease-out forwards; transform-origin: bottom; transform: scaleY(0); }
        @keyframes growBar { to { transform: scaleY(1); } }
        .checkMark { animation: drawCheck 0.6s ease-out 0.3s forwards; stroke-dasharray: 50; stroke-dashoffset: 50; }
        @keyframes drawCheck { to { stroke-dashoffset: 0; } }
        .axisLabel { font-family: Inter, sans-serif; opacity: 0; animation: fadeInText 0.6s ease-out 0.4s forwards; }
        .chartStat { font-family: Inter, sans-serif; opacity: 0; animation: fadeInText 0.8s ease-out 0.6s forwards; }
        @keyframes fadeInText { to { opacity: 1; } }
        .chartCircle { animation: scaleInCircle 0.5s ease-out forwards; transform-origin: center; transform: scale(0); }
        @keyframes scaleInCircle { to { transform: scale(1); } }
        @keyframes fillProgress { 0% { width: 0; } 100% { width: 11px; } }
      `}</style>
    </div>
  );
};

export default LucyPromoCard;
