/**
 * Client-side native image compression helper using HTML5 Canvas API.
 * Downscales large images and compresses quality iteratively to achieve size <= maxSizeBytes.
 */
export async function compressImageFile(file: File, maxSizeBytes: number): Promise<File> {
  if (!file.type.startsWith("image/")) {
    return file
  }
  if (file.size <= maxSizeBytes) {
    return file
  }

  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.readAsDataURL(file)

    reader.onload = (event) => {
      const img = new Image()
      img.src = event.target?.result as string

      img.onload = () => {
        const canvas = document.createElement("canvas")
        let width = img.width
        let height = img.height

        const MAX_DIMENSION = 1920
        if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
          if (width > height) {
            height = Math.round((height * MAX_DIMENSION) / width)
            width = MAX_DIMENSION
          } else {
            width = Math.round((width * MAX_DIMENSION) / height)
            height = MAX_DIMENSION
          }
        }

        canvas.width = width
        canvas.height = height

        const ctx = canvas.getContext("2d")
        if (!ctx) {
          return resolve(file)
        }

        ctx.drawImage(img, 0, 0, width, height)

        let quality = 0.85

        const compress = () => {
          const mimeType = file.type === "image/png" ? "image/jpeg" : file.type || "image/jpeg"
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                return resolve(file)
              }

              if (blob.size <= maxSizeBytes || quality <= 0.35) {
                const compressedFile = new File([blob], file.name, {
                  type: blob.type || mimeType,
                  lastModified: Date.now()
                })
                resolve(compressedFile)
              } else {
                quality -= 0.1
                compress()
              }
            },
            mimeType,
            quality
          )
        }

        compress()
      }

      img.onerror = () => resolve(file)
    }

    reader.onerror = () => resolve(file)
  })
}
