/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        blood: "#b3041b",
        coal: "#111111",
      },
      boxShadow: {
        card: "0 15px 40px rgba(179, 4, 27, 0.35)",
      },
      backgroundImage: {
        arena: "radial-gradient(circle at 20% 20%, rgba(179,4,27,0.4), transparent 45%), radial-gradient(circle at 80% 10%, rgba(255,255,255,0.08), transparent 30%), linear-gradient(135deg, #0a0a0a 0%, #1a0b0b 100%)",
      },
    },
  },
  plugins: [],
};
