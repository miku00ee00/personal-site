import "server-only";
import type { BlockDocument } from "#lib/shared/content/document.schema";

import {
  renderArticleDocument,
  renderDocument,
} from "./document-render.service";

export const renderCachedDocument = async (document: BlockDocument) => {
  "use cache";
  return renderDocument(document);
};
export const renderCachedArticle = async (document: BlockDocument) => {
  "use cache";
  return renderArticleDocument(document);
};
