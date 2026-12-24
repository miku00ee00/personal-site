export default {
  plugins: {
    "@stylexjs/postcss-plugin": {
      include: ["src/app/terminal/**/*.{ts,tsx}"],
      useCSSLayers: true,
    },
  },
};
