import JSZip from "jszip";

export async function downloadDocumentsAsZip({
  documents = [],
  getFileUrl,
  documentType = "documents",
}) {
  if (!Array.isArray(documents)) {
    throw new Error("INVALID_DOCUMENTS");
  }

  if (typeof getFileUrl !== "function") {
    throw new Error("INVALID_FILE_URL_FUNCTION");
  }

  const files = documents.filter((item) => {
    if (!item) {
      return false;
    }

    return Boolean(
      item.image || item.file || item.fileUrl || item.url || item.path,
    );
  });

  if (!files.length) {
    throw new Error("NO_FILES");
  }

  const zip = new JSZip();

  const usedNames = new Set();

  let addedFiles = 0;

  for (let index = 0; index < files.length; index++) {
    const item = files[index];

    const fileUrl = getFileUrl(item);

    if (!fileUrl) {
      continue;
    }

    try {
      const response = await fetch(fileUrl);

      if (!response.ok) {
        console.error("ZIP DOWNLOAD FAILED:", response.status, item?._id);

        continue;
      }

      const blob = await response.blob();

      let filename =
        String(
          item.image ||
            item.file ||
            item.fileUrl ||
            item.url ||
            item.path ||
            "",
        )
          .split("/")
          .pop()
          ?.split("?")[0] || "";

      if (!filename) {
        filename = `${documentType}_${item._id || index + 1}`;
      }

      // ---------------------------------------------------
      // MAKE FILENAME UNIQUE
      // ---------------------------------------------------

      let finalName = filename;

      if (usedNames.has(finalName)) {
        const dotIndex = filename.lastIndexOf(".");

        if (dotIndex > 0) {
          const name = filename.substring(0, dotIndex);

          const extension = filename.substring(dotIndex);

          finalName = `${name}_${index + 1}${extension}`;
        } else {
          finalName = `${filename}_${index + 1}`;
        }
      }

      usedNames.add(finalName);

      zip.file(finalName, blob);

      addedFiles++;
    } catch (error) {
      console.error("ZIP FILE ERROR:", item, error);
    }
  }

  if (!addedFiles) {
    throw new Error("NO_FILES_DOWNLOADED");
  }

  // =====================================================
  // GENERATE ZIP
  // =====================================================

  const zipBlob = await zip.generateAsync({
    type: "blob",
    mimeType: "application/zip",
    compression: "DEFLATE",
    compressionOptions: {
      level: 6,
    },
  });

  // =====================================================
  // DOWNLOAD
  // =====================================================

  const url = URL.createObjectURL(zipBlob);

  const link = document.createElement("a");

  link.href = url;

  link.download = `${documentType}.zip`;

  document.body.appendChild(link);

  link.click();

  link.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);

  return addedFiles;
}
