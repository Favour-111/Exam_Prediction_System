/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          dark: "#061E29",
          DEFAULT: "#061E29",
          50: "#0D3A4D",
          100: "#0A2E3D",
        },
        secondary: {
          dark: "#1D546D",
          DEFAULT: "#1D546D",
          light: "#2A6B8A",
        },
        accent: {
          DEFAULT: "#5F9598",
          light: "#7AB0B3",
          dark: "#4A7A7D",
        },
        background: {
          DEFAULT: "#F3F4F4",
          light: "#FFFFFF",
          card: "rgba(255, 255, 255, 0.8)",
        },
      },
      fontFamily: {
        sans: ["Poppins", "Inter", "sans-serif"],
      },
      borderRadius: {
        xl: "12px",
        "2xl": "16px",
        "3xl": "20px",
      },
      boxShadow: {
        glass: "0 8px 32px 0 rgba(6, 30, 41, 0.1)",
        card: "0 4px 20px 0 rgba(6, 30, 41, 0.08)",
        hover: "0 12px 40px 0 rgba(6, 30, 41, 0.15)",
      },
      backdropBlur: {
        glass: "10px",
      },
      animation: {
        "fade-in": "fadeIn 0.5s ease-out",
        "slide-up": "slideUp 0.5s ease-out",
        "slide-in": "slideIn 0.3s ease-out",
        "pulse-soft": "pulseSoft 2s infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { transform: "translateY(20px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        slideIn: {
          "0%": { transform: "translateX(-20px)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.7" },
        },
      },
    },
  },
  plugins: [],
};
