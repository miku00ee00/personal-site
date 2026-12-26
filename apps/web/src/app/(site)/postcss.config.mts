export default {
  plugins: {
    "@stylexjs/postcss-plugin": {
      include: [
        "src/app/[(]site[)]/**/*.{ts,tsx}",
        "src/components/**/*.{ts,tsx}",
      ],
      useCSSLayers: true,
    },
  },
};
