export default {
  plugins: {
    "@stylexjs/postcss-plugin": {
      include: [
        "src/app/terminal/**/*.{ts,tsx}",
        "src/components/**/*.{ts,tsx}",
      ],
      useCSSLayers: true,
    },
  },
};
