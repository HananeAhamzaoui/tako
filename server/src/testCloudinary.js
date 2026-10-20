
require("dotenv").config();

const cloudinary = require("./config/cloudinary");

async function test() {
  try {
    const result = await cloudinary.uploader.upload(
      "https://res.cloudinary.com/demo/image/upload/getting-started/shoes.jpg",
      {
        folder: "test",
      }
    );

    console.log("Upload successful!");
    console.log("URL:", result.secure_url);
    console.log("Public ID:", result.public_id);
  } catch (error) {
    console.error("Upload failed:", error);
  }
}

test();
