import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        darkbg: "#0B0F19",
        darksurface: {
          DEFAULT: "#121926",
          card: "#162032",
          border: "#1F293D",
        },
        ink: {
          DEFAULT: "#0f101a",
          black: "#0f101a",
        },
        cloud: {
          gray: "#f1f3f6",
        },
        mist: {
          gray: "#c7c7c7",
        },
        pebble: {
          gray: "#b8b8b8",
        },
        stone: {
          DEFAULT: "#777885",
        },
        tangerine: {
          DEFAULT: "#ff8a00",
          hover: "#f08200",
        },
        hotpink: {
          DEFAULT: "#ff54bb",
          hover: "#f245ad",
        },
        sky: {
          tint: "#99eeff",
        },
        coral: {
          edge: "#ff8465",
        },
        // 로또 5색 캔디 볼 팔레트 (Rainbow 감성 강화)
        candy: {
          yellow: "#FFCC00",
          blue: "#5AC8FA",
          pink: "#FF4981",
          gray: "#A8B1C2",
          mint: "#34C759",
        },
      },
      borderRadius: {
        card: "32px",
        button: "40px",
        pill: "50px",
        max: "100px",
      },
      fontFamily: {
        rounded: ["Nunito", "SF Pro Rounded", "ui-sans-serif", "sans-serif"],
      },
      boxShadow: {
        insetGlass: "rgba(255, 255, 255, 0.4) 0px 4px 20px 0px inset",
        pillFloat: "0 12px 28px -6px rgba(15, 16, 26, 0.12)",
      },
      backgroundImage: {
        "cotton-sky": "radial-gradient(94.9% 94.9% at 50% 100%, #94ffe8 0%, #e9e2f6 35%, #f1f3f6 100%)",
        "lavender-mist": "radial-gradient(100% 100% at 50% 100%, #a1cbfd 0%, #e0e5ff 33%, #f1f3f6 100%)",
        "prism-wash": "linear-gradient(180deg, #75e6ff 0%, #fff0f0 8%, #fef0ff 14%, #fff7f0 21%, #eeebff 29%, #f6ebff 37%, #ffffff 47%, #e5f1ff 67%, #ffffff 100%)",
        "coral-edge": "linear-gradient(270deg, #ff8465 0%, #ff62a3 100%)",
      },
    },
  },
  plugins: [],
};

export default config;
