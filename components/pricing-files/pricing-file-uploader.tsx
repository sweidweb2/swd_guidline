"use client";

import {
  confirmPricingFileUpload,
  createPricingFileUpload,
  discardPricingFileUpload,
} from "@/actions/pricing-files";
import {
  FileUploader,
  type FileUploadConfig,
} from "@/components/files/file-uploader";
import {
  PRICING_FILE_ACCEPT,
  PRICING_FILE_LIMITS,
  PRICING_FILE_TYPES_LABEL,
  PRICING_FILES_BUCKET,
} from "@/constants/pricing-files";
import { checkPricingFile } from "@/validations/pricing-file";

const CONFIG: FileUploadConfig = {
  bucket: PRICING_FILES_BUCKET,
  accept: PRICING_FILE_ACCEPT,
  typesLabel: PRICING_FILE_TYPES_LABEL,
  limits: PRICING_FILE_LIMITS,
  owner: "pricing",
  noun: "file",
  check: checkPricingFile,
};

/** Drop zone + upload queue for a pricing's files. */
export function PricingFileUploader({
  pricingId,
  fileCount,
}: {
  pricingId: string;
  /** Files the pricing already has (for the 30-file cap). */
  fileCount: number;
}) {
  return (
    <FileUploader
      config={CONFIG}
      fileCount={fileCount}
      steps={{
        prepare: (file) => createPricingFileUpload({ pricingId, ...file }),
        confirm: (upload) => confirmPricingFileUpload({ pricingId, ...upload }),
        discard: (path) => discardPricingFileUpload({ pricingId, path }),
      }}
    />
  );
}
