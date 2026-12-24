import { checkDoc } from "#rules/check-doc";

export default {
  meta: { name: "repo" },
  rules: {
    "check-doc": checkDoc,
  },
};
