import * as Schema from "effect/Schema";

const base64Json = Schema.StringFromBase64Url.pipe(
  Schema.decodeTo(Schema.fromJsonString(Schema.Unknown)),
);
export const encode = Schema.encodeSync(base64Json);
export const decode = Schema.decodeUnknownOption(base64Json);
