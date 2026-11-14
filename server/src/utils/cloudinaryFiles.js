
const cloudinary = require("../config/cloudinary");
const { Readable } = require("stream");

// =====================================================
// UPLOAD BUFFER
// AUTHENTICATED DELIVERY - PRIVATE DOCUMENTS
// =====================================================

const uploadBuffer = (
  buffer,
  {
    folder,
    publicId,
    resourceType = "image",
    format,
  },
) =>
  new Promise((resolve, reject) => {
    if (!buffer || !Buffer.isBuffer(buffer)) {
      return reject(new Error("A valid file buffer is required"));
    }

    if (!folder) {
      return reject(new Error("Cloudinary folder is required"));
    }

    const options = {
      folder,
      resource_type: resourceType,

      // IMPORTANT: Protect the uploaded file
      type: "authenticated",

      ...(publicId ? { public_id: publicId } : {}),
      ...(format ? { format } : {}),

      overwrite: true,
    };

    const stream = cloudinary.uploader.upload_stream(
      options,
      (error, result) => {
        if (error) return reject(error);

        if (!result?.public_id) {
          return reject(
            new Error("Cloudinary returned no public ID"),
          );
        }

        resolve(result);
      },
    );

    Readable.from(buffer).pipe(stream);
  });

// =====================================================
// UPLOAD PDF
// =====================================================

const uploadPdfBuffer = (buffer, options) =>
  uploadBuffer(buffer, {
    ...options,
    resourceType: "image",
    format: "pdf",
  });

// =====================================================
// DELETE CLOUDINARY FILE
//
// deliveryType:
// - "upload"        = Existing public files
// - "authenticated" = New protected files
// =====================================================

const deleteCloudinaryFile = async (
  publicId,
  resourceType = "image",
  deliveryType = "upload",
) => {
  if (!publicId) return null;

  return cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
    type: deliveryType,
    invalidate: true,
  });
};

// =====================================================
// EXPORTS
// =====================================================

module.exports = {
  uploadBuffer,
  uploadPdfBuffer,
  deleteCloudinaryFile,
};
