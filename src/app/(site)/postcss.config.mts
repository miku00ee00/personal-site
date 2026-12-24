export default {
  plugins: {
    "@stylexjs/postcss-plugin": {
      include: ["src/app/[(]site[)]/**/*.{ts,tsx}"],
      useCSSLayers: true,
    },
  },
};
