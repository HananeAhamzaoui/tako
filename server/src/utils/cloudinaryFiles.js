
const cloudinary = require("../config/cloudinary");
const { Readable } = require("stream");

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
      ...(publicId ? { public_id: publicId } : {}),
      ...(format ? { format } : {}),
      overwrite: true,
    };

    const stream = cloudinary.uploader.upload_stream(
      options,
      (error, result) => {
        if (error) return reject(error);
        if (!result?.secure_url) {
          return reject(new Error("Cloudinary returned no file URL"));
        }

        resolve(result);
      },
    );

    Readable.from(buffer).pipe(stream);
  });

const uploadPdfBuffer = (buffer, options) =>
  uploadBuffer(buffer, {
    ...options,
    resourceType: "image",
    format: "pdf",
  });

const deleteCloudinaryFile = async (
  publicId,
  resourceType = "image",
) => {
  if (!publicId) return null;

  return cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
    invalidate: true,
  });
};

module.exports = {
  uploadBuffer,
  uploadPdfBuffer,
  deleteCloudinaryFile,
};
