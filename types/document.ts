/** A file on the Media → Documents page (documents_resources row). */
export type DocumentResource = {
  id: string;
  category: string;
  /** Display name with its extension, e.g. "Contract template.docx". */
  name: string;
  /** Bytes. */
  size: number;
  createdAt: string;
};
