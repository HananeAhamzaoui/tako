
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
  } catch (error) {
    console.error("Upload failed:", error);
  }
}

test();
