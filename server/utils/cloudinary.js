import { v2 as cloudinary } from 'cloudinary'
import { env } from '../config/env.js'

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
})

/**
 * Upload an in-memory image buffer to Cloudinary.
 * Reuse this for event banners by passing a different folder.
 */
export function uploadBufferToCloudinary(buffer, folder = 'eventhive') {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image' },
      (error, result) => {
        if (error) return reject(error)
        if (!result?.secure_url) return reject(new Error('Cloudinary did not return a secure URL.'))
        resolve(result)
      },
    )

    uploadStream.end(buffer)
  })
}
